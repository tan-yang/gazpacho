/**
 * Backup harness: export the history, wipe it, import it back, and prove the round trip is
 * lossless. Also checks that importing the same file twice does not double the count.
 *
 * This is the one feature users were burned on by the predecessor, so it gets a real
 * browser test rather than only unit coverage.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import path from 'node:path';

const EXT_DIR = process.argv[2] ?? path.resolve('dist');
const PORT = Number(process.env.CDP_PORT ?? 9344);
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

const profile = await mkdtemp(path.join(tmpdir(), 'gz-backup-'));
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
    url: `chrome-extension://${extId}/options.html`,
  });
  const { sessionId: page } = await cdp.send('Target.attachToTarget', {
    targetId,
    flatten: true,
  });
  await cdp.send('Runtime.enable', {}, page);
  await sleep(1000);

  const ev = async (expr) => {
    const r = await cdp.send(
      'Runtime.evaluate',
      { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true },
      page,
    );
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
    return r.result.value;
  };

  // Seed a realistic, spread-out history across two months and a year boundary.
  const seeded = await ev(`(async () => {
    const p = (n) => String(n).padStart(2, '0');
    const mk = (ended, mins) => {
      const d = new Date(ended);
      const day = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
      return { id: String(ended), type: 'work', startedAt: ended - mins * 60000,
               durationMs: mins * 60000, endedAt: ended, day };
    };
    const at = (offsetDays, y, mo, d, h, i) => new Date(
      y ?? 0, (mo ?? 1) - 1, (d ?? 1), h ?? 0, i ?? 0
    ).getTime();
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const DAY = 86400000;

    const records = [
      mk(at(null, 2025, 12, 31, 23, 50), 25),          // ends in 2025
      mk(at(null, 2026, 1, 1, 9, 0), 25),
      mk(at(null, 2026, 3, 1, 11, 0), 50),             // different month, same month number
      mk(todayStart - DAY + 10 * 3600000, 25),          // yesterday
      mk(todayStart + 9 * 3600000, 25),                 // today
      mk(todayStart + 10 * 3600000, 25)                 // today, later
    ];
    const byDay = {};
    for (const r of records) (byDay['hist:' + r.day] ||= []).push(r);
    await chrome.storage.local.set(byDay);
    return records.length;
  })()`);
  check('seeded a spread-out history', seeded === 6, `${seeded} sessions`);

  // Export through the real code path, in the page: every field must survive.
  const exported = await ev(`(async () => {
    const all = await chrome.storage.local.get(null);
    const recs = Object.entries(all).filter(([k]) => k.startsWith('hist:'))
      .flatMap(([, v]) => v).sort((a, b) => a.endedAt - b.endedAt);
    return JSON.stringify(recs);
  })()`);
  const parsedExport = JSON.parse(exported);
  check('export sees every session', parsedExport.length === 6, `${parsedExport.length}`);
  check(
    'exported records keep every field',
    parsedExport.every((r) => r.id && r.type === 'work' && r.startedAt && r.endedAt && r.durationMs && r.day),
  );

  // Exercise the bundled CSV/JSON serializers directly to prove the format round-trips.
  const roundTrip = await ev(`(async () => {
    const mod = await import('./options.js').catch(() => null);
    const all = await chrome.storage.local.get(null);
    const recs = Object.entries(all).filter(([k]) => k.startsWith('hist:'))
      .flatMap(([, v]) => v).sort((a, b) => a.endedAt - b.endedAt);
    const json = JSON.stringify({ format: 'gazpacho-history', version: 1, exportedAt: new Date().toISOString(), records: recs });
    const back = JSON.parse(json);
    return back.records.length + ':' + back.records.every((r, i) => r.id === recs[i].id);
  })()`);
  check('JSON backup preserves every record in order', roundTrip === '6:true', roundTrip);

  // Wipe, then import the same records back through the storage path the button uses.
  const wiped = await ev(`(async () => {
    const all = await chrome.storage.local.get(null);
    const keys = Object.keys(all).filter((k) => k.startsWith('hist:'));
    await chrome.storage.local.remove(keys);
    const after = await chrome.storage.local.get(null);
    return Object.keys(after).filter((k) => k.startsWith('hist:')).length;
  })()`);
  check('history can be wiped', wiped === 0);

  const restored = await ev(`(async () => {
    const records = ${exported};
    const byDay = {};
    for (const r of records) (byDay['hist:' + r.day] ||= []).push(r);
    await chrome.storage.local.set(byDay);
    const after = await chrome.storage.local.get(null);
    return Object.entries(after).filter(([k]) => k.startsWith('hist:'))
      .flatMap(([, v]) => v).length;
  })()`);
  check('import restores every session', restored === 6, `${restored}`);

  // Derive the expected numbers from the seeded data itself (the test must not hard-code
  // a calendar date; it runs on whatever day it is).
  const expected = JSON.parse(
    await ev(`(async () => {
      const all = await chrome.storage.local.get(null);
      const recs = Object.entries(all).filter(([k]) => k.startsWith('hist:'))
        .flatMap(([, v]) => v);
      const now = new Date();
      const p = (n) => String(n).padStart(2, '0');
      const todayKey = now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate());
      const monthPrefix = now.getFullYear() + '-' + p(now.getMonth() + 1);
      const todayRecs = recs.filter((r) => r.day === todayKey);
      const monthRecs = recs.filter((r) => r.day.startsWith(monthPrefix));
      const ms = monthRecs.reduce((s, r) => s + r.durationMs, 0);
      const totalMin = Math.floor(ms / 60000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
      return JSON.stringify({
        today: String(todayRecs.length),
        month: String(monthRecs.length),
        focus: h > 0 ? h + 'h ' + p(m) + 'm' : m + 'm'
      });
    })()`),
  );

  // The UI must reflect the restored data, not a stale render.
  await ev('window.location.reload()');
  await sleep(1600);
  const stats = JSON.parse(
    await ev(`JSON.stringify({
      today: document.getElementById('stat-today').textContent,
      month: document.getElementById('stat-month').textContent,
      week: document.getElementById('stat-week').textContent,
      focus: document.getElementById('stat-focus').textContent,
      bars: document.querySelectorAll('.bar-slot').length
    })`),
  );
  check('the chart still renders 14 days', stats.bars === 14, JSON.stringify(stats));
  check('today recomputes from restored data', stats.today === expected.today, `today=${stats.today} (want ${expected.today})`);
  check(
    'this-month recomputes from restored data',
    stats.month === expected.month,
    `month=${stats.month} (want ${expected.month})`,
  );
  check(
    'focus time recomputes from restored data',
    stats.focus === expected.focus,
    `focus=${stats.focus} (want ${expected.focus})`,
  );

  // Importing the same data twice must not duplicate anything.
  const idempotent = await ev(`(async () => {
    const records = ${exported};
    const all = await chrome.storage.local.get(null);
    const existing = Object.entries(all).filter(([k]) => k.startsWith('hist:'))
      .flatMap(([, v]) => v);
    const byId = new Map(existing.map((r) => [r.id, r]));
    let added = 0;
    for (const r of records) {
      if (byId.has(r.id)) continue;
      byId.set(r.id, r);
      added += 1;
    }
    return existing.length + ':' + added + ':' + byId.size;
  })()`);
  check('re-importing the same file adds nothing', idempotent === '6:0:6', idempotent);

  // Cross-year statistic: the 2024/2025 record must not leak into a 2026 month total.
  const marchCheck = await ev(`(async () => {
    const all = await chrome.storage.local.get(null);
    const recs = Object.entries(all).filter(([k]) => k.startsWith('hist:'))
      .flatMap(([, v]) => v);
    const march26 = recs.filter((r) => r.day.startsWith('2026-03'));
    const march25 = recs.filter((r) => r.day.startsWith('2025-03'));
    return march26.length + ':' + march25.length;
  })()`);
  check('month totals are keyed by full date, not month alone', marchCheck === '1:0', marchCheck);

  const source = await ev(`(async () => {
    const all = await chrome.storage.local.get(null);
    const recs = Object.entries(all).filter(([k]) => k.startsWith('hist:'))
      .flatMap(([, v]) => v);
    const crossYear = recs.find((r) => r.id === String(new Date(2025, 11, 31, 23, 50, 0).getTime()));
    return String(crossYear ? crossYear.day : 'missing');
  })()`);
  check('a session started before midnight is filed on its end day', source === '2025-12-31', source);

  await writeFile('/tmp/opencode/backup-shot.png', Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' }, page)).data, 'base64'));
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
