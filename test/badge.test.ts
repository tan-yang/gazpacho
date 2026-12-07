import { describe, expect, it } from 'vitest';
import {
  BADGE_COLORS,
  badgeColor,
  badgeText,
  contrastWithWhite,
  describeRemaining,
  remainingLabel,
} from '../src/core/badge-format.js';
import { DEFAULT_SETTINGS, type Settings } from '../src/core/settings.js';
import { createIdleState, reduce, type TimerState } from '../src/core/timer.js';

const T0 = new Date(2026, 11, 6, 9, 0, 0).getTime();
const MIN = 60_000;
const settings: Settings = { ...DEFAULT_SETTINGS };

const running = (s: Settings = settings) =>
  reduce(createIdleState(s), { type: 'START' }, T0, s).state;

describe('badgeText', () => {
  it('shows the configured length before starting, as a bare number', () => {
    expect(badgeText(createIdleState(settings), T0)).toBe('25');
  });

  it('shows minutes as a bare number', () => {
    const s = running();
    expect(badgeText(s, T0)).toBe('25');
    expect(badgeText(s, T0 + MIN)).toBe('24');
    expect(badgeText(s, T0 + 24 * MIN)).toBe('1');
  });

  it('counts seconds in the final minute', () => {
    const s = running();
    expect(badgeText(s, T0 + 24 * MIN + 100)).toBe('59');
    expect(badgeText(s, T0 + 24 * MIN + 30_000)).toBe('30');
    expect(badgeText(s, T0 + 25 * MIN - 9_000)).toBe('9');
  });

  it('never exceeds two characters at any point in a phase', () => {
    // Chrome clips rather than shrinking; three characters already overflow on some
    // displays. Two is the only safe budget.
    for (const minutes of [1, 5, 25, 60, 99]) {
      const s = running({ ...settings, workMinutes: minutes });
      for (let offset = 0; offset <= minutes * MIN; offset += 1_000) {
        const text = badgeText(s, T0 + offset);
        expect(text.length, `${minutes}m phase, +${offset}ms -> "${text}"`).toBeLessThanOrEqual(2);
      }
    }
  });

  it('never shows zero while a phase is running', () => {
    const s = running();
    expect(badgeText(s, T0 + 25 * MIN - 1)).not.toBe('0');
    expect(badgeText(s, T0 + 24 * MIN + 59_999)).not.toBe('0');
  });

  it('shows || when paused', () => {
    const paused = reduce(running(), { type: 'PAUSE' }, T0 + 3 * MIN, settings).state;
    expect(badgeText(paused, T0 + 5 * MIN)).toBe('||');
  });

  it('handles a 1-minute phase', () => {
    const oneMin: Settings = { ...settings, workMinutes: 1 };
    const s = running(oneMin);
    expect(badgeText(s, T0)).toBe('1');
    expect(badgeText(s, T0 + 1000)).toBe('59');
  });

  it('switches to hours for very long phases so it stays within two characters', () => {
    const long: Settings = { ...settings, workMinutes: 1440 };
    const s = running(long);
    expect(badgeText(s, T0)).toBe('24h');
    const mid: Settings = { ...settings, workMinutes: 600 };
    expect(badgeText(running(mid), T0)).toBe('10h');
    // 99 minutes still fits as a number.
    const ninetyNine: Settings = { ...settings, workMinutes: 99 };
    expect(badgeText(running(ninetyNine), T0)).toBe('99');
  });
});

describe('remainingLabel', () => {
  it('formats raw spans the same way the badge does', () => {
    expect(remainingLabel(25 * MIN)).toBe('25');
    expect(remainingLabel(59_500)).toBe('59');
    expect(remainingLabel(500)).toBe('1');
    expect(remainingLabel(0)).toBe('1');
  });
});

describe('describeRemaining', () => {
  it('gives the full time for a tooltip', () => {
    const s = running();
    expect(describeRemaining(s, T0)).toBe('25:00');
    expect(describeRemaining(s, T0 + MIN + 30_000)).toBe('23:30');
  });

  it('includes hours for very long phases', () => {
    const s = running({ ...settings, workMinutes: 1440 });
    expect(describeRemaining(s, T0)).toBe('24:00:00');
  });

  it('never goes negative', () => {
    const s = running();
    expect(describeRemaining(s, T0 + 60 * MIN)).toBe('0:00');
  });
});

describe('badge colors', () => {
  it('all backgrounds keep white text above 4.5:1 contrast', () => {
    for (const [name, hex] of Object.entries(BADGE_COLORS)) {
      expect(contrastWithWhite(hex), `${name} ${hex}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('colours by phase and pauses in grey', () => {
    const s = running();
    expect(badgeColor(s)).toBe(BADGE_COLORS.work);
    const paused = reduce(s, { type: 'PAUSE' }, T0 + MIN, settings).state;
    expect(badgeColor(paused)).toBe(BADGE_COLORS.paused);
    expect(badgeColor(createIdleState(settings))).toBe(BADGE_COLORS.idle);
  });
});

describe('TimerState phase colours', () => {
  it('covers every phase', () => {
    const states: TimerState['phase'][] = ['work', 'short', 'long'];
    for (const phase of states) {
      const s: TimerState = { ...createIdleState(settings), phase, status: 'running' };
      expect(BADGE_COLORS[phase]).toBeTruthy();
      expect(badgeColor(s)).toBe(BADGE_COLORS[phase]);
    }
  });
});
