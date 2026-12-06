/** WebAudio sound recipes as plain data. The offscreen document turns these into audio. */

import type { ChimeId } from './settings.js';

export type Waveform = 'sine' | 'triangle' | 'square' | 'sawtooth';

export interface Tone {
  /** Frequency in Hz. */
  freq: number;
  /** Seconds from the start of the chime. */
  at: number;
  /** Sounding length in seconds. */
  duration: number;
  gain: number;
  wave: Waveform;
}

export const CHIME_RECIPES: Record<ChimeId, Tone[]> = {
  chime: [
    { freq: 880, at: 0, duration: 0.55, gain: 0.5, wave: 'sine' },
    { freq: 1318.5, at: 0.16, duration: 0.7, gain: 0.4, wave: 'sine' },
  ],
  bell: [
    { freq: 523.25, at: 0, duration: 1.2, gain: 0.5, wave: 'triangle' },
    { freq: 1046.5, at: 0, duration: 1.0, gain: 0.18, wave: 'sine' },
    { freq: 1570, at: 0, duration: 0.7, gain: 0.08, wave: 'sine' },
  ],
  marimba: [
    { freq: 659.25, at: 0, duration: 0.28, gain: 0.45, wave: 'sine' },
    { freq: 880, at: 0.18, duration: 0.28, gain: 0.4, wave: 'sine' },
    { freq: 1174.7, at: 0.36, duration: 0.42, gain: 0.35, wave: 'sine' },
  ],
  soft: [
    { freq: 440, at: 0, duration: 0.9, gain: 0.32, wave: 'sine' },
    { freq: 587.33, at: 0.3, duration: 0.9, gain: 0.24, wave: 'sine' },
  ],
};

export const CHIME_LABELS: Record<ChimeId, string> = {
  chime: 'Chime',
  bell: 'Bell',
  marimba: 'Marimba',
  soft: 'Soft',
};

/** Short tick used once per second while a phase runs. */
export const TICK_TONE: Tone = {
  freq: 1200,
  at: 0,
  duration: 0.035,
  gain: 0.12,
  wave: 'square',
};

/** Total wall-clock length of a chime, for scheduling/cleanup. */
export function chimeLength(chimeId: ChimeId): number {
  const tones = CHIME_RECIPES[chimeId] ?? [];
  return tones.reduce((max, t) => Math.max(max, t.at + t.duration), 0);
}
