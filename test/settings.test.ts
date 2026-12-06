import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  MAX_LONG_BREAK_INTERVAL,
  MAX_PHASE_MINUTES,
  MIN_PHASE_MINUTES,
  phaseDurationMs,
  sanitizeSettings,
} from '../src/core/settings.js';

describe('sanitizeSettings', () => {
  it('returns defaults for empty input', () => {
    expect(sanitizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings({})).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings('nonsense')).toEqual(DEFAULT_SETTINGS);
  });

  it('clamps phase minutes to 1..1440', () => {
    expect(sanitizeSettings({ workMinutes: 0 }).workMinutes).toBe(MIN_PHASE_MINUTES);
    expect(sanitizeSettings({ workMinutes: -5 }).workMinutes).toBe(MIN_PHASE_MINUTES);
    expect(sanitizeSettings({ workMinutes: 1441 }).workMinutes).toBe(MAX_PHASE_MINUTES);
    expect(sanitizeSettings({ workMinutes: 1e9 }).workMinutes).toBe(MAX_PHASE_MINUTES);
  });

  it('rounds fractional minutes', () => {
    expect(sanitizeSettings({ workMinutes: 25.4 }).workMinutes).toBe(25);
    expect(sanitizeSettings({ workMinutes: 25.6 }).workMinutes).toBe(26);
  });

  it('rejects NaN, Infinity and non-numeric strings', () => {
    const s = sanitizeSettings({
      workMinutes: Number.NaN,
      shortBreakMinutes: Number.POSITIVE_INFINITY,
      longBreakMinutes: 'abc',
    });
    expect(s.workMinutes).toBe(DEFAULT_SETTINGS.workMinutes);
    expect(s.shortBreakMinutes).toBe(DEFAULT_SETTINGS.shortBreakMinutes);
    expect(s.longBreakMinutes).toBe(DEFAULT_SETTINGS.longBreakMinutes);
  });

  it('accepts numeric strings from storage', () => {
    expect(sanitizeSettings({ workMinutes: '30' }).workMinutes).toBe(30);
  });

  it('caps the long-break interval at 24', () => {
    expect(sanitizeSettings({ longBreakInterval: 25 }).longBreakInterval).toBe(
      MAX_LONG_BREAK_INTERVAL,
    );
    expect(sanitizeSettings({ longBreakInterval: 0 }).longBreakInterval).toBe(1);
    expect(sanitizeSettings({ longBreakInterval: 24.5 }).longBreakInterval).toBe(24);
  });

  it('falls back for unknown chime ids and clamps volume', () => {
    expect(sanitizeSettings({ chimeId: 'airhorn' }).chimeId).toBe(DEFAULT_SETTINGS.chimeId);
    expect(sanitizeSettings({ chimeId: 'bell' }).chimeId).toBe('bell');
    expect(sanitizeSettings({ tickVolume: 5 }).tickVolume).toBe(1);
    expect(sanitizeSettings({ tickVolume: -1 }).tickVolume).toBe(0);
  });

  it('ignores non-boolean flags', () => {
    const s = sanitizeSettings({ tickEnabled: 'yes', autoStartNext: 1 });
    expect(s.tickEnabled).toBe(DEFAULT_SETTINGS.tickEnabled);
    expect(s.autoStartNext).toBe(DEFAULT_SETTINGS.autoStartNext);
  });

  it('autoStartNext is off by default', () => {
    expect(DEFAULT_SETTINGS.autoStartNext).toBe(false);
    expect(DEFAULT_SETTINGS.notificationsEnabled).toBe(true);
  });

  it('computes phase durations in ms', () => {
    expect(phaseDurationMs(DEFAULT_SETTINGS, 'work')).toBe(25 * 60_000);
    expect(phaseDurationMs(DEFAULT_SETTINGS, 'short')).toBe(5 * 60_000);
    expect(phaseDurationMs(DEFAULT_SETTINGS, 'long')).toBe(15 * 60_000);
  });
});
