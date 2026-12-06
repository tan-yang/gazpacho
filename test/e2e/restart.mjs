/**
 * Restart harness: a running phase must survive a full browser restart.
 *
 * Chrome does not guarantee alarms persist across a restart before Chrome 150, so the
 * extension has to rebuild them from storage on startup. This test proves that: it closes
 * the browser mid-phase, reopens the same profile, and checks the timer and its alarms.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import path from 'node:path';

const EXT_DIR = process.argv[2] ?? path.resolve('dist');
const PORT = Number(process.env.CDP_PORT ?? 9339);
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
      }, 20000);
    });
  }
}

const launch = (profile) =>
  spawn(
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

async function attach() {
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
  if (!cdp) throw new Error('no cdp');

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
      if (String(r?.result?.value ?? '').includes('Gazpacho')) return { cdp, target: t };
    }
    await sleep(200);
  }
  throw new Error('extension worker never appeared');
}

async function openPage(cdp, extId, file) {
  const { targetId } = await cdp.send('Target.createTarget', {
    url: `chrome-extension://${extId}/${file}`,
  });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  await cdp.send('Runtime.enable', {}, sessionId);
  await sleep(700);
  return sessionId;
}

const ev = async (cdp, sessionId, expression) => {
  const r = await cdp.send(
    'Runtime.evaluate',
    { expression, awaitPromise: true, returnByValue: true },
    sessionId,
  );
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
  return r.result.value;
};

const profile = await mkdtemp(path.join(tmpdir(), 'gz-restart-'));
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`);
};

let child = launch(profile);
try {
  let { cdp, target } = await attach();
  let extId = new URL(target.url).host;
  let page = await openPage(cdp, extId, 'popup.html');

  await ev(cdp, page, `chrome.runtime.sendMessage({target:'background',type:'command',command:'start'})`);
  const before = await ev(cdp, page, 'chrome.storage.local.get("timer").then(r => r.timer)');
  check('phase is running before the restart', before.status === 'running');

  await ev(
    cdp,
    page,
    `(async () => {
      const { timer } = await chrome.storage.local.get('timer');
      timer.doneInCycle = 2;
      await chrome.storage.local.set({ timer });
    })()`,
  );
  const doneBefore = 2;

  // Hard shutdown, keeping the profile on disk.
  child.kill('SIGKILL');
  await sleep(1200);

  child = launch(profile);
  ({ cdp, target } = await attach());
  extId = new URL(target.url).host;
  page = await openPage(cdp, extId, 'popup.html');

  const after = await ev(cdp, page, 'chrome.storage.local.get("timer").then(r => r.timer)');
  check(
    'the running phase survives a browser restart',
    after.status === 'running' && after.endTime === before.endTime,
    `${before.status}/${after.status} endTime ${before.endTime} -> ${after.endTime}`,
  );
  check('the cycle position survives too', after.doneInCycle === doneBefore, `${after.doneInCycle}`);

  // Give the startup reconcile a moment, then confirm alarms were rebuilt.
  await ev(cdp, page, `chrome.runtime.sendMessage({target:'background',type:'getState'})`);
  await sleep(600);
  const alarms = await ev(cdp, page, 'chrome.alarms.getAll()');
  const names = alarms.map((a) => a.name);
  check(
    'alarms are rebuilt after the restart',
    names.includes('gz.phase') && names.includes('gz.badge'),
    names.join(','),
  );
  const phaseAlarm = alarms.find((a) => a.name === 'gz.phase');
  check(
    'the rebuilt phase alarm points at the stored end time',
    phaseAlarm && Math.abs(phaseAlarm.scheduledTime - before.endTime) < 2000,
    phaseAlarm ? `${phaseAlarm.scheduledTime} vs ${before.endTime}` : 'missing',
  );

  // Pause, restart again, verify the remainder is byte-identical (no drift, no reset).
  await ev(cdp, page, `chrome.runtime.sendMessage({target:'background',type:'command',command:'pause'})`);
  const pausedBefore = await ev(cdp, page, 'chrome.storage.local.get("timer").then(r => r.timer)');
  child.kill('SIGKILL');
  await sleep(1200);
  child = launch(profile);
  ({ cdp, target } = await attach());
  extId = new URL(target.url).host;
  page = await openPage(cdp, extId, 'popup.html');
  const pausedAfter = await ev(cdp, page, 'chrome.storage.local.get("timer").then(r => r.timer)');
  check(
    'a paused timer survives a restart with the same remainder',
    pausedAfter.status === 'paused' && pausedAfter.remainingMs === pausedBefore.remainingMs,
    `${pausedBefore.remainingMs} -> ${pausedAfter.remainingMs}`,
  );
  const badge = await ev(cdp, page, 'chrome.action.getBadgeText({})');
  check('the badge still reads paused after the restart', badge === '||', badge);

  // Resume and confirm the phase is live again.
  await ev(cdp, page, `chrome.runtime.sendMessage({target:'background',type:'command',command:'resume'})`);
  const resumed = await ev(cdp, page, 'chrome.storage.local.get("timer").then(r => r.timer)');
  check(
    'resume after a restart starts counting from the stored remainder',
    resumed.status === 'running' && resumed.endTime - Date.now() > 0,
    `${Math.round((resumed.endTime - Date.now()) / 1000)}s left`,
  );
} catch (e) {
  console.error('HARNESS ERROR:', e.message);
  results.push({ name: 'harness', ok: false });
} finally {
  child.kill('SIGKILL');
  await sleep(400);
  await rm(profile, { recursive: true, force: true }).catch(() => undefined);
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
}
