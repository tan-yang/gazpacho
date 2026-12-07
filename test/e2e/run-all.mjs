/**
 * Runs every end-to-end harness against a fresh production build.
 *
 * These drive a real Chromium with the unpacked extension over CDP. They need a Chromium
 * binary; set CHROME_BIN if it is not at the default path. Each harness exits non-zero on
 * failure, and this runner stops at the first failure.
 */

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const dist = path.join(root, 'dist');

const CHROME_CANDIDATES = [
  process.env.CHROME_BIN,
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const chrome = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chrome) {
  console.error('No Chromium/Chrome binary found. Set CHROME_BIN to run the e2e suites.');
  process.exit(1);
}
if (!existsSync(dist)) {
  console.error('dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

function run(script, args, env = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(root, 'test', 'e2e', script), ...args], {
      stdio: 'inherit',
      env: { ...process.env, ...env, CHROME_BIN: chrome },
    });
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

const stages = [
  { label: 'Extension behaviour (production build)', script: 'extension.mjs', args: [dist], port: '9333' },
  { label: 'Browser restart survival', script: 'restart.mjs', args: [dist], port: '9339' },
  { label: 'Backup export / import round trip', script: 'backup.mjs', args: [dist], port: '9344' },
  { label: 'System clock changes', script: 'clock.mjs', args: [dist], port: '9351' },
  { label: 'Settings editing and clamping', script: 'settings-ui.mjs', args: [dist], port: '9353' },
  { label: 'Preview button and tick audio', script: 'audio.mjs', args: [dist], port: '9354' },
  { label: 'Ten-language UI', script: 'i18n.mjs', args: [dist], port: '9362' },
  { label: 'WCAG AA contrast on both pages', script: 'contrast.mjs', args: [dist], port: '9348' },
];

// The dev-cycle harness needs a compressed-time build; build it into a temp dir.
const devDist = path.join(root, 'dist-e2e-dev');

const results = [];
for (const stage of stages) {
  console.log(`\n=== ${stage.label} ===`);
  const code = await run(stage.script, stage.args, { CDP_PORT: stage.port });
  results.push({ ...stage, ok: code === 0 });
  if (code !== 0) break;
}

if (results.every((r) => r.ok)) {
  console.log('\n=== Dev-time cycle (1 minute = 1 second) ===');
  const devBuild = spawn(process.execPath, [path.join(root, 'scripts', 'build.mjs')], {
    stdio: 'inherit',
    env: { ...process.env, GZ_DEV_SECONDS: '1', GZ_OUTDIR: devDist },
  });
  const buildCode = await new Promise((r) => devBuild.on('exit', r));

  if (buildCode === 0) {
    const code = await run('dev-cycle.mjs', [devDist], { CDP_PORT: '9341' });
    results.push({ label: 'dev cycle', ok: code === 0 });

    // The audio-lifetime check needs a long phase in compressed time, so it reuses the
    // dev build rather than rebuilding.
    const audioCode = await run('audio-lifetime.mjs', [devDist], { CDP_PORT: '9352' });
    results.push({ label: 'audio lifetime', ok: audioCode === 0 });
  } else {
    results.push({ label: 'dev build', ok: false });
  }
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} e2e suites passed`);
if (failed.length) {
  for (const f of failed) console.error(`  ✗ ${f.label}`);
  process.exit(1);
}
