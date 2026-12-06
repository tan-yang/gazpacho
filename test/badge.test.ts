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

  it('shows <1m in the final minute', () => {
    const s = running();
    expect(badgeText(s, T0 + 24 * MIN + 30_000)).toBe('<1m');
    expect(badgeText(s, T0 + 25 * MIN)).toBe('<1m');
  });

  it('shows || when paused', () => {
    const paused = reduce(running(), { type: 'PAUSE' }, T0 + 3 * MIN, settings).state;
    expect(badgeText(paused, T0 + 5 * MIN)).toBe('||');
  });

  it('never shows 0m for a running timer', () => {
    const s = running();
    for (const offset of [0, 1000, 59_999, 60_000, 24 * MIN + 59_999]) {
      const text = badgeText(s, T0 + offset);
      expect(text).not.toBe('0m');
    }
  });

  it('handles a 1-minute phase', () => {
    const shortSettings: Settings = { ...settings, workMinutes: 1 };
    const s: TimerState = reduce(createIdleState(shortSettings), { type: 'START' }, T0, shortSettings).state;
    expect(badgeText(s, T0)).toBe('1m');
    expect(badgeText(s, T0 + 1000)).toBe('<1m');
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
