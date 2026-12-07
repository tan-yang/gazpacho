/**
 * Pure timer state machine.
 *
 * Design rules (see the "avoid these pitfalls" list in the spec):
 *  - Time is a timestamp (`endTime`), never a tick counter.
 *  - Illegal events return the state unchanged. Nothing throws, nothing clears a live timer.
 *  - Completion (count +1 and stop) is emitted as `session` so the caller can persist
 *    state and history in ONE write, keyed by the phase end time.
 *  - Every decision is derived from `(state, event, now)`; the machine never reads a clock.
 */

import { phaseDurationMs, type Settings } from './settings.js';
import { nextPhaseAfter, nextPhaseAfterSkip, type Phase } from './phases.js';
import { MINUTE_MS, PRECISE_WINDOW_MS, SECOND_MS } from './units.js';

export type TimerStatus = 'idle' | 'running' | 'paused';

export interface TimerState {
  v: 1;
  status: TimerStatus;
  phase: Phase;
  /** Snapshot of the phase length when it began; later setting changes do not affect it. */
  durationMs: number;
  /** Wall-clock end, present while running. */
  endTime: number | null;
  /** Remaining milliseconds, present while paused. */
  remainingMs: number | null;
  /** When this phase last started (kept across pauses). */
  startedAt: number | null;
  /** Work sessions completed since the last long break. */
  doneInCycle: number;
}

export interface SessionRecord {
  /** Idempotency key: the phase end time in epoch ms. */
  id: string;
  /** Only completed work sessions are recorded. */
  type: 'work';
  startedAt: number;
  durationMs: number;
  endedAt: number;
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
}

export interface AlarmPlan {
  /** One-shot alarm that settles the phase. */
  phaseAt: number | null;
  /** One-shot alarm for the next moment the badge digits change. */
  badgeAt: number | null;
  /** Precise setTimeout for the last stretch of a phase. Null clears it. */
  preciseAt: number | null;
}

export type Effect =
  | { type: 'persist' }
  | { type: 'alarms'; plan: AlarmPlan }
  | { type: 'badge' }
  | { type: 'tick'; on: boolean }
  | { type: 'chime' }
  | {
      type: 'notify';
      /** Semantic keys, so the runner can localize at the moment of display. */
      titleKey: 'notifyFocusDone' | 'notifyBreakOver';
      bodyKey: 'notifyBreakNext' | 'notifyBreakLong' | 'notifyReadyNext';
    };

export type TimerEvent =
  | { type: 'START' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'TOGGLE' }
  | { type: 'RESET' }
  | { type: 'SKIP' }
  | { type: 'PHASE_END'; endTime?: number | null }
  | { type: 'RECONCILE' }
  | { type: 'SETTINGS_CHANGED'; settings: Settings };

export interface ReduceResult {
  state: TimerState;
  effects: Effect[];
  /** Present only when a work phase was completed; must be written with `state`. */
  session?: SessionRecord;
}

/** Milliseconds left in the current phase, clamped to [0, durationMs]. */
export function remainingMs(state: TimerState, now: number): number {
  let raw: number;
  if (state.status === 'running' && state.endTime !== null) {
    raw = state.endTime - now;
  } else if (state.status === 'paused') {
    raw = state.remainingMs ?? 0;
  } else {
    raw = state.durationMs;
  }
  if (!Number.isFinite(raw)) raw = 0;
  return Math.min(state.durationMs, Math.max(0, raw));
}

/**
 * Keep a running phase inside its own length.
 *
 * The timer follows the system clock. If the clock jumps backwards (timezone tooling, an
 * NTP correction, a manual change), `endTime - now` can exceed the phase length and the
 * phase would appear to run for hours. Clamping the end time to at most one phase ahead
 * keeps that bounded while preserving the timestamp design: no drift, no freeze.
 */
export function normalizeRunning(state: TimerState, now: number): TimerState {
  if (state.status !== 'running' || state.endTime === null) return state;
  if (!Number.isFinite(state.endTime)) return state;
  if (state.endTime - now <= state.durationMs) return state;
  return {
    ...state,
    endTime: now + state.durationMs,
    startedAt: state.startedAt ?? now,
  };
}

export function isComplete(state: TimerState, now: number): boolean {
  return state.status === 'running' && state.endTime !== null && now >= state.endTime;
}

export function localDayKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function initialState(phase: Phase, settings: Settings, doneInCycle = 0): TimerState {
  return {
    v: 1,
    status: 'idle',
    phase,
    durationMs: phaseDurationMs(settings, phase),
    endTime: null,
    remainingMs: null,
    startedAt: null,
    doneInCycle,
  };
}

export function createIdleState(settings: Settings): TimerState {
  return initialState('work', settings, 0);
}

/**
 * Next wall-clock moment at which the badge text changes, or null when it never will.
 *
 * Over a minute the digits drop once per minute. Under a minute the badge shows seconds, so
 * the boundary is one second away — that is what makes the final countdown ticks visible in
 * the toolbar. Chrome clamps an alarm to at least one second, which is exactly the cadence
 * we want here.
 */
