/** Message protocol between popup / options / offscreen and the service worker. */

import type { ChimeId } from '../core/settings.js';

export type PopupCommand = 'toggle' | 'start' | 'pause' | 'resume' | 'reset' | 'skip';

export type ToBackground =
  | { target: 'background'; type: 'command'; command: PopupCommand }
  | { target: 'background'; type: 'getState' }
  | { target: 'background'; type: 'settingsChanged' }
  | { target: 'background'; type: 'previewChime'; chimeId?: ChimeId };

export type ToOffscreen =
  | { target: 'offscreen'; type: 'tickStart'; volume: number; secondBoundary: number }
  | { target: 'offscreen'; type: 'tickStop' }
  | { target: 'offscreen'; type: 'chime'; chimeId: ChimeId; volume: number };

export interface CycleInfo {
  doneInCycle: number;
  longBreakInterval: number;
}

export interface StateSnapshot {
  state: import('../core/timer.js').TimerState;
  settings: import('../core/settings.js').Settings;
  now: number;
  todaySessions: number;
  cycle: CycleInfo;
  storageWarning: string | null;
}
