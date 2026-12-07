/** Settings: defaults, validation, clamping. Shared by background, options, popup. */

import { detectLang, isLang, type Lang } from './i18n.js';
import { MINUTE_MS } from './units.js';

export type ChimeId = 'chime' | 'bell' | 'marimba' | 'soft';

export const CHIME_IDS: readonly ChimeId[] = ['chime', 'bell', 'marimba', 'soft'];

export interface Settings {
  workMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  /** Work sessions before a long break. */
  longBreakInterval: number;
  tickEnabled: boolean;
  tickVolume: number;
  chimeId: ChimeId;
  chimeEnabled: boolean;
  notificationsEnabled: boolean;
  autoStartNext: boolean;
  /** UI language. Synced like the rest of the settings. */
  lang: Lang;
}

export const MIN_PHASE_MINUTES = 1;
export const MAX_PHASE_MINUTES = 1440;
export const MAX_LONG_BREAK_INTERVAL = 24;

export const DEFAULT_SETTINGS: Settings = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  tickEnabled: false,
  tickVolume: 0.35,
  chimeId: 'chime',
  chimeEnabled: true,
  notificationsEnabled: true,
  autoStartNext: false,
  // Resolved at first read by sanitizeSettings when unset; English is the safe default
  // for the pure module, which must not touch navigator.
  lang: 'en',
};

/**
 * The language to fall back to when settings carry none: the browser's UI language.
 * Kept out of DEFAULT_SETTINGS so the pure module stays free of browser globals.
 */
export function browserDefaultLang(): Lang {
  try {
    return detectLang(chrome.i18n?.getUILanguage?.());
  } catch {
    return 'en';
  }
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(n)) return fallback;
  const rounded = Math.round(n);
  if (rounded < min) return min;
  if (rounded > max) return max;
  return rounded;
}

function clampFloat(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asChime(value: unknown, fallback: ChimeId): ChimeId {
  return CHIME_IDS.includes(value as ChimeId) ? (value as ChimeId) : fallback;
}

/**
 * Normalize arbitrary input (from storage or an imported file) into a valid Settings object.
 * Never throws: anything unusable falls back to the default for that field.
 */
export function sanitizeSettings(raw: unknown): Settings {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  return {
    workMinutes: clampInt(input.workMinutes, MIN_PHASE_MINUTES, MAX_PHASE_MINUTES, d.workMinutes),
    shortBreakMinutes: clampInt(
      input.shortBreakMinutes,
      MIN_PHASE_MINUTES,
      MAX_PHASE_MINUTES,
      d.shortBreakMinutes,
    ),
    longBreakMinutes: clampInt(
      input.longBreakMinutes,
      MIN_PHASE_MINUTES,
      MAX_PHASE_MINUTES,
      d.longBreakMinutes,
    ),
    longBreakInterval: clampInt(
      input.longBreakInterval,
      1,
      MAX_LONG_BREAK_INTERVAL,
      d.longBreakInterval,
    ),
    tickEnabled: asBool(input.tickEnabled, d.tickEnabled),
    tickVolume: clampFloat(input.tickVolume, 0, 1, d.tickVolume),
    chimeId: asChime(input.chimeId, d.chimeId),
    chimeEnabled: asBool(input.chimeEnabled, d.chimeEnabled),
    notificationsEnabled: asBool(input.notificationsEnabled, d.notificationsEnabled),
    autoStartNext: asBool(input.autoStartNext, d.autoStartNext),
    // An unset language means "first run": follow the browser. An unknown value also
    // falls back to the browser rather than to English, so a bad sync value on a Japanese
    // machine still lands in Japanese.
    lang: isLang(input.lang) ? input.lang : browserDefaultLang(),
  };
}

/** Minutes for a phase, honoring the settings object. */
export function phaseMinutes(settings: Settings, phase: 'work' | 'short' | 'long'): number {
  switch (phase) {
    case 'work':
      return settings.workMinutes;
    case 'short':
      return settings.shortBreakMinutes;
    case 'long':
      return settings.longBreakMinutes;
  }
}

export function phaseDurationMs(settings: Settings, phase: 'work' | 'short' | 'long'): number {
  return phaseMinutes(settings, phase) * MINUTE_MS;
}
