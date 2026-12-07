/**
 * Alarm planning tests.
 *
 * The badge alarm is a one-shot chain anchored to the wall clock: one link per minute while
 * over a minute remains, then one per second during the final countdown, because the badge
 * shows seconds there.
 */

import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/core/settings.js';
import {
  createIdleState,
  nextBadgeBoundary,
  reduce,
  remainingMs,
  type AlarmPlan,
} from '../src/core/timer.js';
import { badgeText } from '../src/core/badge-format.js';
import { MINUTE_MS, SECOND_MS } from '../src/core/units.js';

const T0 = new Date(2026, 11, 6, 9, 0, 0).getTime();
const MIN = MINUTE_MS;
const settings = { ...DEFAULT_SETTINGS };

function startState(over = settings) {
  return reduce(createIdleState(over), { type: 'START' }, T0, over).state;
}

function planOf(effects: ReturnType<typeof reduce>['effects']): AlarmPlan {
  const e = effects.find((x) => x.type === 'alarms');
  if (!e || e.type !== 'alarms') throw new Error('no alarm plan');
  return e.plan;
}

describe('alarm plan', () => {
  it('start arms the phase alarm at endTime and a badge alarm at the first text change', () => {
    const { effects, state } = reduce(createIdleState(settings), { type: 'START' }, T0, settings);
    const plan = planOf(effects);
    expect(plan.phaseAt).toBe(state.endTime);
    expect(plan.badgeAt).toBe(T0 + 1);
    expect(plan.preciseAt).toBeNull(); // not yet inside the last 90s
  });

  it('walks one minute at a time while over a minute remains', () => {
    const state = startState();
    let now = T0;
    const boundaries: number[] = [];
    // Collect every minute boundary until the badge switches to seconds.
    while (remainingMs(state, now) > MINUTE_MS) {
      const next = nextBadgeBoundary(state, now);
      if (next === null) break;
      boundaries.push(next);
      now = next;
    }
    // 25m down through 1m: 25 minute-boundaries (25→24 … 1, each 60s apart).
    expect(boundaries.length).toBe(25);
    for (let i = 1; i < boundaries.length; i += 1) {
      expect(boundaries[i]! - boundaries[i - 1]!).toBeCloseTo(MINUTE_MS, -2);
    }
    // Now strictly inside the final minute.
    expect(remainingMs(state, now)).toBeLessThanOrEqual(MINUTE_MS);
    expect(badgeText(state, now)).toMatch(/^\d+s$/);
  });

  it('walks one second at a time during the final minute', () => {
    const state = startState();
    // 5 seconds left.
    let now = (state.endTime as number) - 5 * SECOND_MS;
    const seen: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      const next = nextBadgeBoundary(state, now);
      if (next === null) break;
      seen.push(badgeText(state, next));
      now = next;
    }
    expect(seen).toEqual(['4s', '3s', '2s', '1s']);
    // Once a second or less remains there is nothing left to show.
    expect(nextBadgeBoundary(state, now)).toBeNull();
  });

  it('a phase inside the last 90s arms both the precise timer and the second chain', () => {
    const state = startState();
    const late = T0 + 24 * MIN + 30_000; // 30s left
    const { effects } = reduce(state, { type: 'RECONCILE' }, late, settings);
    const plan = planOf(effects);
    expect(plan.preciseAt).toBe(state.endTime);
    expect(plan.phaseAt).toBe(state.endTime);
    // The badge still changes every second here, so a boundary must exist.
    expect(plan.badgeAt).not.toBeNull();
    expect(plan.badgeAt!).toBeGreaterThan(late);
    expect(plan.badgeAt!).toBeLessThanOrEqual(late + 1000);
  });

  it('pausing clears every scheduled trigger', () => {
    const state = startState();
    const { effects } = reduce(state, { type: 'PAUSE' }, T0 + 3 * MIN, settings);
    expect(planOf(effects)).toEqual({ phaseAt: null, badgeAt: null, preciseAt: null });
  });

  it('reconcile while idle clears alarms rather than leaving orphans', () => {
    const { effects } = reduce(createIdleState(settings), { type: 'RECONCILE' }, T0, settings);
    expect(planOf(effects)).toEqual({ phaseAt: null, badgeAt: null, preciseAt: null });
  });

  it('a 1-minute phase chains per second all the way down', () => {
    const oneMin = { ...settings, workMinutes: 1 };
    const state = reduce(createIdleState(oneMin), { type: 'START' }, T0, oneMin).state;
    const first = nextBadgeBoundary(state, T0);
    expect(first).not.toBeNull();
    // One second later the label is still seconds.
    expect(badgeText(state, first as number)).toBe('59s');
  });

  it('never plans a boundary in the past or on the same instant twice', () => {
    const state = startState();
    let now = T0;
    for (let i = 0; i < 200; i += 1) {
      const next = nextBadgeBoundary(state, now);
      if (next === null) break;
      expect(next).toBeGreaterThan(now);
      now = next;
    }
  });
});
