/**
 * Settings-editing harness.
 *
 * The clamp is a correctness rule, but typing in a number field must still feel normal. This
 * drives the real options page: type a value, clear it, jump between fields, and check both
 * what got stored and what stayed on screen.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import path from 'node:path';

const EXT_DIR = process.argv[2] ?? path.resolve('dist');
const PORT = Number(process.env.CDP_PORT ?? 9353);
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

const profile = await mkdtemp(path.join(tmpdir(), 'gz-settings-'));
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

  /** Type a value into a field the way a user does: focus, clear, insert, blur later. */
  const typeInto = async (id, value) => {
    await ev(`(() => {
      const el = document.getElementById('${id}');
      el.focus();
      el.value = ${JSON.stringify(value)};
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
  };
  const blurField = async (id) => {
    await ev(`document.getElementById('${id}').blur()`);
  };
  const stored = () =>
    ev('chrome.storage.sync.get("settings").then(r => r.settings)');
  const shown = (id) => ev(`document.getElementById('${id}').value`);
  const flagged = (id) => ev(`document.getElementById('${id}').classList.contains('invalid')`);

  check('defaults load into the form', (await shown('workMinutes')) === '25');

  // The page header shows the same mark Chrome draws in the toolbar. A broken <img> would
  // silently render nothing, so assert the asset actually decoded.
  const brand = JSON.parse(
    await ev(`(() => {
      const img = document.querySelector('.brand-mark');
      return JSON.stringify({
        present: !!img,
        loaded: !!img && img.complete && img.naturalWidth > 0,
        width: img ? img.naturalWidth : 0,
      });
    })()`),
  );
  check('the header shows the product icon', brand.present && brand.loaded && brand.width >= 32, JSON.stringify(brand));

  // A normal edit.
  await typeInto('workMinutes', '40');
  await sleep(600);
  check('a valid edit saves', (await stored())?.workMinutes === 40, `${(await stored())?.workMinutes}`);

  // Clearing the box must not persist a clamped 1 and must not fight the typing.
  await typeInto('workMinutes', '');
  await sleep(700);
  check('an empty box is flagged, not silently saved as 1', (await flagged('workMinutes')) === true);
  check(
    'an empty box leaves the stored value alone while typing',
    (await stored())?.workMinutes === 40,
    `${(await stored())?.workMinutes}`,
  );

  // Finish typing a number.
  await typeInto('workMinutes', '30');
  await sleep(600);
  check('completing the number saves it', (await stored())?.workMinutes === 30);

  // Out of range: clamp on blur, and say what happened.
  await typeInto('shortBreakMinutes', '9999');
  await sleep(400);
  check('an out-of-range value is flagged while typing', (await flagged('shortBreakMinutes')) === true);
  await blurField('shortBreakMinutes');
  await sleep(500);
  check(
    'leaving the field clamps the visible value to 1440',
    (await shown('shortBreakMinutes')) === '1440',
    await shown('shortBreakMinutes'),
  );
  check('the clamped value is what got stored', (await stored())?.shortBreakMinutes === 1440);

  // Restore something sane.
  await typeInto('shortBreakMinutes', '5');
  await blurField('shortBreakMinutes');
  await sleep(500);

  // Interval cap.
  await typeInto('longBreakInterval', '99');
  await blurField('longBreakInterval');
  await sleep(500);
  check(
    'the long-break interval clamps to 24',
    (await shown('longBreakInterval')) === '24' && (await stored())?.longBreakInterval === 24,
    `${await shown('longBreakInterval')} / ${(await stored())?.longBreakInterval}`,
  );
  await typeInto('longBreakInterval', '4');
  await blurField('longBreakInterval');
  await sleep(500);

  // Non-numeric input must not brick the form.
  await typeInto('longBreakMinutes', 'abc');
  await blurField('longBreakMinutes');
  await sleep(500);
  const afterJunk = await shown('longBreakMinutes');
  check(
    'junk input falls back to a valid number',
    /^\d+$/.test(afterJunk) && Number(afterJunk) >= 1,
    afterJunk,
  );

  // A toggle saves immediately, no blur needed.
  await ev(`(() => {
    const el = document.getElementById('autoStartNext');
    el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await sleep(700);
  check('toggles save on change', (await stored())?.autoStartNext === true);

  // The save confirmation must read as a page-level message, not as part of the
  // intervals card (it used to sit inside that card and looked like a field's own status).
  await typeInto('workMinutes', '41');
  await sleep(800);
  const toastState = JSON.parse(
    await ev(`(() => {
      const el = document.getElementById('toast');
      const card = document.getElementById('settings-title').closest('.card');
      return JSON.stringify({
        exists: !!el,
        visible: el ? el.classList.contains('visible') : false,
        text: el ? el.textContent.trim() : '',
        insideIntervalsCard: el ? card.contains(el) : true,
        position: el ? getComputedStyle(el).position : '',
      });
    })()`),
  );
  check('the saved message is a page-level toast', toastState.exists && toastState.text.length > 0, toastState.text);
  check('the toast escapes the intervals card', toastState.insideIntervalsCard === false);
  check('the toast is visible right after a save', toastState.visible === true);
  await sleep(1800);
  check(
    'the toast fades on its own',
    (await ev(`document.getElementById('toast').classList.contains('visible')`)) === false,
  );

  // No text selection: this should feel like a window, not a document.
  const selection = await ev(`getComputedStyle(document.body).userSelect`);
  check('the options page does not select text', selection === 'none', selection);
  const fieldSelection = await ev(`getComputedStyle(document.getElementById('workMinutes')).userSelect`);
  check('inputs still allow selection', fieldSelection === 'text', fieldSelection);

  // The badge must reflect the new focus length when idle.
  await ev(`chrome.runtime.sendMessage({ target: 'background', type: 'settingsChanged' })`);
  await typeInto('workMinutes', '25');
  await blurField('workMinutes');
  await sleep(700);
  await ev(`chrome.runtime.sendMessage({ target: 'background', type: 'command', command: 'reset' })`);
  await sleep(400);
  const badge = await ev('chrome.action.getBadgeText({})');
  check('the badge follows the configured focus length', badge === '25', badge);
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
