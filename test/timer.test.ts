import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, type Settings } from '../src/core/settings.js';
import {
  createIdleState,
  formatRemaining,
  isComplete,
  localDayKey,
  nextBadgeBoundary,
  normalizeRunning,
  reduce,
  remainingMs,
  type TimerEvent,
  type TimerState,
} from '../src/core/timer.js';

const T0 = new Date(2026, 11, 6, 9, 0, 0).getTime(); // 2026-12-06 09:00 local
const MIN = 60_000;

let settings: Settings;

beforeEach(() => {
  settings = { ...DEFAULT_SETTINGS };
});

function apply(state: TimerState, event: TimerEvent, now: number, s: Settings = settings) {
  return reduce(state, event, now, s);
}

const idle = () => createIdleState(settings);

describe('start', () => {
  it('sets endTime from the wall clock and starts running', () => {
    const { state } = apply(idle(), { type: 'START' }, T0);
    expect(state.status).toBe('running');
    expect(state.endTime).toBe(T0 + 25 * MIN);
    expect(state.durationMs).toBe(25 * MIN);
    expect(state.startedAt).toBe(T0);
  });

  it('ignores START while already running or paused (no throw, no reset)', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const again = apply(running, { type: 'START' }, T0 + 1000);
    expect(again.state).toBe(running);
    expect(again.effects).toEqual([]);

    const paused = apply(running, { type: 'PAUSE' }, T0 + 1000).state;
    const onPaused = apply(paused, { type: 'START' }, T0 + 2000);
    expect(onPaused.state).toBe(paused);
  });

  it('persists before doing anything else', () => {
    const { effects } = apply(idle(), { type: 'START' }, T0);
    expect(effects[0]).toEqual({ type: 'persist' });
  });
});

describe('pause / resume', () => {
  it('pause 5 minutes then resume keeps the remaining time and records nothing', () => {
    let state = apply(idle(), { type: 'START' }, T0).state;
    const pausedAt = T0 + 5 * MIN;
    const paused = apply(state, { type: 'PAUSE' }, pausedAt);
    state = paused.state;
    expect(state.status).toBe('paused');
    expect(state.endTime).toBeNull();
    expect(state.remainingMs).toBe(20 * MIN);

    // Sit paused for 5 minutes: nothing should change, no completion.
    const resumeAt = pausedAt + 5 * MIN;
    const resumed = apply(state, { type: 'RESUME' }, resumeAt);
    state = resumed.state;
    expect(state.status).toBe('running');
    expect(state.remainingMs).toBeNull();
    expect(state.endTime).toBe(resumeAt + 20 * MIN);
    expect(resumed.session).toBeUndefined();

    // Still not complete right after resuming.
    expect(isComplete(state, resumeAt)).toBe(false);
    expect(remainingMs(state, resumeAt)).toBe(20 * MIN);
  });

  it('pausing a paused timer is a no-op', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const paused = apply(running, { type: 'PAUSE' }, T0 + MIN).state;
    const again = apply(paused, { type: 'PAUSE' }, T0 + 2 * MIN);
    expect(again.state).toBe(paused);
    expect(again.effects).toEqual([]);
  });

  it('resuming a running or idle timer is a no-op and never throws', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    expect(apply(running, { type: 'RESUME' }, T0 + MIN).state).toBe(running);
    expect(() => apply(idle(), { type: 'RESUME' }, T0)).not.toThrow();
    expect(apply(idle(), { type: 'RESUME' }, T0).state).toStrictEqual(idle());
  });

  it('pause clears the phase alarm and the precise timer', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const { effects } = apply(running, { type: 'PAUSE' }, T0 + MIN);
    const alarm = effects.find((e) => e.type === 'alarms');
    expect(alarm).toBeDefined();
    if (alarm && alarm.type === 'alarms') {
      expect(alarm.plan).toEqual({ phaseAt: null, badgeAt: null, preciseAt: null });
    }
  });

  it('resume recomputes endTime and re-arms alarms', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const paused = apply(running, { type: 'PAUSE' }, T0 + MIN).state;
    const { state, effects } = apply(paused, { type: 'RESUME' }, T0 + 30 * MIN);
    const alarm = effects.find((e) => e.type === 'alarms');
    expect(alarm && alarm.type === 'alarms' && alarm.plan.phaseAt).toBe(state.endTime);
    expect(state.endTime).toBe(T0 + 30 * MIN + 24 * MIN);
  });

  it('resuming a paused timer with a zero remainder does not count a session', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const zeroed: TimerState = {
      ...running,
      status: 'paused',
      endTime: null,
      remainingMs: 0,
    };
    const { state, session } = apply(zeroed, { type: 'RESUME' }, T0 + MIN);
    expect(session).toBeUndefined();
    expect(state.status).toBe('idle');
    expect(state.durationMs).toBe(25 * MIN);
  });

  it('tolerates a paused state with a corrupt remaining value', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const broken: TimerState = {
      ...running,
      status: 'paused',
      endTime: null,
      remainingMs: Number.NaN,
    };
    const { state } = apply(broken, { type: 'RESUME' }, T0 + MIN);
    expect(state.status).toBe('running');
    expect(Number.isFinite(state.endTime)).toBe(true);
  });

  it('pausing exactly at the end settles the phase instead of freezing at zero', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const atEnd = running.endTime as number;
    const { state, session } = apply(running, { type: 'PAUSE' }, atEnd);
    expect(session).toBeDefined();
    expect(state.phase).toBe('short');
    expect(state.status).toBe('idle');
  });

  it('never stores a zero remainder when pausing in the last millisecond', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const justBefore = (running.endTime as number) - 1;
    const { state } = apply(running, { type: 'PAUSE' }, justBefore + 0.5);
    expect(state.status).toBe('paused');
    expect(state.remainingMs).toBeGreaterThan(0);
  });

  it('clamps remaining time to [0, duration]', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    expect(remainingMs(running, T0 - 10 * MIN)).toBe(25 * MIN); // clock going backwards
    expect(remainingMs(running, T0 + 60 * MIN)).toBe(0);
  });
});

