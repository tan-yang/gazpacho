/**
 * Store-asset generator. Renders Chrome Web Store screenshots from the extension itself,
 * so the images can never drift from the shipped UI.
 *
 * Chrome Web Store wants 1280x800 or 640x400. This renders at 1280x800 by compositing the
 * real popup and options page over a branded canvas: no mockups, the same DOM users see.
 */

import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import path from 'node:path';

const EXT_DIR = process.argv[2] ?? path.resolve('dist');
const OUT = process.argv[3] ?? path.resolve('store/screenshots');
const PORT = Number(process.env.CDP_PORT ?? 9350);
const W = 1280;
const H = 800;

await mkdir(OUT, { recursive: true });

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
      }, 30000);
    });
  }
}

const profile = await mkdtemp(path.join(tmpdir(), 'gz-assets-'));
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
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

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

  let worker;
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
        worker = t;
        break;
      }
    }
    if (worker) break;
    await sleep(200);
  }
  const extId = new URL(worker.url).host;

  async function page(file, width, height) {
    const { targetId } = await cdp.send('Target.createTarget', {
      url: `chrome-extension://${extId}/${file}`,
    });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Runtime.enable', {}, sessionId);
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 2,
      mobile: false,
    }, sessionId);
    await sleep(900);
    return { targetId, sessionId };
  }

  const ev = async (sessionId, expression) => {
    const r = await cdp.send(
      'Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true, userGesture: true },
      sessionId,
    );
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
    return r.result.value;
  };

  const capture = async (sessionId) => {
    const r = await cdp.send('Page.captureScreenshot', { format: 'png' }, sessionId);
    return Buffer.from(r.data, 'base64');
  };

  const popup = await page('popup.html', 300, 430);

  // Seed believable history so screenshots are not of an empty app.
  await ev(
    popup.sessionId,
    `(async () => {
      const p = (n) => String(n).padStart(2, '0');
      // Pin the UI language: the store listing is English, so screenshots must be too.
      // Without this the page follows the browser's UI language, which on a developer
      // machine is often not English, and reviewers see a mismatch.
      const settings = {
        workMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, longBreakInterval: 4,
        tickEnabled: false, tickVolume: 0.35, chimeId: 'chime', chimeEnabled: true,
        notificationsEnabled: true, autoStartNext: false, lang: 'en'
      };
      await chrome.storage.sync.set({ settings });
      await chrome.storage.local.set({ settingsMirror: settings });
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const counts = [3, 5, 4, 0, 2, 6, 4, 3, 7, 5, 2, 4, 6, 3];
      const payload = {};
      for (let d = 13; d >= 0; d -= 1) {
        const day = new Date(today - d * 86400000);
        const key = day.getFullYear() + '-' + p(day.getMonth() + 1) + '-' + p(day.getDate());
        const n = counts[13 - d];
        const recs = [];
        for (let i = 0; i < n; i += 1) {
          const ended = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9 + i, 0, 0).getTime();
          recs.push({ id: String(ended), type: 'work', startedAt: ended - 1500000, durationMs: 1500000, endedAt: ended, day: key });
        }
        if (recs.length) payload['hist:' + key] = recs;
      }
      await chrome.storage.local.set(payload);
      await chrome.runtime.sendMessage({ target: 'background', type: 'settingsChanged' });
    })()`,
  );
  await sleep(700);

  const popupShot = async (name) => {
    const buf = await capture(popup.sessionId);
    await writeFile(path.join('/tmp/opencode', `${name}-raw.png`), buf);
    return buf;
  };

  // State 1: focused and running.
  await ev(
    popup.sessionId,
    `(async () => {
      await chrome.runtime.sendMessage({ target: 'background', type: 'command', command: 'reset' });
      const { timer } = await chrome.storage.local.get('timer');
      timer.doneInCycle = 2;
      await chrome.storage.local.set({ timer });
      await chrome.runtime.sendMessage({ target: 'background', type: 'command', command: 'start' });
      const t2 = (await chrome.storage.local.get('timer')).timer;
      t2.endTime = Date.now() + 17 * 60000 + 42000;
      await chrome.storage.local.set({ timer: t2 });
      await chrome.runtime.sendMessage({ target: 'background', type: 'getState' });
    })()`,
  );
  await sleep(900);
  await popupShot('store-popup-running');

  // The history card on its own: a tall options page cropped mid-section looks broken, and
  // this is the part the caption is about.
  const options = await page('options.html', 1080, 1400);
  await sleep(1400);
  const clip = JSON.parse(
    await ev(
      options.sessionId,
      `(() => {
        const card = [...document.querySelectorAll('.card.wide')]
          .find((c) => c.querySelector('#history-title'));
        const r = card.getBoundingClientRect();
        return JSON.stringify({
          x: Math.round(r.x) - 8, y: Math.round(r.y + window.scrollY) - 8,
          width: Math.round(r.width) + 16, height: Math.round(r.height) + 16
        });
      })()`,
    ),
  );
  const clipShot = await cdp.send(
    'Page.captureScreenshot',
    {
      format: 'png',
      captureBeyondViewport: true,
      clip: { ...clip, scale: 1 },
    },
    options.sessionId,
  );
  await writeFile('/tmp/opencode/store-history-raw.png', Buffer.from(clipShot.data, 'base64'));
  console.log('history card clip:', JSON.stringify(clip));

  // The settings block (header + intervals + sound cards): the listing claims custom
  // intervals and twelve UI languages, so the screenshots need to actually show them.
  const settingsClip = JSON.parse(
    await ev(
      options.sessionId,
      `(() => {
        // Clip to the .page container, not the viewport: at 1080px wide the page is 880px
        // with empty margins, and those margins would shrink the card in the store shot.
        const page = document.querySelector('.page').getBoundingClientRect();
        const head = document.querySelector('.page-head').getBoundingClientRect();
        const cards = [...document.querySelectorAll('.card')];
        const last = cards[1].getBoundingClientRect();
        return JSON.stringify({
          x: Math.round(page.left) - 12,
          y: Math.round(head.top + window.scrollY) - 12,
          width: Math.round(page.width) + 24,
          height: Math.round(last.bottom - head.top) + 24,
        });
      })()`,
    ),
  );
  const settingsShot = await cdp.send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: { ...settingsClip, scale: 1 } },
    options.sessionId,
  );
  await writeFile('/tmp/opencode/store-settings-raw.png', Buffer.from(settingsShot.data, 'base64'));
  console.log('settings clip:', JSON.stringify(settingsClip));

  // Also keep a full-page capture for reference.
  await ev(options.sessionId, 'window.scrollTo(0, 0)');
  await sleep(400);
  const optionsBuf = await capture(options.sessionId);
  await writeFile('/tmp/opencode/store-options-raw.png', optionsBuf);

  await cdp.send(
    'Emulation.setEmulatedMedia',
    { features: [{ name: 'prefers-color-scheme', value: 'dark' }] },
    popup.sessionId,
  );
  await sleep(500);
  await popupShot('store-popup-dark');

  console.log('raw captures written to /tmp/opencode');
} finally {
  child.kill('SIGTERM');
  await sleep(400);
  await rm(profile, { recursive: true, force: true }).catch(() => undefined);
}
