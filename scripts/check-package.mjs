/**
 * Pre-publish guard. Fails the build if a rule from the spec would be violated:
 *  - permissions are exactly alarms, storage, notifications, offscreen
 *  - no forbidden permissions / host permissions
 *  - no audio or image bloat, no remote URLs, no eval
 *  - the built package is under 1 MB
 *  - the dev time-scale flag is absent from production output
 */

import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');

const REQUIRED = ['alarms', 'storage', 'notifications', 'offscreen'];
const FORBIDDEN_PERMISSIONS = ['tabs', 'history', 'webNavigation', 'contextMenus', 'scripting', 'downloads'];
const MAX_BYTES = 1024 * 1024;
const AUDIO_EXT = /\.(mp3|wav|ogg|m4a|aac|flac)$/i;

const failures = [];
const notes = [];

function fail(msg) {
  failures.push(msg);
}
function note(msg) {
  notes.push(msg);
}

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

if (!existsSync(dist)) {
  console.error('dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

// --- manifest --------------------------------------------------------------
const manifest = JSON.parse(await readFile(path.join(dist, 'manifest.json'), 'utf8'));

const perms = [...(manifest.permissions ?? [])].sort();
const expected = [...REQUIRED].sort();
if (JSON.stringify(perms) !== JSON.stringify(expected)) {
  fail(`permissions must be exactly ${expected.join(', ')} — got ${perms.join(', ') || '(none)'}`);
}
for (const p of FORBIDDEN_PERMISSIONS) {
  if (perms.includes(p)) fail(`forbidden permission declared: ${p}`);
}
if (manifest.host_permissions?.length) fail('host_permissions must be empty');
if (manifest.optional_permissions?.length) note(`optional_permissions present: ${manifest.optional_permissions}`);
if (manifest.manifest_version !== 3) fail('manifest_version must be 3');
if (manifest.content_scripts?.length) fail('content scripts are not part of the MVP');

// --- localization ----------------------------------------------------------
// The item name and description live in _locales so the Chrome Web Store can list a
// localized name per language. A missing default locale, a missing message, or a locale
// folder without a messages.json would silently fall back to an empty name in the store.
if (manifest.name !== '__MSG_appName__') fail('name must be __MSG_appName__');
if (manifest.description !== '__MSG_appDescription__') fail('description must be __MSG_appDescription__');
if (!manifest.default_locale) fail('default_locale is required when using __MSG_ placeholders');

const localesDir = path.join(dist, '_locales');
if (!existsSync(localesDir)) {
  fail('_locales/ was not copied into the package');
} else {
  const localeNames = (await readdir(localesDir, { withFileTypes: true }))
    .filter((e) => e.isDirectory())
    .map((e) => e.name);

  if (!localeNames.includes(manifest.default_locale)) {
    fail(`default_locale "${manifest.default_locale}" has no _locales/${manifest.default_locale}/messages.json`);
  }

  for (const locale of localeNames) {
    const file = path.join(localesDir, locale, 'messages.json');
    if (!existsSync(file)) {
      fail(`_locales/${locale}/messages.json is missing`);
      continue;
    }
    let messages;
    try {
      messages = JSON.parse(await readFile(file, 'utf8'));
    } catch {
      fail(`_locales/${locale}/messages.json is not valid JSON`);
      continue;
    }
    for (const key of ['appName', 'appDescription']) {
      const value = messages[key]?.message;
      if (typeof value !== 'string' || value.trim() === '') {
        fail(`_locales/${locale}/messages.json has no usable "${key}"`);
      }
    }
    // Chrome rejects a store description over 132 characters; catch it here, not at upload.
    const desc = messages.appDescription?.message ?? '';
    if (desc.length > 132) fail(`_locales/${locale} appDescription is ${desc.length} chars (max 132)`);
    if ((messages.appName?.message ?? '').length > 75) {
      fail(`_locales/${locale} appName is too long (max 75)`);
    }
  }

  const defaultName = JSON.parse(
    await readFile(path.join(localesDir, manifest.default_locale, 'messages.json'), 'utf8'),
  ).appName?.message ?? '';
  if (!defaultName.includes('Pomodoro')) {
    fail('the default-locale name must contain "Pomodoro" for search');
  }
  // The brand stays first in every locale. The end-to-end harnesses find the extension by
  // looking for "Gazpacho" in the manifest name, so a locale that drops it breaks them.
  for (const locale of localeNames) {
    const name = JSON.parse(
      await readFile(path.join(localesDir, locale, 'messages.json'), 'utf8'),
    ).appName?.message ?? '';
    if (!name.startsWith('Gazpacho')) {
      fail(`_locales/${locale} appName must start with "Gazpacho"`);
    }
  }
  note(`${localeNames.length} locales: ${localeNames.sort().join(', ')}`);
}

// --- files -----------------------------------------------------------------
const files = await walk(dist);
let total = 0;
for (const f of files) {
  const info = await stat(f);
  total += info.size;
  const rel = path.relative(dist, f);
  if (AUDIO_EXT.test(f)) fail(`audio file shipped: ${rel} (sound must be synthesized)`);
  if (/\.map$/.test(f)) fail(`source map shipped: ${rel}`);
}

if (total > MAX_BYTES) {
  fail(`package ${(total / 1024).toFixed(1)} KiB exceeds the 1 MiB budget`);
} else {
  note(`package size ${(total / 1024).toFixed(1)} KiB / 1024 KiB`);
}

// --- source hygiene --------------------------------------------------------
if (files.some((f) => path.basename(f) === 'DEV-BUILD-DO-NOT-SHIP.txt')) {
  fail('this is a dev build (time scale compressed); rebuild with `npm run build`');
}

const scriptFiles = files.filter((f) => f.endsWith('.js'));
for (const f of scriptFiles) {
  const text = await readFile(f, 'utf8');
  const rel = path.relative(dist, f);
  if (text.includes('GZ_DEV_SCALE') || text.includes('__GZ_DEV__')) {
    fail(`dev build flag leaked into ${rel}`);
  }
  if (/\beval\s*\(/.test(text)) fail(`eval() in ${rel}`);
  if (/chrome\.(tabs|contextMenus|history)\./.test(text)) fail(`forbidden API use in ${rel}`);
  const remote = text.match(/https?:\/\/[^\s'"`)]+/g) ?? [];
  for (const url of remote) {
    if (url.includes('github.com/tan-yang/gazpacho')) continue;
    fail(`remote URL in ${rel}: ${url}`);
  }
}

const htmlFiles = files.filter((f) => f.endsWith('.html'));
for (const f of htmlFiles) {
  const text = await readFile(f, 'utf8');
  const rel = path.relative(dist, f);
  if (/<script[^>]+src=["']https?:/i.test(text)) fail(`remote script in ${rel}`);
  if (/<link[^>]+href=["']https?:/i.test(text)) fail(`remote stylesheet in ${rel}`);

  // Every page except the offscreen host must load a script. A missing <script> tag looks
  // fine to a browser (blank page, no error) but silently disables the whole page, which is
  // exactly how the audio host was once broken.
  const expectedScript = rel.replace(/\.html$/, '.js');
  const hasScript = new RegExp(`<script[^>]+src=["']${expectedScript.replace('.', '\\.')}`).test(text);
  if (!hasScript) fail(`${rel} does not load ${expectedScript}`);
}

// --- report ---------------------------------------------------------------
for (const n of notes) console.log(`  ${n}`);
if (failures.length > 0) {
  console.error('\nPackage check FAILED:');
  for (const f of failures) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log('\nPackage check passed.');
