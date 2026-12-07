import { describe, expect, it } from 'vitest';
import { BADGE_COLORS, badgeColor, badgeText, contrastWithWhite } from '../src/core/badge-format.js';
import { DEFAULT_SETTINGS, type Settings } from '../src/core/settings.js';
import { createIdleState, reduce, type TimerState } from '../src/core/timer.js';

const T0 = new Date(2026, 11, 6, 9, 0, 0).getTime();
const MIN = 60_000;
const settings: Settings = { ...DEFAULT_SETTINGS };

const running = () => reduce(createIdleState(settings), { type: 'START' }, T0, settings).state;

describe('badgeText', () => {
  it('shows the configured length before starting', () => {
    expect(badgeText(createIdleState(settings), T0)).toBe('25m');
  });

  it('floors the remaining minutes', () => {
    const s = running();
    expect(badgeText(s, T0)).toBe('25m');
    expect(badgeText(s, T0 + 1)).toBe('24m');
    expect(badgeText(s, T0 + 24 * MIN)).toBe('1m');
  });

  it('switches to seconds in the final minute so nothing is clipped', () => {
    const s = running();
    // 59.9s left -> "59s", four characters max but all digits.
    expect(badgeText(s, T0 + 24 * MIN + 100)).toBe('59s');
    expect(badgeText(s, T0 + 24 * MIN + 30_000)).toBe('30s');
    expect(badgeText(s, T0 + 25 * MIN - 9_000)).toBe('9s');
  });

  it('never shows 0s or 0m while running', () => {
    const s = running();
    for (const offset of [0, 1000, 59_999, 60_000, 24 * MIN + 59_999, 25 * MIN - 1]) {
      const text = badgeText(s, T0 + offset);
      expect(text).not.toBe('0m');
      expect(text).not.toBe('0s');
    }
  });

  it('never exceeds four characters at any point in a phase', () => {
    const s = running();
    for (let offset = 0; offset <= 25 * MIN; offset += 7_000) {
      expect(badgeText(s, T0 + offset).length).toBeLessThanOrEqual(4);
    }
  });

  it('shows || when paused', () => {
    const paused = reduce(running(), { type: 'PAUSE' }, T0 + 3 * MIN, settings).state;
    expect(badgeText(paused, T0 + 5 * MIN)).toBe('||');
  });

  it('handles a 1-minute phase', () => {
    const shortSettings: Settings = { ...settings, workMinutes: 1 };
    const s: TimerState = reduce(createIdleState(shortSettings), { type: 'START' }, T0, shortSettings).state;
    expect(badgeText(s, T0)).toBe('1m');
    expect(badgeText(s, T0 + 1000)).toBe('59s');
  });

  it('uses hours for very long phases so the badge stays short', () => {
    const longSettings: Settings = { ...settings, workMinutes: 1440 };
    const s: TimerState = reduce(createIdleState(longSettings), { type: 'START' }, T0, longSettings).state;
    expect(badgeText(s, T0)).toBe('24h');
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
