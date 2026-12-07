/**
 * Clock-change harness.
 *
 * The spec asks that changing the system clock not break the timer. Time follows the wall
 * clock by design, so the guarantee is bounded: the remainder is clamped to [0, phase
 * length]. That means a clock change can be wrong by at most one phase, but never negative,
 * never frozen, never an hour of nonsense, and never a spurious completed session.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import path from 'node:path';

const EXT_DIR = process.argv[2] ?? path.resolve('dist');
const PORT = Number(process.env.CDP_PORT ?? 9351);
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

const profile = await mkdtemp(path.join(tmpdir(), 'gz-clock-'));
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
  const state = () => ev('chrome.storage.local.get("timer").then(r => r.timer)');
  const send = (p) => ev(`chrome.runtime.sendMessage(${JSON.stringify(p)})`);

  await send({ target: 'background', type: 'command', command: 'start' });
  const before = await state();

  // Clock jumps forward an hour: the phase is already over, so it must settle exactly once.
  await ev(`(async () => {
    const { timer } = await chrome.storage.local.get('timer');
    timer.endTime -= 60 * 60 * 1000;   // as if an hour had passed
    await chrome.storage.local.set({ timer });
  })()`);
  await send({ target: 'background', type: 'getState' });
  const afterForward = await state();
  const histAfterForward = await ev(
    'chrome.storage.local.get(null).then(a => Object.entries(a).filter(([k]) => k.startsWith("hist:")).flatMap(([,v]) => v).length)',
  );
  check(
    'a forward clock jump settles the phase, not freezes it',
    afterForward.status === 'idle' || afterForward.phase !== 'work',
    `${afterForward.status}/${afterForward.phase}`,
  );
  check('the settled session is recorded once', histAfterForward === 1, `${histAfterForward}`);

  // Start again, then jump the clock backwards a day.
  await send({ target: 'background', type: 'command', command: 'start' });
  const running = await state();
  await ev(`(async () => {
    const { timer } = await chrome.storage.local.get('timer');
    timer.endTime += 24 * 60 * 60 * 1000;   // clock jumped back a day
    await chrome.storage.local.set({ timer });
  })()`);
  await send({ target: 'background', type: 'getState' });
  const afterBack = await state();
  check(
    'a backwards clock jump cannot leave hours on the clock',
    afterBack.endTime - Date.now() <= afterBack.durationMs + 2000,
    `${Math.round((afterBack.endTime - Date.now()) / 1000)}s left on a ${afterBack.durationMs / 1000}s phase`,
  );
  check(
    'the countdown still runs after the jump',
    afterBack.status === 'running' && afterBack.endTime > Date.now(),
  );

  const badge = await ev('chrome.action.getBadgeText({})');
  const badgeMinutes = /^\d+$/.test(badge) ? Number.parseInt(badge, 10) : 0;
  check(
    'the badge stays readable after the jump',
    /^(\d{1,2}|\d{1,2}h)$/.test(badge) && badgeMinutes <= 25,
    badge,
  );

  // A backwards jump must never record a phantom session.
  const histBefore = await ev(
    'chrome.storage.local.get(null).then(a => Object.entries(a).filter(([k]) => k.startsWith("hist:")).flatMap(([,v]) => v).length)',
  );
  await sleep(600);
  const histAfter = await ev(
    'chrome.storage.local.get(null).then(a => Object.entries(a).filter(([k]) => k.startsWith("hist:")).flatMap(([,v]) => v).length)',
  );
  check('a backwards jump records no phantom session', histAfter === histBefore, `${histBefore} -> ${histAfter}`);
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
