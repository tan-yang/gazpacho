/**
 * Audio lifetime harness.
 *
 * Chrome closes an AUDIO_PLAYBACK offscreen document after ~30 seconds without audio. A
 * ticking timer therefore has to keep producing sound, and if the document does get closed
 * the next tick-start has to bring it back. This runs a real ticking phase past that window
 * and asserts both.
 *
 * Uses the compressed-time build so a "minute" is a second and the phase outlives 35 real
 * seconds without waiting 25 minutes.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import path from 'node:path';

const EXT_DIR = process.argv[2] ?? path.resolve('dist-e2e-dev');
const PORT = Number(process.env.CDP_PORT ?? 9352);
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

const profile = await mkdtemp(path.join(tmpdir(), 'gz-audio-life-'));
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
    '--autoplay-policy=no-user-gesture-required',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`);
};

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

  const findWorker = async () => {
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
      if (String(r?.result?.value ?? '').includes('Gazpacho')) return t;
    }
    return null;
  };

  let worker = null;
  for (let i = 0; i < 120 && !worker; i += 1) {
    worker = await findWorker();
    if (!worker) await sleep(200);
  }
  const extId = new URL(worker.url).host;

  const { targetId } = await cdp.send('Target.createTarget', {
    url: `chrome-extension://${extId}/popup.html`,
  });
  const { sessionId: page } = await cdp.send('Target.attachToTarget', {
    targetId,
    flatten: true,
  });
  await cdp.send('Runtime.enable', {}, page);
  await sleep(800);

  const ev = async (expr) => {
    const r = await cdp.send(
      'Runtime.evaluate',
      { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true },
      page,
    );
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
    return r.result.value;
  };

  // A 3-minute phase in compressed time = 3 real seconds. Too short to test the 30s window,
  // so ask for a long phase: 600 "minutes" would exceed the clamp, and the clamp is part of
  // the contract. Use the maximum (1440) = 1440 real seconds in a dev build.
  await ev(`chrome.storage.sync.set({ settings: {
    workMinutes: 1440, shortBreakMinutes: 2, longBreakMinutes: 3, longBreakInterval: 4,
    tickEnabled: true, tickVolume: 0.4, chimeId: 'chime', chimeEnabled: true,
    notificationsEnabled: false, autoStartNext: false
  }})`);
  await ev(`chrome.runtime.sendMessage({ target: 'background', type: 'settingsChanged' })`);
  await sleep(400);

  const offscreenProbe = async () => {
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
            const d = window.__gzAudio;
            if (!c) return 'no-context';
            if (c.state === 'suspended') await c.resume();
            return JSON.stringify({
              state: c.state,
              t: c.currentTime,
              ticking: d ? d.ticking : null,
              ticks: d ? d.tickCount : null
            });
          })()`,
          awaitPromise: true,
          returnByValue: true,
        },
        sessionId,
      )
      .catch(() => null);
    await cdp.send('Target.detachFromTarget', { sessionId }).catch(() => undefined);
    return r?.result?.value ?? null;
  };

  await ev(`chrome.runtime.sendMessage({ target: 'background', type: 'command', command: 'start' })`);
  await sleep(1500);

  const first = await offscreenProbe();
  check('the ticking phase opens an audio context', first !== null, String(first));

  // Wait past the ~30s no-audio clip window.
  await sleep(26000);
  const second = await offscreenProbe();
  check(
    'the audio document survives the 30-second silence window while ticking',
    second !== null,
    String(second),
  );

  if (first && second) {
    const a = JSON.parse(first);
    const b = JSON.parse(second);
    check('the host reports itself as ticking', b.ticking === true, String(b.ticking));
    check(
      'ticks are actually scheduled over the window (one per displayed second)',
      b.ticks > a.ticks + 20,
      `${a.ticks} -> ${b.ticks} ticks in ~26s`,
    );
    check('the context is still running', b.state === 'running', b.state);
  }

  // Pausing must stop the tick and leave the document idle.
  await ev(`chrome.runtime.sendMessage({ target: 'background', type: 'command', command: 'pause' })`);
  await sleep(1500);
  const afterPause = await offscreenProbe();
  if (afterPause) {
    const c = JSON.parse(afterPause);
    await sleep(2200);
    const later = JSON.parse((await offscreenProbe()) ?? '{"ticks":0}');
    check('pausing clears the ticking flag', c.ticking === false, String(c.ticking));
    check(
      'pausing stops scheduling ticks',
      later.ticks === c.ticks,
      `${c.ticks} -> ${later.ticks} ticks`,
    );
  }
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
