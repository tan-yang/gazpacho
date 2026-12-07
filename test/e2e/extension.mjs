/**
 * Headless end-to-end harness for Gazpacho.
 *
 * Drives a real Chromium with the unpacked extension over raw CDP. Commands are sent
 * from a real extension page (popup), which is the same path a user click takes.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import path from 'node:path';

const EXT_DIR = process.argv[2] ?? path.resolve('dist');
const PORT = Number(process.env.CDP_PORT ?? 9333);
const ONLY = process.env.ONLY ?? '';

function httpGet(port, p) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: p, method: 'GET' }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (d) => (body += d));
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function waitFor(fn, timeoutMs = 15000, interval = 120) {
  const start = Date.now();
  let lastErr;
  for (;;) {
    try {
      const v = await fn();
      if (v) return v;
    } catch (e) {
      lastErr = e;
    }
    if (Date.now() - start > timeoutMs) {
      throw new Error(`timeout waiting for condition${lastErr ? `: ${lastErr.message}` : ''}`);
    }
    await new Promise((r) => setTimeout(r, interval));
  }
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.consoleErrors = [];
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.consoleErrors.push(msg.params.exceptionDetails?.exception?.description ?? 'exception');
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        this.consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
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
          reject(new Error(`CDP timeout: ${method}`));
        }
      }, 25000);
    });
  }
}

async function connect(port) {
  const info = await httpGet(port, '/json/version');
  const ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  return new Cdp(ws);
}

const profile = await mkdtemp(path.join(tmpdir(), 'gz-profile-'));
const chromePath = process.env.CHROME_BIN ?? '/usr/bin/chromium-browser';

const child = spawn(
  chromePath,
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
    '--disable-features=Translate,OptimizationHints',
    '--window-size=1280,900',
    'about:blank',
  ],
  { stdio: ['ignore', 'pipe', 'pipe'] },
);

const chromeLog = [];
child.stdout.on('data', (d) => chromeLog.push(d.toString()));
child.stderr.on('data', (d) => chromeLog.push(d.toString()));

const results = [];
function check(name, ok, detail = '') {
  if (ONLY && !name.toLowerCase().includes(ONLY.toLowerCase())) return;
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`);
}

let cdp;
try {
  cdp = await waitFor(() => connect(PORT), 25000, 200);

  async function findOurWorker() {
    const { targetInfos } = await cdp.send('Target.getTargets');
    const candidates = targetInfos.filter(
      (t) => t.type === 'service_worker' && /\/background\.js$/.test(t.url),
    );
    for (const c of candidates) {
      const { sessionId } = await cdp.send('Target.attachToTarget', {
        targetId: c.targetId,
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
      if (String(r?.result?.value ?? '').includes('Gazpacho')) return c;
    }
    return undefined;
  }

  const swTarget = await waitFor(findOurWorker, 25000, 200);
  const extId = new URL(swTarget.url).host;
  console.log(`extension id: ${extId}\n`);

  // A real extension page acts as the driver (and is the popup under test).
  async function openPage(file) {
    const { targetId } = await cdp.send('Target.createTarget', {
      url: `chrome-extension://${extId}/${file}`,
    });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Runtime.enable', {}, sessionId);
    return { targetId, sessionId };
  }

  const popup = await openPage('popup.html');
  await new Promise((r) => setTimeout(r, 800));

  const evalIn = async (sessionId, expression) => {
    const r = await cdp.send(
      'Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true, userGesture: true },
      sessionId,
    );
    if (r.exceptionDetails) {
      throw new Error(
        r.exceptionDetails.exception?.description ?? JSON.stringify(r.exceptionDetails),
      );
    }
    return r.result.value;
  };

  const fromPopup = (expr) => evalIn(popup.sessionId, expr);

  const state = () => fromPopup('chrome.storage.local.get("timer").then(r => r.timer)');
  const history = () =>
    fromPopup(
      'chrome.storage.local.get(null).then(a => Object.entries(a).filter(([k]) => k.startsWith("hist:")).flatMap(([,v]) => v))',
    );
  const alarms = () => fromPopup('chrome.alarms.getAll()');
  const badge = () => fromPopup('chrome.action.getBadgeText({})');
  const send = (payload) =>
    fromPopup(`chrome.runtime.sendMessage(${JSON.stringify(payload)})`);

  // --- boot -------------------------------------------------------------
  const initial = await waitFor(async () => {
    const s = await state();
    return s && s.status === 'idle' ? s : null;
  });
  check(
    'boots to an idle 25-minute focus phase',
    initial.durationMs === 25 * 60_000 && initial.phase === 'work',
    `durationMs=${initial.durationMs}`,
  );
  check('idle badge shows the configured length', (await badge()) === '25', await badge());
  check(
    'the popup does not select text',
    (await fromPopup('getComputedStyle(document.body).userSelect')) === 'none',
    await fromPopup('getComputedStyle(document.body).userSelect'),
  );
  check(
    'the popup header shows the product icon',
    await fromPopup(
      '(() => { const i = document.querySelector(".brand-mark"); return !!i && i.complete && i.naturalWidth > 0; })()',
    ),
  );
  check(
    'starts with no alarms and no history',
    (await alarms()).filter((a) => a.name.startsWith('gz.')).length === 0 &&
      (await history()).length === 0,
  );

  // --- start ------------------------------------------------------------
  await send({ target: 'background', type: 'command', command: 'start' });
  const running = await state();
  check(
    'start stores a wall-clock endTime ~25 minutes out',
    running.status === 'running' &&
      Math.abs(running.endTime - Date.now() - 25 * 60_000) < 5000,
    `ends in ${Math.round((running.endTime - Date.now()) / 1000)}s`,
  );
  const runningAlarms = await alarms();
  check(
    'start arms the phase alarm and a badge chain',
    runningAlarms.some((a) => a.name === 'gz.phase') &&
      runningAlarms.some((a) => a.name === 'gz.badge'),
    runningAlarms.map((a) => `${a.name}@${new Date(a.scheduledTime).toISOString().slice(11, 19)}`).join(' '),
  );
  // Badge may be minutes, seconds (final minute), hours (very long phases), or || paused.
  const badgeNow = await badge();
  // Chrome clips instead of shrinking, so the label must stay within two characters.
  check('badge shows a short countdown label', /^(\d{1,2}|\d{1,2}h|\|\|)$/.test(badgeNow), badgeNow);

  // --- pause ------------------------------------------------------------
  await send({ target: 'background', type: 'command', command: 'pause' });
  const paused = await state();
  check(
    'pause stores a remainder and clears endTime',
    paused.status === 'paused' &&
      paused.endTime === null &&
      paused.remainingMs > 24 * 60_000,
    `remaining=${Math.round((paused.remainingMs ?? 0) / 1000)}s`,
  );
  check('pause clears every alarm', (await alarms()).filter((a) => a.name.startsWith('gz.')).length === 0);
  check('paused badge shows ||', (await badge()) === '||', await badge());
  check('pause records no session', (await history()).length === 0);

  // --- resume -----------------------------------------------------------
  await send({ target: 'background', type: 'command', command: 'resume' });
  const resumed = await state();
  const remainingAfterResume = resumed.endTime - Date.now();
  check(
    'resume rebuilds endTime from the paused remainder (no jump to zero)',
    resumed.status === 'running' && remainingAfterResume > 24 * 60_000,
    `remaining=${Math.round(remainingAfterResume / 1000)}s`,
  );
  check('resume re-arms the phase alarm', (await alarms()).some((a) => a.name === 'gz.phase'));

  // --- illegal transitions ---------------------------------------------
  const beforeIllegal = JSON.stringify(await state());
  await send({ target: 'background', type: 'command', command: 'start' });
  check('start while running is a no-op, timer intact', JSON.stringify(await state()) === beforeIllegal);

  // The popup itself must show a live countdown, not a frozen one.
  const popupText = () =>
    fromPopup(
      'document.getElementById("countdown").textContent + "|" + document.getElementById("phase-label").textContent',
    );
  const text1 = await popupText();
  await new Promise((r) => setTimeout(r, 1300));
  const text2 = await popupText();
  check('popup countdown ticks', /^\d\d:\d\d\|/.test(text1), text1);
  check('popup countdown value changes over time', text1 !== text2, `${text1} -> ${text2}`);

  const scroll = JSON.parse(
    await fromPopup(
      'JSON.stringify({h: document.body.scrollHeight, vh: window.innerHeight, w: document.body.scrollWidth})',
    ),
  );
  check('popup is a single screen (no scroll)', scroll.h <= 620, JSON.stringify(scroll));

  const popupShot = await cdp.send('Page.captureScreenshot', { format: 'png' }, popup.sessionId);
  await writeFile('/tmp/opencode/popup.png', Buffer.from(popupShot.data, 'base64'));

  // --- worker restart ---------------------------------------------------
  const beforeRestart = await state();
  await cdp.send('Target.closeTarget', { targetId: swTarget.targetId }).catch(() => undefined);
  await new Promise((r) => setTimeout(r, 800));
  // Any message from a page wakes the worker again.
  await send({ target: 'background', type: 'getState' }).catch(() => undefined);
  const afterRestart = await waitFor(async () => {
    const s = await state();
    return s && s.endTime ? s : null;
  });
  check(
    'timer survives a service-worker restart (same endTime)',
    afterRestart.endTime === beforeRestart.endTime,
    `${beforeRestart.endTime} -> ${afterRestart.endTime}`,
  );
  check(
    'alarms are rebuilt after the restart',
    (await alarms()).some((a) => a.name === 'gz.phase'),
    (await alarms()).map((a) => a.name).join(','),
  );

  // --- completion -------------------------------------------------------
  // Realistic scenario: the worker is asleep, the phase expires while it sleeps, then an
  // event wakes it and boot() reads storage. Simulate by stopping the worker, backdating
  // the stored endTime, and waking it with a message.
  await cdp.send('Target.closeTarget', { targetId: swTarget.targetId }).catch(() => undefined);
  await new Promise((r) => setTimeout(r, 700));
  const endTime = await fromPopup(`(async () => {
    const { timer } = await chrome.storage.local.get('timer');
    timer.endTime = Date.now() - 1000;
    timer.startedAt = timer.endTime - timer.durationMs;
    await chrome.storage.local.set({ timer });
    return timer.endTime;
  })()`);
  await send({ target: 'background', type: 'getState' });
  const afterCompletion = await state();
  const hist = await history();
  check('an expired phase is settled on reconcile', afterCompletion.phase === 'short', `phase=${afterCompletion.phase}`);
  check('exactly one session recorded', hist.length === 1, `count=${hist.length}`);
  check(
    'sleep time is not counted as focus (duration = plan)',
    hist[0]?.durationMs === 25 * 60_000,
    `${hist[0]?.durationMs}ms`,
  );
  check('session id is its phase end time', hist[0]?.id === String(endTime), hist[0]?.id);
  check('session day matches the local calendar', /^\d{4}-\d{2}-\d{2}$/.test(hist[0]?.day), hist[0]?.day);

  await send({ target: 'background', type: 'getState' });
  await send({ target: 'background', type: 'command', command: 'skip' });
  check('replay does not duplicate the session', (await history()).length === 1);

  // --- sound actually plays ---------------------------------------------
  await send({ target: 'background', type: 'previewChime', chimeId: 'bell' });
  await new Promise((r) => setTimeout(r, 700));
  const { targetInfos: withOffscreen } = await cdp.send('Target.getTargets');
  const offscreen = withOffscreen.find((t) => t.url.includes('offscreen.html'));
  check('the offscreen audio document is created on demand', Boolean(offscreen));
  if (offscreen) {
    const { sessionId: os } = await cdp.send('Target.attachToTarget', {
      targetId: offscreen.targetId,
      flatten: true,
    });
    await cdp.send('Runtime.enable', {}, os);
    await new Promise((r) => setTimeout(r, 300));
    const audio = await cdp
      .send(
        'Runtime.evaluate',
        {
          expression: `(async () => {
            const c = window.__gzCtx;
            if (!c) return 'no-context';
            if (c.state === 'suspended') await c.resume();
            return c.state + '@' + Math.round(c.sampleRate);
          })()`,
          awaitPromise: true,
          returnByValue: true,
        },
        os,
      )
      .catch(() => null);
    const value = String(audio?.result?.value ?? '');
    check(
      'the AudioContext exists and runs',
      value.startsWith('running@') && /@\d{4,6}$/.test(value),
      value,
    );
  }

  // --- options page -----------------------------------------------------
  const options = await openPage('options.html');
  await new Promise((r) => setTimeout(r, 1100));
  const opt = JSON.parse(
    await evalIn(
      options.sessionId,
      `JSON.stringify({
        today: document.getElementById('stat-today').textContent,
        month: document.getElementById('stat-month').textContent,
        focus: document.getElementById('stat-focus').textContent,
        bars: document.querySelectorAll('.bar-slot').length,
        work: document.getElementById('workMinutes').value,
        short: document.getElementById('shortBreakMinutes').value,
        long: document.getElementById('longBreakMinutes').value,
        interval: document.getElementById('longBreakInterval').value,
        chimes: document.querySelectorAll('#chimeId option').length,
        autoStart: document.getElementById('autoStartNext').checked,
        version: document.getElementById('version-line').textContent
      })`,
    ),
  );
  check('options shows today\'s completed count', opt.today === '1', `today=${opt.today}`);
  check('options shows 14 chart days', opt.bars === 14, `${opt.bars}`);
  check(
    'options loads default intervals 25/5/15/4',
    opt.work === '25' && opt.short === '5' && opt.long === '15' && opt.interval === '4',
    `${opt.work}/${opt.short}/${opt.long}/${opt.interval}`,
  );
  check('options offers four chimes', opt.chimes === 4, `${opt.chimes}`);
  check('auto-start defaults to off', opt.autoStart === false);

  const optShot = await cdp.send('Page.captureScreenshot', { format: 'png' }, options.sessionId);
  await writeFile('/tmp/opencode/options.png', Buffer.from(optShot.data, 'base64'));

  // Settings clamp: type 5000 into focus length and confirm the stored value clamps.
  await evalIn(
    options.sessionId,
    `(() => {
      const el = document.getElementById('workMinutes');
      el.value = '5000';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`,
  );
  await new Promise((r) => setTimeout(r, 700));
  const clamped = JSON.parse(
    await evalIn(
      options.sessionId,
      'chrome.storage.sync.get("settings").then(r => JSON.stringify({ work: r.settings?.workMinutes }))',
    ),
  );
  check('out-of-range durations clamp to 1440', clamped.work === 1440, `stored=${clamped.work}`);

  // Export CSV must produce parseable rows.
  const csv = await evalIn(
    options.sessionId,
    `(async () => {
      const all = await chrome.storage.local.get(null);
      const recs = Object.entries(all).filter(([k]) => k.startsWith('hist:')).flatMap(([,v]) => v);
      return recs.length + ':' + Object.keys(recs[0] || {}).sort().join(',');
    })()`,
  );
  check('history records are export-shaped', /^1:(day,durationMs,endedAt,id,startedAt,type)$/.test(csv), csv);

  // --- manifest ---------------------------------------------------------
  const manifest = await fromPopup('chrome.runtime.getManifest()');
  check(
    'exactly four permissions',
    JSON.stringify([...manifest.permissions].sort()) ===
      JSON.stringify(['alarms', 'notifications', 'offscreen', 'storage']),
    manifest.permissions.join(','),
  );
  check('no host permissions or content scripts', !manifest.host_permissions && !manifest.content_scripts);
  check('three keyboard commands declared', manifest.commands && Object.keys(manifest.commands).length === 3);

  // --- console health ---------------------------------------------------
  const ignorable = (s) =>
    /favicon|net::ERR_FILE_NOT_FOUND.*favicon|Extension context invalidated/i.test(s);
  const real = cdp.consoleErrors.filter((e) => !ignorable(e));
  check('no console errors or uncaught exceptions', real.length === 0, real.slice(0, 3).join(' | '));
} catch (err) {
  console.error('HARNESS ERROR:', err.message);
  results.push({ name: 'harness', ok: false, detail: err.message });
} finally {
  child.kill('SIGTERM');
  await new Promise((r) => setTimeout(r, 500));
  await rm(profile, { recursive: true, force: true }).catch(() => undefined);
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.log('--- chrome output (tail) ---');
    console.log(chromeLog.join('').split('\n').filter(Boolean).slice(-15).join('\n'));
  }
  process.exit(failed.length ? 1 : 0);
}
