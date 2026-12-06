/**
 * Second harness: real phase completion on a dev build (1 unit = 1 second), so alarms
 * actually fire, the chime plays through the offscreen document, and auto-advance runs.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import path from 'node:path';

const EXT_DIR = process.argv[2] ?? path.resolve('dist-dev');
const PORT = Number(process.env.CDP_PORT ?? 9334);

function httpGet(port, p) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: p }, (res) => {
      let b = '';
      res.setEncoding('utf8');
      res.on('data', (d) => (b += d));
      res.on('end', () => {
        try {
          resolve(JSON.parse(b));
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function waitFor(fn, timeoutMs = 20000, interval = 150) {
  const t0 = Date.now();
  let last;
  for (;;) {
    try {
      const v = await fn();
      if (v) return v;
    } catch (e) {
      last = e;
    }
    if (Date.now() - t0 > timeoutMs) throw new Error(`timeout${last ? `: ${last.message}` : ''}`);
    await new Promise((r) => setTimeout(r, interval));
  }
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) reject(new Error(JSON.stringify(m.error)));
        else resolve(m.result);
      } else if (m.method === 'Runtime.exceptionThrown') {
        this.errors.push(m.params.exceptionDetails?.exception?.description ?? 'exception');
      }
    });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.ws.send(JSON.stringify(payload));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout ${method}`));
        }
      }, 30000);
    });
  }
}

async function connect(port) {
  const info = await httpGet(port, '/json/version');
  const ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  return new Cdp(ws);
}

const profile = await mkdtemp(path.join(tmpdir(), 'gz-dev-'));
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
    '--window-size=400,700',
    'about:blank',
  ],
  { stdio: ['ignore', 'pipe', 'pipe'] },
);

const log = [];
child.stdout.on('data', (d) => log.push(d.toString()));
child.stderr.on('data', (d) => log.push(d.toString()));

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`);
};

let cdp;
try {
  cdp = await waitFor(() => connect(PORT), 25000, 200);

  async function findWorker() {
    const { targetInfos } = await cdp.send('Target.getTargets');
    for (const t of targetInfos.filter(
      (x) => x.type === 'service_worker' && /\/background\.js$/.test(x.url),
    )) {
      const { sessionId } = await cdp.send('Target.attachToTarget', {
        targetId: t.targetId,
        flatten: true,
      });
      const r = await cdp
        .send('Runtime.evaluate', { expression: 'chrome.runtime.getManifest().name', returnByValue: true }, sessionId)
        .catch(() => null);
      await cdp.send('Target.detachFromTarget', { sessionId }).catch(() => undefined);
      if (String(r?.result?.value ?? '').includes('Gazpacho')) return t;
    }
    return null;
  }

  const sw = await waitFor(findWorker, 25000, 200);
  const extId = new URL(sw.url).host;
  console.log(`extension id: ${extId}\n`);

  const { targetId: popupTarget } = await cdp.send('Target.createTarget', {
    url: `chrome-extension://${extId}/popup.html`,
  });
  const { sessionId: page } = await cdp.send('Target.attachToTarget', {
    targetId: popupTarget,
    flatten: true,
  });
  await cdp.send('Runtime.enable', {}, page);
  await new Promise((r) => setTimeout(r, 900));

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

  const initial = await waitFor(async () => {
    const s = await state();
    return s && s.status === 'idle' ? s : null;
  });
  // Dev build: 25 "minutes" are 25 seconds.
  check(
    'dev build compresses a minute to a second',
    Math.abs(initial.durationMs - 25_000) < 200,
    `${initial.durationMs}ms`,
  );

  // Turn on tick + auto-start so the full pipeline is exercised.
  await ev(`chrome.storage.sync.set({ settings: {
    workMinutes: 3, shortBreakMinutes: 2, longBreakMinutes: 4, longBreakInterval: 4,
    tickEnabled: true, tickVolume: 0.3, chimeId: 'marimba', chimeEnabled: true,
    notificationsEnabled: true, autoStartNext: true
  }})`);
  await send({ target: 'background', type: 'settingsChanged' });
  await new Promise((r) => setTimeout(r, 400));

  const configured = await state();
  check(
    'settings change resizes the idle phase',
    Math.abs(configured.durationMs - 3_000) < 200,
    `${configured.durationMs}ms`,
  );

  // Start and wait for the phase to end naturally, driven by chrome.alarms.
  await send({ target: 'background', type: 'command', command: 'start' });
  const startedAt = Date.now();
  const running = await state();
  check('phase runs for 3 dev-seconds', running.status === 'running');

  const ctxInfo = await ev(`(async () => {
    const contexts = await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT']});
    return JSON.stringify(contexts.map(c => c.documentUrl));
  })()`);
  const offscreenUp = ctxInfo.includes('offscreen.html');
  check('offscreen audio document exists while ticking', offscreenUp, ctxInfo);

  // Wait for the alarm to settle the phase.
  const settled = await waitFor(async () => {
    const s = await state();
    return s.phase === 'short' ? s : null;
  }, 15000, 150);
  const elapsed = Date.now() - startedAt;
  check('the phase alarm settles the phase on time', elapsed < 6000, `${elapsed}ms`);

  const hist = await ev(
    'chrome.storage.local.get(null).then(a => Object.entries(a).filter(([k]) => k.startsWith("hist:")).flatMap(([,v]) => v))',
  );
  check('one completed session recorded', hist.length >= 1, `${hist.length}`);
  check(
    'recorded duration equals the configured 3 seconds',
    hist[0]?.durationMs === 3000,
    `${hist[0]?.durationMs}`,
  );

  // Auto-start must have begun the break already.
  check('auto-start moves straight into the short break', settled.status === 'running', settled.status);
  check(
    'the break runs for its own configured length',
    settled.durationMs === 2000,
    `${settled.durationMs}ms`,
  );

  // The badge alarm chain must be armed while running.
  const alarms = await ev('chrome.alarms.getAll()');
  check(
    'alarms are re-armed for the new phase',
    alarms.some((a) => a.name === 'gz.phase'),
    alarms.map((a) => a.name).join(','),
  );

  // Let the break finish too, then confirm no session was recorded for it.
  await waitFor(async () => {
    const s = await state();
    return s.phase === 'work' ? s : null;
  }, 12000, 150);
  const hist2 = await ev(
    'chrome.storage.local.get(null).then(a => Object.entries(a).filter(([k]) => k.startsWith("hist:")).flatMap(([,v]) => v))',
  );
  check('breaks are not recorded as focus sessions', hist2.length === 1, `${hist2.length}`);

  // --- notifications ----------------------------------------------------
  const notifs = await ev('chrome.notifications.getAll()');
  check(
    'a desktop notification is created when a phase ends',
    Object.keys(notifs ?? {}).length > 0,
    Object.keys(notifs ?? {}).join(','),
  );

  // --- clock going backwards must not produce runaway time --------------
  await send({ target: 'background', type: 'command', command: 'reset' });
  await send({ target: 'background', type: 'command', command: 'start' });
  const beforeJump = await state();
  await ev(`(async () => {
    const { timer } = await chrome.storage.local.get('timer');
    timer.endTime += 24 * 60 * 60 * 1000; // someone set the clock back a day
    await chrome.storage.local.set({ timer });
  })()`);
  const afterJump = await waitFor(async () => {
    const s = await ev('chrome.storage.local.get("timer").then(r => r.timer)');
    const remaining = s.endTime - Date.now();
    return remaining > 0 ? { s, remaining } : null;
  });
  check(
    'a backwards clock jump clamps the remainder to the phase length',
    afterJump.remaining <= afterJump.s.durationMs + 50,
    `${Math.round(afterJump.remaining / 1000)}s remaining vs ${afterJump.s.durationMs / 1000}s phase`,
  );
  const clampedBadge = await ev('chrome.action.getBadgeText({})');
  // In a dev build a "minute" is one second, so the badge can legitimately read up to
  // durationMs/1000 minutes. What must not happen is a runaway number.
  const maxLabel = Math.floor(afterJump.s.durationMs / 1000);
  const shown = clampedBadge === '<1m' ? 0 : Number.parseInt(clampedBadge, 10);
  check('badge never shows more than the phase length', shown <= maxLabel, `${clampedBadge} (max ${maxLabel}m)`);

  // --- rapid double clicks must not double-count --------------------------
  await send({ target: 'background', type: 'command', command: 'reset' });
  const histBefore = (
    await ev('chrome.storage.local.get(null).then(a => Object.entries(a).filter(([k]) => k.startsWith("hist:")).flatMap(([,v]) => v))')
  ).length;
  await Promise.all([
    send({ target: 'background', type: 'command', command: 'toggle' }),
    send({ target: 'background', type: 'command', command: 'toggle' }),
    send({ target: 'background', type: 'command', command: 'toggle' }),
  ]);
  await new Promise((r) => setTimeout(r, 400));
  const afterRapid = await state();
  const histAfter = (
    await ev('chrome.storage.local.get(null).then(a => Object.entries(a).filter(([k]) => k.startsWith("hist:")).flatMap(([,v]) => v))')
  ).length;
  check(
    'three rapid toggles land in a consistent state',
    ['idle', 'running', 'paused'].includes(afterRapid.status),
    afterRapid.status,
  );
  check('rapid toggles record no phantom sessions', histAfter === histBefore, `${histBefore} -> ${histAfter}`);

  await new Promise((r) => setTimeout(r, 500));
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }, page);
  await writeFile('/tmp/opencode/popup-dev.png', Buffer.from(shot.data, 'base64'));

  const real = cdp.errors.filter((e) => !/favicon/i.test(e));
  check('no uncaught exceptions', real.length === 0, real.slice(0, 2).join(' | '));
} catch (e) {
  console.error('HARNESS ERROR:', e.message);
  results.push({ name: 'harness', ok: false });
} finally {
  child.kill('SIGTERM');
  await new Promise((r) => setTimeout(r, 400));
  await rm(profile, { recursive: true, force: true }).catch(() => undefined);
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) console.log(log.join('').split('\n').filter(Boolean).slice(-20).join('\n'));
  process.exit(failed.length ? 1 : 0);
}
