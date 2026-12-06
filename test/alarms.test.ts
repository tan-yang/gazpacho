/**
 * Alarm planning tests. The badge alarm is a one-shot chain anchored to the wall clock,
 * so these assertions pin down that each link lands exactly where the digit changes.
 */

import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/core/settings.js';
import { createIdleState, nextBadgeBoundary, reduce, remainingMs, type AlarmPlan } from '../src/core/timer.js';

const T0 = new Date(2026, 11, 6, 9, 0, 0).getTime();
const MIN = 60_000;
const settings = { ...DEFAULT_SETTINGS };

function startState() {
  return reduce(createIdleState(settings), { type: 'START' }, T0, settings).state;
}

function planOf(effects: ReturnType<typeof reduce>['effects']): AlarmPlan {
  const e = effects.find((x) => x.type === 'alarms');
  if (!e || e.type !== 'alarms') throw new Error('no alarm plan');
  return e.plan;
}

describe('alarm plan', () => {
  it('start arms the phase alarm at endTime and a badge alarm at the first digit change', () => {
    const { effects, state } = reduce(createIdleState(settings), { type: 'START' }, T0, settings);
    const plan = planOf(effects);
    expect(plan.phaseAt).toBe(state.endTime);
    expect(plan.badgeAt).toBe(T0 + 1);
    expect(plan.preciseAt).toBeNull(); // not yet inside the last 90s
  });

  it('the badge chain walks one minute at a time down to the final minute', () => {
    const state = startState();
    let now = T0;
    const boundaries: number[] = [];
    for (let i = 0; i < 26; i += 1) {
      const next = nextBadgeBoundary(state, now);
      if (next === null) break;
      boundaries.push(next);
      expect(remainingMs(state, next)).toBeLessThanOrEqual(25 * MIN);
      now = next;
    }
    // 25m -> 24m -> ... -> 1m -> <1m is 25 digit changes, then the chain stops.
    expect(boundaries.length).toBe(25);
    for (let i = 1; i < boundaries.length - 1; i += 1) {
      expect(boundaries[i]! - boundaries[i - 1]!).toBeCloseTo(MIN, -2);
    }
  });

  it('a phase inside the last 90s also arms the precise timer at endTime', () => {
    const state = startState();
    const late = T0 + 24 * MIN + 30_000; // 30s left
    const { effects } = reduce(state, { type: 'RECONCILE' }, late, settings);
    const plan = planOf(effects);
    expect(plan.preciseAt).toBe(state.endTime);
    expect(plan.badgeAt).toBeNull(); // no more digit changes
    expect(plan.phaseAt).toBe(state.endTime);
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

  it('a 1-minute phase arms a single badge boundary, then stops', () => {
    const oneMin = { ...settings, workMinutes: 1 };
    const state = reduce(createIdleState(oneMin), { type: 'START' }, T0, oneMin).state;
    const first = nextBadgeBoundary(state, T0);
    expect(first).toBe(T0 + 1); // 1m -> <1m
    expect(nextBadgeBoundary(state, first as number)).toBeNull();
  });
});
