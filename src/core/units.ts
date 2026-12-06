/**
 * Build-time time scaling. Production: 1. The dev build sets 1/60 so that one
 * "minute" of the UI is one real second, making a full 25/5/15 cycle testable by hand
 * in seconds. Every duration in the app is derived from these constants, so a
 * dev build behaves exactly like production, just fast-forwarded.
 */

declare const __GZ_DEV_SCALE__: number | undefined;

export const UNIT_SCALE = typeof __GZ_DEV_SCALE__ === 'number' ? __GZ_DEV_SCALE__ : 1;

/** One displayed minute. */
export const MINUTE_MS = 60_000 * UNIT_SCALE;

/** Real milliseconds per "tick" of the countdown display. */
export const SECOND_MS = 1000 * UNIT_SCALE;

/** Precise-finish window: the last 90 displayed seconds. */
export const PRECISE_WINDOW_MS = 90 * SECOND_MS;