describe('phase completion', () => {
  it('completes exactly once and emits a session keyed by endTime', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const endTime = running.endTime as number;
    const first = apply(running, { type: 'PHASE_END', endTime }, endTime);
    expect(first.session).toBeDefined();
    expect(first.session?.id).toBe(String(endTime));
    expect(first.session?.type).toBe('work');
    expect(first.session?.endedAt).toBe(endTime);
    expect(first.state.phase).toBe('short');
    expect(first.state.doneInCycle).toBe(1);

    // A duplicate PHASE_END (alarm + precise timer) settles nothing.
    const second = apply(first.state, { type: 'PHASE_END', endTime }, endTime);
    expect(second.session).toBeUndefined();
    expect(second.state).toBe(first.state);
  });

  it('ignores a PHASE_END carrying a stale endTime', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const stale = running.endTime as number;
    const paused = apply(running, { type: 'PAUSE' }, T0 + MIN).state;
    const resumed = apply(paused, { type: 'RESUME' }, T0 + 5 * MIN).state;
    const result = apply(resumed, { type: 'PHASE_END', endTime: stale }, T0 + 5 * MIN);
    expect(result.state).toBe(resumed);
    expect(result.session).toBeUndefined();
  });

  it('does not settle early, just re-arms', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const result = apply(running, { type: 'PHASE_END', endTime: running.endTime }, T0 + MIN);
    expect(result.state).toBe(running);
    expect(result.session).toBeUndefined();
    expect(result.effects.some((e) => e.type === 'alarms')).toBe(true);
  });

  it('records the day of the end time, not the start time', () => {
    // Start at 23:50, the phase ends the next day.
    const late = new Date(2026, 11, 6, 23, 50, 0).getTime();
    const running = apply(idle(), { type: 'START' }, late).state;
    const endTime = running.endTime as number;
    const { session } = apply(running, { type: 'PHASE_END', endTime }, endTime);
    expect(session?.day).toBe(localDayKey(endTime));
    expect(session?.day).toBe('2026-12-07');
  });

  it('enters a long break after the configured number of work sessions', () => {
    let state = idle();
    let now = T0;
    const completed: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      state = apply(state, { type: 'START' }, now).state;
      now = state.endTime as number;
      const r = apply(state, { type: 'PHASE_END', endTime: state.endTime }, now);
      state = r.state;
      completed.push(state.phase);
      // skip the break
      const skipped = apply(state, { type: 'SKIP' }, now);
      state = skipped.state;
    }
    expect(completed).toEqual(['short', 'short', 'short', 'long']);
    // The last long break was skipped, which closes the cycle.
    expect(state.doneInCycle).toBe(0);
    expect(state.phase).toBe('work');
  });

  it('auto-starts the next phase only when the setting is on', () => {
    settings = { ...settings, autoStartNext: true };
    const running = apply(idle(), { type: 'START' }, T0).state;
    const endTime = running.endTime as number;
    const { state } = apply(running, { type: 'PHASE_END', endTime }, endTime);
    expect(state.status).toBe('running');
    expect(state.phase).toBe('short');
    expect(state.endTime).toBe(endTime + 5 * MIN);

    settings = { ...settings, autoStartNext: false };
    const next = apply(idle(), { type: 'START' }, T0).state;
    const stopped = apply(next, { type: 'PHASE_END', endTime: next.endTime }, next.endTime as number);
    expect(stopped.state.status).toBe('idle');
  });

  it('a break completion produces no session record', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const workEnd = running.endTime as number;
    const afterWork = apply(running, { type: 'PHASE_END', endTime: workEnd }, workEnd).state;
    const breakRun = apply(afterWork, { type: 'START' }, workEnd).state;
    const breakEnd = breakRun.endTime as number;
    const afterBreak = apply(breakRun, { type: 'PHASE_END', endTime: breakEnd }, breakEnd);
    expect(afterBreak.session).toBeUndefined();
    expect(afterBreak.state.phase).toBe('work');
    expect(afterBreak.state.doneInCycle).toBe(1);
  });
});

