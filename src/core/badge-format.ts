/** Toolbar badge text. Reads the live clock, never a cached snapshot. */

import { remainingMs, type TimerState } from './timer.js';
import { MINUTE_MS, SECOND_MS } from './units.js';

export const BADGE_PAUSED = '||';

/**
 * Badge text for the current moment.
 *
 * Chrome's badge has a hard width and does NOT shrink text to fit: too many characters are
 * simply clipped, and how many fit depends on the user's display scaling. Three characters
 * ("30m") already clip on some machines, so the budget here is two characters.
 *
 * That means no unit suffix. The unit lives in the hover tooltip (see runner.renderBadge),
 * and the popup shows the full `mm:ss`. A bare number in a timer badge reads as minutes;
 * during the final minute it counts seconds.
 *
 * - running, over a minute: minutes as digits, e.g. "24"
 * - running, under a minute: seconds as digits, e.g. "45"
 * - very long phases: hours, e.g. "1h" through "24h"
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
  if (ms >= MINUTE_MS) return compactMinutes(Math.floor(ms / MINUTE_MS));
  // Under a minute: seconds. Floored so the number strictly decreases; clamped to 1 so
  // the badge never shows "0" while the phase is still running.
  return String(Math.max(1, Math.floor(ms / SECOND_MS)));
}

/** Label for a whole phase length, used before a phase starts. */
export function durationLabel(ms: number): string {
  return compactMinutes(Math.floor(ms / MINUTE_MS));
}

/**
 * Minutes as at most two characters. Below 100 that is the number itself; at or above
 * 100 it switches to hours so the badge cannot overflow on a long custom phase.
 */
function compactMinutes(minutes: number): string {
  const clamped = Math.max(1, minutes);
  if (clamped < 100) return String(clamped);
  const hours = Math.floor(clamped / 60);
  return `${Math.max(1, hours)}h`;
}

/** Full, human-readable remaining time for tooltips and aria labels. */
export function describeRemaining(state: TimerState, now: number): string {
  const ms = Math.max(0, remainingMs(state, now));
  const totalSeconds = Math.ceil(ms / SECOND_MS);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  return `${minutes}:${pad(seconds)}`;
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
