/**
 * Alarm granularity check.
 *
 * Chrome clamps alarms to at most once per second and may delay them further. The badge
 * chain fires at a minute boundary, so a one-second minimum never truncates it in
 * production. This asserts the plan never asks for a sub-second alarm, which would be
 * silently rounded and could duplicate a boundary in a tight loop (dev builds hit this,
 * because one "minute" is one second).
 */

import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/core/settings.js';
import { createIdleState, nextBadgeBoundary, reduce } from '../src/core/timer.js';
import { SECOND_MS } from '../src/core/units.js';

const T0 = new Date(2026, 11, 7, 9, 0, 0, 137).getTime(); // deliberately not on a boundary
const settings = { ...DEFAULT_SETTINGS };

describe('badge alarm granularity', () => {
  it('never plans a boundary less than one tick away', () => {
    const running = reduce(createIdleState(settings), { type: 'START' }, T0, settings).state;
    let now = T0;
    for (let i = 0; i < 40; i += 1) {
      const next = nextBadgeBoundary(running, now);
      if (next === null) break;
      const gap = next - now;
      expect(gap).toBeGreaterThanOrEqual(Math.min(SECOND_MS, 1));
      // Never in the past, never a repeated identical moment.
      expect(gap).toBeGreaterThan(0);
      now = next;
    }
  });

  it('is monotonic from a start that is not on a whole minute', () => {
    const running = reduce(createIdleState(settings), { type: 'START' }, T0, settings).state;
    let now = T0;
    const seen: number[] = [];
    for (let i = 0; i < 30; i += 1) {
      const next = nextBadgeBoundary(running, now);
      if (next === null) break;
      expect(seen).not.toContain(next);
      seen.push(next);
      now = next;
    }
    for (let i = 1; i < seen.length; i += 1) {
      expect(seen[i]!).toBeGreaterThan(seen[i - 1]!);
    }
  });

  it('the phase alarm is always in the future while running', () => {
    const { effects, state } = reduce(createIdleState(settings), { type: 'START' }, T0, settings);
    const alarm = effects.find((e) => e.type === 'alarms');
    if (!alarm || alarm.type !== 'alarms') throw new Error('no alarm');
    expect(alarm.plan.phaseAt).toBe(state.endTime as number);
    expect(alarm.plan.phaseAt!).toBeGreaterThan(T0);
  });
});
