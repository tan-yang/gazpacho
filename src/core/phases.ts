/** Pomodoro cycle rules: which phase follows which, and when a long break is due. */

export type Phase = 'work' | 'short' | 'long';

export interface CyclePosition {
  phase: Phase;
  /** Work sessions completed since the last long break. */
  doneInCycle: number;
}

/**
 * Next phase after `completed` finishes.
 * A long break is due when the work count reaches the interval.
 */
export function nextPhaseAfter(
  completed: Phase,
  doneInCycle: number,
  longBreakInterval: number,
): CyclePosition {
  if (completed === 'work') {
    const done = doneInCycle + 1;
    const phase: Phase = done >= longBreakInterval ? 'long' : 'short';
    return { phase, doneInCycle: done };
  }
  // Any break (short or long) is followed by work. A long break closes the cycle.
  return { phase: 'work', doneInCycle: completed === 'long' ? 0 : doneInCycle };
}

/** Phase that would come next if the current phase were skipped. */
export function nextPhaseAfterSkip(
  current: Phase,
  doneInCycle: number,
  longBreakInterval: number,
): CyclePosition {
  if (current === 'work') {
    // Skipping work does not count as a completed pomodoro.
    const phase: Phase = doneInCycle >= longBreakInterval ? 'long' : 'short';
    return { phase, doneInCycle };
  }
  return { phase: 'work', doneInCycle: current === 'long' ? 0 : doneInCycle };
}