export function nextBadgeBoundary(state: TimerState, now: number): number | null {
  if (state.status !== 'running' || state.endTime === null) return null;
  const remaining = remainingMs(state, now);
  if (remaining <= 0) return null;

  if (remaining >= MINUTE_MS) {
    // floor(remaining / 60s) drops when remaining passes below minutes*60s.
    const minutes = Math.floor(remaining / MINUTE_MS);
    const delta = remaining - minutes * MINUTE_MS + 1;
    return now + Math.max(1, delta);
  }

  // Sub-minute: the seconds label changes every second. Below two seconds the label would
  // stay at "1s" (it is floored at 1), so there is nothing left to schedule.
  if (remaining < 2 * SECOND_MS) return null;
  const seconds = Math.floor(remaining / SECOND_MS);
  const delta = remaining - seconds * SECOND_MS + 1;
  return now + Math.max(1, delta);
}

function planFor(state: TimerState, now: number): AlarmPlan {
  if (state.status === 'running' && state.endTime !== null) {
    const remaining = remainingMs(state, now);
    return {
      phaseAt: state.endTime,
      badgeAt: nextBadgeBoundary(state, now),
      preciseAt: remaining <= PRECISE_WINDOW_MS ? state.endTime : null,
    };
  }
  return { phaseAt: null, badgeAt: null, preciseAt: null };
}

function toIdle(settings: Settings, phase: Phase, doneInCycle: number): TimerState {
  return {
    v: 1,
    status: 'idle',
    phase,
    durationMs: phaseDurationMs(settings, phase),
    endTime: null,
    remainingMs: null,
    startedAt: null,
    doneInCycle,
  };
}

function beginPhase(
  settings: Settings,
  phase: Phase,
  doneInCycle: number,
  now: number,
): TimerState {
  const durationMs = phaseDurationMs(settings, phase);
  return {
    v: 1,
    status: 'running',
    phase,
    durationMs,
    endTime: now + durationMs,
    remainingMs: null,
    startedAt: now,
    doneInCycle,
  };
}

/** Phase-transition effects shared by natural completion and skipping. */
function transitionEffects(
  state: TimerState,
  settings: Settings,
  now: number,
  opts: {
    completedPhase: Phase | null;
    nextPhase: Phase;
    doneInCycle: number;
    bodyKey: 'notifyBreakNext' | 'notifyBreakLong' | 'notifyReadyNext';
  },
): { state: TimerState; effects: Effect[] } {
  const autoStart = settings.autoStartNext && opts.completedPhase !== null;
  const next = autoStart
    ? beginPhase(settings, opts.nextPhase, opts.doneInCycle, now)
    : toIdle(settings, opts.nextPhase, opts.doneInCycle);

  const effects: Effect[] = [
    { type: 'persist' },
    { type: 'alarms', plan: planFor(next, now) },
    { type: 'badge' },
  ];

  if (opts.completedPhase !== null) {
    if (settings.chimeEnabled) effects.push({ type: 'chime' });
    if (settings.notificationsEnabled) {
      effects.push({
        type: 'notify',
        titleKey: opts.completedPhase === 'work' ? 'notifyFocusDone' : 'notifyBreakOver',
        bodyKey: opts.bodyKey,
      });
    }
    effects.push({ type: 'tick', on: next.status === 'running' && settings.tickEnabled });
  }

  return { state: next, effects };
}

