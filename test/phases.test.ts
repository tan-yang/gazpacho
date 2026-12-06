import { describe, expect, it } from 'vitest';
import { nextPhaseAfter, nextPhaseAfterSkip } from '../src/core/phases.js';

describe('nextPhaseAfter', () => {
  it('goes to a short break after work until the interval is reached', () => {
    expect(nextPhaseAfter('work', 0, 4)).toEqual({ phase: 'short', doneInCycle: 1 });
    expect(nextPhaseAfter('work', 1, 4)).toEqual({ phase: 'short', doneInCycle: 2 });
    expect(nextPhaseAfter('work', 2, 4)).toEqual({ phase: 'short', doneInCycle: 3 });
  });

  it('goes to a long break on the interval-th work session', () => {
    expect(nextPhaseAfter('work', 3, 4)).toEqual({ phase: 'long', doneInCycle: 4 });
  });

  it('honours a custom interval', () => {
    expect(nextPhaseAfter('work', 0, 1)).toEqual({ phase: 'long', doneInCycle: 1 });
    expect(nextPhaseAfter('work', 1, 2)).toEqual({ phase: 'long', doneInCycle: 2 });
  });

  it('always returns to work after a short break without touching the count', () => {
    expect(nextPhaseAfter('short', 2, 4)).toEqual({ phase: 'work', doneInCycle: 2 });
  });

  it('resets the count after a long break', () => {
    expect(nextPhaseAfter('long', 4, 4)).toEqual({ phase: 'work', doneInCycle: 0 });
  });
});

describe('nextPhaseAfterSkip', () => {
  it('skipping work does not increment the completed count', () => {
    expect(nextPhaseAfterSkip('work', 0, 4)).toEqual({ phase: 'short', doneInCycle: 0 });
  });

  it('skipping work when a long break is due still goes to the long break', () => {
    expect(nextPhaseAfterSkip('work', 4, 4)).toEqual({ phase: 'long', doneInCycle: 4 });
  });

  it('skipping a short break keeps the count', () => {
    expect(nextPhaseAfterSkip('short', 2, 4)).toEqual({ phase: 'work', doneInCycle: 2 });
  });

  it('skipping a long break closes the cycle', () => {
    expect(nextPhaseAfterSkip('long', 4, 4)).toEqual({ phase: 'work', doneInCycle: 0 });
  });
});
