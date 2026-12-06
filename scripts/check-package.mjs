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
if (!manifest.name.includes('Pomodoro')) fail('name must contain "Pomodoro" for search');
if (manifest.content_scripts?.length) fail('content scripts are not part of the MVP');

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