export function reduce(state: TimerState, event: TimerEvent, now: number, settings: Settings): ReduceResult {
  switch (event.type) {
    case 'START': {
      if (state.status !== 'idle') return { state, effects: [] };
      const next = beginPhase(settings, state.phase, state.doneInCycle, now);
      return {
        state: next,
        effects: [
          { type: 'persist' },
          { type: 'alarms', plan: planFor(next, now) },
          { type: 'badge' },
          { type: 'tick', on: settings.tickEnabled },
        ],
      };
    }

    case 'PAUSE': {
      if (state.status !== 'running' || state.endTime === null) return { state, effects: [] };
      const left = remainingMs(state, now);
      // Pausing at the exact moment the phase ends must settle it, not freeze at zero.
      if (left <= 0) return reduce(state, { type: 'PHASE_END', endTime: state.endTime }, now, settings);
      const next: TimerState = {
        ...state,
        status: 'paused',
        // Never store 0: a paused timer must always be resumable.
        remainingMs: Math.max(1, left),
        endTime: null,
      };
      return {
        state: next,
        effects: [
          { type: 'persist' },
          { type: 'alarms', plan: planFor(next, now) },
          { type: 'badge' },
          { type: 'tick', on: false },
        ],
      };
    }

    case 'RESUME': {
      if (state.status !== 'paused') return { state, effects: [] };
      // A corrupt paused remainder must never settle the phase (that would be the
      // "pause jumps to 0 and counts as complete" bug). Fall back to a full phase.
      const raw = state.remainingMs;
      const clamped = Number.isFinite(raw) ? (raw as number) : state.durationMs;
      const remaining = Math.max(0, Math.min(state.durationMs, clamped));
      if (remaining === 0) {
        // Nothing left to resume, and nothing was completed: hand back a fresh idle phase
        // of the same type rather than silently recording a session.
        const fresh = toIdle(settings, state.phase, state.doneInCycle);
        return {
          state: fresh,
          effects: [
            { type: 'persist' },
            { type: 'alarms', plan: planFor(fresh, now) },
            { type: 'badge' },
            { type: 'tick', on: false },
          ],
        };
      }
      const next: TimerState = {
        ...state,
        status: 'running',
        endTime: now + remaining,
        remainingMs: null,
        startedAt: state.startedAt ?? now,
      };
      return {
        state: next,
        effects: [
          { type: 'persist' },
          { type: 'alarms', plan: planFor(next, now) },
          { type: 'badge' },
          { type: 'tick', on: settings.tickEnabled },
        ],
      };
    }

    case 'TOGGLE': {
      if (state.status === 'running') return reduce(state, { type: 'PAUSE' }, now, settings);
      if (state.status === 'paused') return reduce(state, { type: 'RESUME' }, now, settings);
      return reduce(state, { type: 'START' }, now, settings);
    }

    case 'RESET': {
      // Reset returns to a fresh idle phase using current settings. Never counts a session.
      const next = toIdle(settings, state.phase, state.doneInCycle);
      return {
        state: next,
        effects: [
          { type: 'persist' },
          { type: 'alarms', plan: planFor(next, now) },
          { type: 'badge' },
          { type: 'tick', on: false },
        ],
      };
    }

    case 'SKIP': {
      const pos = nextPhaseAfterSkip(state.phase, state.doneInCycle, settings.longBreakInterval);
      const next =
        state.status === 'running'
          ? beginPhase(settings, pos.phase, pos.doneInCycle, now)
          : toIdle(settings, pos.phase, pos.doneInCycle);
      return {
        state: next,
        effects: [
          { type: 'persist' },
          { type: 'alarms', plan: planFor(next, now) },
          { type: 'badge' },
          { type: 'tick', on: next.status === 'running' && settings.tickEnabled },
        ],
      };
    }

    case 'PHASE_END': {
      if (state.status !== 'running' || state.endTime === null) return { state, effects: [] };
      // A stale alarm (from an earlier phase) must not settle the current one.
      if (event.endTime != null && event.endTime !== state.endTime) return { state, effects: [] };
      // Only settle when the wall clock agrees.
      if (now < state.endTime) {
        const plan = planFor(state, now);
        return { state, effects: [{ type: 'alarms', plan }] };
      }
      // A very large backwards clock jump can leave endTime in the far future; that is
      // handled by normalizeRunning during reconcile, not here.
      const endedAt = state.endTime;
      const completedPhase = state.phase;
      const pos = nextPhaseAfter(completedPhase, state.doneInCycle, settings.longBreakInterval);
      const session: SessionRecord | undefined =
        completedPhase === 'work'
          ? {
              id: String(endedAt),
              type: 'work',
              startedAt: state.startedAt ?? endedAt - state.durationMs,
              durationMs: state.durationMs,
              endedAt,
              day: localDayKey(endedAt),
            }
          : undefined;

      const { state: next, effects } = transitionEffects(state, settings, now, {
        completedPhase,
        nextPhase: pos.phase,
        doneInCycle: pos.doneInCycle,
        bodyKey:
          completedPhase === 'work'
            ? pos.phase === 'long'
              ? 'notifyBreakLong'
              : 'notifyBreakNext'
            : 'notifyReadyNext',
      });

      return { state: next, effects, ...(session ? { session } : {}) };
    }

    case 'RECONCILE': {
      const normalized = normalizeRunning(state, now);
      if (isComplete(normalized, now)) {
        return reduce(normalized, { type: 'PHASE_END', endTime: normalized.endTime }, now, settings);
      }
      const effects: Effect[] = [];
      if (normalized !== state) effects.push({ type: 'persist' });
      // Always re-assert the alarm plan: this also clears stale alarms left behind by a
      // crash, so a paused/idle timer cannot be settled by an orphaned alarm.
      effects.push(
        { type: 'alarms', plan: planFor(normalized, now) },
        { type: 'badge' },
        // Re-assert the tick on a minute boundary: the offscreen document is closed by
        // Chrome after ~30s of silence, and this is the natural place to revive it.
        { type: 'tick', on: normalized.status === 'running' && settings.tickEnabled },
      );
      return { state: normalized, effects };
    }

    case 'SETTINGS_CHANGED': {
      const nextDuration = phaseDurationMs(settings, state.phase);
      // Only the idle display length depends on settings; a running phase keeps its snapshot.
      const next: TimerState =
        state.status === 'idle' && nextDuration !== state.durationMs
          ? { ...state, durationMs: nextDuration }
          : state;
      const effects: Effect[] = [];
      if (next !== state) effects.push({ type: 'persist' });
      effects.push({ type: 'badge' });
      return { state: next, effects };
    }
  }

  return { state, effects: [] };
}

/** Human-readable countdown, e.g. "24:53". */
export function formatRemaining(state: TimerState, now: number): string {
  const ms = remainingMs(state, now);
  const total = Math.ceil(ms / SECOND_MS);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