describe('badge boundaries', () => {
  it('targets the moment the displayed minute drops', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const boundary = nextBadgeBoundary(running, T0) as number;
    // Right at the start, "25m" holds until remaining slips below 25:00,
    // which is 1 ms after the phase began.
    expect(boundary).toBe(T0 + 1);
    expect(Math.floor(remainingMs(running, boundary - 1) / MIN)).toBe(25);
    expect(Math.floor(remainingMs(running, boundary) / MIN)).toBe(24);
  });

  it('boundary lands where the badge text actually changes', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const boundary = nextBadgeBoundary(running, T0 + 30_000) as number;
    const before = Math.floor(remainingMs(running, boundary - 1) / MIN);
    const after = Math.floor(remainingMs(running, boundary) / MIN);
    expect(after).toBe(before - 1);
  });

  it('has a per-second boundary in the final minute', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const late = T0 + 24 * MIN + 30_000; // 30s left
    const boundary = nextBadgeBoundary(running, late) as number;
    expect(boundary).toBeGreaterThan(late);
    expect(boundary - late).toBeLessThanOrEqual(1000);
  });

  it('has no boundary once under a second remains', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const almost = (running.endTime as number) - 500;
    expect(nextBadgeBoundary(running, almost)).toBeNull();
  });
});

describe('reset / skip', () => {
  it('reset returns to idle without recording a session', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const { state, session } = apply(running, { type: 'RESET' }, T0 + MIN);
    expect(state.status).toBe('idle');
    expect(state.durationMs).toBe(25 * MIN);
    expect(session).toBeUndefined();
  });

  it('skipping work does not count as completed', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const { state, session } = apply(running, { type: 'SKIP' }, T0 + MIN);
    expect(state.phase).toBe('short');
    expect(state.doneInCycle).toBe(0);
    expect(session).toBeUndefined();
  });

  it('skip keeps running if it was running, idle if it was idle', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    expect(apply(running, { type: 'SKIP' }, T0).state.status).toBe('running');
    expect(apply(idle(), { type: 'SKIP' }, T0).state.status).toBe('idle');
  });
});

describe('reconcile', () => {
  it('settles an expired phase after the worker wakes up', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const wake = (running.endTime as number) + 30 * MIN; // slept 30 min past the end
    const { state, session } = apply(running, { type: 'RECONCILE' }, wake);
    expect(session?.endedAt).toBe(running.endTime);
    expect(state.phase).toBe('short');
    expect(state.status).toBe('idle');
  });

  it('is a no-op when the phase is still running', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const { state, session } = apply(running, { type: 'RECONCILE' }, T0 + MIN);
    expect(state).toBe(running);
    expect(session).toBeUndefined();
  });
});

describe('settings changes', () => {
  it('updates the displayed duration while idle', () => {
    const before = idle();
    settings = { ...settings, workMinutes: 40 };
    const { state } = apply(before, { type: 'SETTINGS_CHANGED', settings }, T0);
    expect(state.durationMs).toBe(40 * MIN);
  });

  it('does not disturb a running phase', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    settings = { ...settings, workMinutes: 40 };
    const { state } = apply(running, { type: 'SETTINGS_CHANGED', settings }, T0 + MIN);
    expect(state).toBe(running);
    expect(state.durationMs).toBe(25 * MIN);
    expect(state.endTime).toBe(T0 + 25 * MIN);
  });
});

describe('formatting', () => {
  it('formats mm:ss with ceiling seconds', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    expect(formatRemaining(running, T0)).toBe('25:00');
    expect(formatRemaining(running, T0 + 1000)).toBe('24:59');
    expect(formatRemaining(running, T0 + 24 * MIN + 59_000)).toBe('00:01');
  });

  it('a backwards clock jump is normalised to at most one phase length', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    // The clock moved back a day: endTime is suddenly 24h + 25m in the future.
    const jumped = normalizeRunning(running, T0 - 24 * 60 * MIN);
    expect(jumped.endTime).toBe(T0 - 24 * 60 * MIN + 25 * MIN);
    expect(remainingMs(jumped, T0 - 24 * 60 * MIN)).toBe(25 * MIN);
    // A normal state passes through untouched.
    expect(normalizeRunning(running, T0 + MIN)).toBe(running);
  });

  it('reconcile persists the normalised end time', () => {
    const running = apply(idle(), { type: 'START' }, T0).state;
    const jumpedAt = T0 - 24 * 60 * MIN;
    const { state, effects } = apply(running, { type: 'RECONCILE' }, jumpedAt);
    expect(state.endTime).toBe(jumpedAt + 25 * MIN);
    expect(effects.some((e) => e.type === 'persist')).toBe(true);
  });
});
