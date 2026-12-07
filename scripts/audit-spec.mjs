/**
 * Spec compliance audit. Each entry maps a line from the "avoid these pitfalls" list in
 * the MVP spec to the code that satisfies it, and to the test that proves it. This is a
 * checklist for a human reviewer, not an automated test: it prints the mapping and fails
 * if a referenced file no longer contains the marker it names.
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

const checks = [
  {
    n: 1,
    name: 'endTime timestamps, two alarms, wake reconcile, last-90s precise finish',
    files: [
      ['src/core/timer.ts', ['endTime', 'nextBadgeBoundary', 'PRECISE_WINDOW_MS', 'normalizeRunning']],
      ['src/background/alarms.ts', ['PHASE_ALARM', 'BADGE_ALARM', "when"]],
      ['src/background/sw.ts', ['onAlarm', 'reconcile', 'reload']],
      ['src/background/runner.ts', ['armPreciseTimer', 'setTimeout']],
    ],
    tests: ['test/alarms.test.ts', 'test/timer.test.ts', 'test/runner.test.ts'],
  },
  {
    n: 2,
    name: 'pause/resume never throws, persist before notify, pause clears alarms',
    files: [
      ['src/core/timer.ts', ['if (state.status !== \'paused\') return { state, effects: [] }']],
      ['src/background/runner.ts', ['await commit(', 'for (const effect of result.effects)']],
    ],
    tests: ['test/timer.test.ts', 'test/runner.test.ts'],
  },
  {
    n: 3,
    name: 'count +1 and stop in one write, keyed by phase end time',
    files: [
      ['src/core/timer.ts', ['id: String(endedAt)']],
      ['src/background/storage.ts', ['already', 'chrome.storage.local.set(payload)']],
    ],
    tests: ['test/runner.test.ts'],
  },
  {
    n: 4,
    name: 'month statistics compare full YYYY-MM-DD keys',
    files: [['src/core/history.ts', ['isInMonth', 'split(\'-\')']]],
    tests: ['test/history.test.ts'],
  },
  {
    n: 5,
    name: 'corrupt history is quarantined, never silently emptied',
    files: [['src/background/storage.ts', ['CORRUPT_PREFIX', 'quarantine']]],
    tests: ['test/runner.test.ts'],
  },
  {
    n: 6,
    name: 'badge never clips: floors minutes, shows seconds under a minute, contrast >= 4.5:1',
    files: [['src/core/badge-format.ts', ['Math.floor', 'remainingLabel', 'contrastWithWhite']]],
    tests: ['test/badge.test.ts'],
  },
  {
    n: 7,
    name: 'ready gate guards every entry point',
    files: [['src/background/sw.ts', ['ready()', 'bootReconcile']]],
    tests: ['test/runner.test.ts'],
  },
  {
    n: 8,
    name: 'settings clamp to 1-1440 minutes and a 24-session interval',
    files: [['src/core/settings.ts', ['MAX_PHASE_MINUTES = 1440', 'MAX_LONG_BREAK_INTERVAL = 24']]],
    tests: ['test/settings.test.ts'],
  },
  {
    n: 9,
    name: 'sound is synthesized with WebAudio, no audio files',
    files: [
      ['src/core/sound-spec.ts', ['CHIME_RECIPES', 'TICK_TONE']],
      ['src/offscreen/audio.ts', ['createOscillator']],
    ],
    tests: ['test/e2e/extension.mjs'],
  },
  {
    n: 10,
    name: 'permissions are exactly alarms, storage, notifications, offscreen',
    files: [['manifest.json', ['"alarms", "storage", "notifications", "offscreen"']]],
    tests: ['scripts/check-package.mjs'],
  },
  {
    n: 11,
    name: 'package under 1 MB, no framework or chart library',
    files: [['package.json', ['esbuild']]],
    tests: ['scripts/check-package.mjs'],
  },
];

let failed = 0;

for (const check of checks) {
  const missing = [];
  for (const [file, markers] of check.files) {
    const text = await readFile(path.join(root, file), 'utf8');
    for (const marker of markers) {
      if (!text.includes(marker)) missing.push(`${file}: ${marker}`);
    }
  }
  const status = missing.length === 0 ? 'ok  ' : 'MISS';
  console.log(`${status} ${String(check.n).padStart(2)}. ${check.name}`);
  console.log(`       code:  ${check.files.map(([f]) => f).join(', ')}`);
  console.log(`       tests: ${check.tests.join(', ')}`);
  for (const m of missing) console.log(`       missing marker -> ${m}`);
  if (missing.length > 0) failed += 1;
}

console.log(`\n${checks.length - failed}/${checks.length} pitfalls covered by named code and tests`);
process.exit(failed > 0 ? 1 : 0);
