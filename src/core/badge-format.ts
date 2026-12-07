/** Toolbar badge text. Reads the live clock, never a cached snapshot. */

import { remainingMs, type TimerState } from './timer.js';
import { MINUTE_MS, SECOND_MS } from './units.js';

export const BADGE_PAUSED = '||';

/**
 * Badge text for the current moment.
 *
 * Chrome renders roughly four characters before clipping, so nothing here may exceed that.
 * - running, over a minute: floor(minutes), e.g. "24m"
 * - running, under a minute: floor(seconds), e.g. "45s"  (never "0s")
 * - running or idle, very long phases: hours, e.g. "24h" (1440 minutes is the maximum)
 * - paused: "||"
 * - idle: the configured phase length, so the badge is never blank
 */
export function badgeText(state: TimerState, now: number): string {
  if (state.status === 'paused') return BADGE_PAUSED;
  if (state.status === 'idle') return durationLabel(state.durationMs);
  return remainingLabel(remainingMs(state, now));
}

/** Label for an arbitrary remaining span of a running phase. */
export function remainingLabel(ms: number): string {
  if (ms >= MINUTE_MS) {
    return minuteLabel(Math.floor(ms / MINUTE_MS));
  }
  // Under a minute, seconds are what the user actually wants to see. Floor keeps the
  // number strictly decreasing (60s would otherwise show for two consecutive ticks).
  return `${Math.max(1, Math.floor(ms / SECOND_MS))}s`;
}

/** Label for a whole phase length, used before a phase starts. */
export function durationLabel(ms: number): string {
  return minuteLabel(Math.floor(ms / MINUTE_MS));
}

function minuteLabel(minutes: number): string {
  if (minutes < 1) return '1m';
  // "999m" is the widest that still fits; beyond that, switch to hours.
  if (minutes >= 1000) return `${Math.floor(minutes / 60)}h`;
  return `${minutes}m`;
}

/** Badge background colors chosen for white text contrast (>= 4.5:1). */
export const BADGE_COLORS = {
  work: '#b91c1c',
  short: '#15803d',
  long: '#0f766e',
  paused: '#4b5563',
  idle: '#374151',
} as const;

export function badgeColor(state: TimerState): string {
  if (state.status === 'paused') return BADGE_COLORS.paused;
  if (state.status === 'idle') return BADGE_COLORS.idle;
  return BADGE_COLORS[state.phase];
}

/** Relative luminance per WCAG 2.x. */
export function relativeLuminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m || !m[1]) return 0;
  const value = m[1];
  const channels = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [
    number,
    number,
    number,
  ];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast ratio between a hex color and white text. */
export function contrastWithWhite(hex: string): number {
  const l = relativeLuminance(hex);
  return 1.05 / (l + 0.05);
}
