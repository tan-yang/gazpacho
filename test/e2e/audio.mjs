/**
 * Audio harness: the Preview button and the tick must actually produce sound.
 *
 * A message reaching the offscreen document proves nothing — the document can be up while
 * its script failed to load. These checks read the counters the audio host publishes, so
 * they fail when the wiring is broken even if every promise resolves.
 *
 * Deliberately launched without --autoplay-policy overrides: the bug this covers was a
 * missing click binding, and the test should not depend on a permissive audio policy.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import path from 'node:path';

const EXT_DIR = process.argv[2] ?? path.resolve('dist');
const PORT = Number(process.env.CDP_PORT ?? 9354);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function httpGet(p) {
  return new Promise((res, rej) => {
    const r = request({ host: '127.0.0.1', port: PORT, path: p }, (x) => {
      let b = '';
      x.on('data', (d) => (b += d));
      x.on('end', () => res(JSON.parse(b)));
    });
    r.on('error', rej);
    r.end();
  });
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
      }
    });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error('cdp timeout ' + method));
        }
      }, 25000);
    });
  }
}

const profile = await mkdtemp(path.join(tmpdir(), 'gz-audio-'));
const child = spawn(
  '/usr/bin/chromium-browser',
  [
    '--headless=new',
    `--user-data-dir=${profile}`,
    `--remote-debugging-port=${PORT}`,
    `--disable-extensions-except=${EXT_DIR}`,
    `--load-extension=${EXT_DIR}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`);
};

/** Read the audio host's own view of what it has played. */
async function audioState(cdp) {
  const { targetInfos } = await cdp.send('Target.getTargets');
  const doc = targetInfos.find((t) => t.url.includes('offscreen.html'));
  if (!doc) return null;
  const { sessionId } = await cdp.send('Target.attachToTarget', {
    targetId: doc.targetId,
    flatten: true,
  });
  await cdp.send('Runtime.enable', {}, sessionId);
  await sleep(200);
  const r = await cdp
    .send(
      'Runtime.evaluate',
      {
        expression: `(async () => {
          const c = window.__gzCtx;
          if (c && c.state === 'suspended') await c.resume().catch(() => undefined);
          return JSON.stringify({
            hasContext: Boolean(c),
            state: c ? c.state : 'none',
            audio: window.__gzAudio ?? null
          });
        })()`,
        awaitPromise: true,
        returnByValue: true,
      },
      sessionId,
    )
    .catch(() => null);
  await cdp.send('Target.detachFromTarget', { sessionId }).catch(() => undefined);
  return r?.result?.value ? JSON.parse(r.result.value) : null;
}

try {
  let cdp;
  for (let i = 0; i < 120; i += 1) {
    try {
      const info = await httpGet('/json/version');
      const ws = new WebSocket(info.webSocketDebuggerUrl);
      await new Promise((r, j) => {
        ws.addEventListener('open', r, { once: true });
        ws.addEventListener('error', j, { once: true });
      });
      cdp = new Cdp(ws);
      break;
    } catch {
      await sleep(200);
    }
  }

  let target;
  for (let i = 0; i < 120; i += 1) {
    const { targetInfos } = await cdp.send('Target.getTargets');
    for (const t of targetInfos.filter(
      (x) => x.type === 'service_worker' && /\/background\.js$/.test(x.url),
    )) {
      const { sessionId } = await cdp.send('Target.attachToTarget', {
        targetId: t.targetId,
        flatten: true,
      });
      const r = await cdp
        .send(
          'Runtime.evaluate',
          { expression: 'chrome.runtime.getManifest().name', returnByValue: true },
          sessionId,
        )
        .catch(() => null);
      await cdp.send('Target.detachFromTarget', { sessionId }).catch(() => undefined);
      if (String(r?.result?.value ?? '').includes('Gazpacho')) {
        target = t;
        break;
      }
    }
    if (target) break;
    await sleep(200);
  }

  const extId = new URL(target.url).host;
  const { targetId } = await cdp.send('Target.createTarget', {
    url: `chrome-extension://${extId}/options.html`,
  });
  const { sessionId: page } = await cdp.send('Target.attachToTarget', {
    targetId,
    flatten: true,
  });
  await cdp.send('Runtime.enable', {}, page);
  await sleep(1200);

  const ev = async (expression) => {
    const r = await cdp.send(
      'Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true, userGesture: true },
      page,
    );
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
    return r.result.value;
  };

  check('the Preview button exists on the options page', await ev(`Boolean(document.getElementById('preview'))`));

  // Click it the way a user does, with a real mouse event (a synthetic .click() would not
  // prove the handler is bound to a gesture).
  const box = JSON.parse(
    await ev(`(() => {
      const r = document.getElementById('preview').getBoundingClientRect();
      return JSON.stringify({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
    })()`),
  );
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 }, page);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 }, page);
  await sleep(1000);

  const afterFirst = await audioState(cdp);
  check('clicking Preview creates the audio document', afterFirst !== null);
  check('the audio context is running', afterFirst?.hasContext === true && afterFirst?.state === 'running', JSON.stringify(afterFirst));
  check('Preview scheduled a chime', (afterFirst?.audio?.chimeCount ?? 0) === 1, `chimeCount=${afterFirst?.audio?.chimeCount}`);

  // A second click must play a second chime (the handler is not one-shot).
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 }, page);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 }, page);
  await sleep(900);
  const afterSecond = await audioState(cdp);
  check('a second click plays another chime', (afterSecond?.audio?.chimeCount ?? 0) === 2, `chimeCount=${afterSecond?.audio?.chimeCount}`);

  // The tick path must work too: start a phase with the tick enabled.
  await ev(`chrome.storage.sync.set({ settings: {
    workMinutes: 5, shortBreakMinutes: 5, longBreakMinutes: 15, longBreakInterval: 4,
    tickEnabled: true, tickVolume: 0.3, chimeId: 'bell', chimeEnabled: true,
    notificationsEnabled: false, autoStartNext: false, lang: 'en'
  }})`);
  await ev(`chrome.runtime.sendMessage({ target: 'background', type: 'settingsChanged' })`);
  await sleep(400);
  await ev(`chrome.runtime.sendMessage({ target: 'background', type: 'command', command: 'start' })`);
  await sleep(3500);

  const ticking = await audioState(cdp);
  check('starting a phase with the tick on schedules ticks', (ticking?.audio?.tickCount ?? 0) > 0, `tickCount=${ticking?.audio?.tickCount}`);
  check('the tick keeps the context running', ticking?.state === 'running', String(ticking?.state));

  await ev(`chrome.runtime.sendMessage({ target: 'background', type: 'command', command: 'pause' })`);
  await sleep(1200);
  const paused = await audioState(cdp);
  check('pausing stops the tick', paused?.audio?.ticking === false, `ticking=${paused?.audio?.ticking}`);
} catch (e) {
  console.error('HARNESS ERROR:', e.message);
  results.push({ name: 'harness', ok: false });
} finally {
  child.kill('SIGTERM');
  await sleep(400);
  await rm(profile, { recursive: true, force: true }).catch(() => undefined);
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
}
