/** English strings: the reference set. Every other language must define the same keys. */

import type { Messages } from '../i18n.js';

export const en: Messages = {
  phaseFocus: 'Focus',
  phaseShortBreak: 'Short break',
  phaseLongBreak: 'Long break',
  paused: 'Paused',
  start: 'Start',
  pause: 'Pause',
  resume: 'Resume',
  resetAction: 'Reset',
  skipAction: 'Skip phase',
  settingsHistory: 'Settings and history',
  tomatoesToday: '{n} tomatoes today',
  todayCount: '{n} today',
  toLongBreak: '{n} to long break',
  longBreakNow: 'Long break',
  cycleProgress: '{done} of {total} focus sessions done in this cycle',

  optionsTitle: 'Gazpacho — Settings & History',
  brandTagline: 'A cold tomato soup. Same tomato, served cold.',
  intervals: 'Intervals',
  soundAlerts: 'Sound & alerts',
  history: 'History',
  about: 'About',
  language: 'Language',

  focusLength: 'Focus length',
  shortBreak: 'Short break',
  longBreak: 'Long break',
  longBreakEvery: 'Long break every',
  minutesUnit: 'min',
  sessionsUnit: 'sessions',
  intervalsHint:
    'Focus, short break and long break can each be 1–1440 minutes. Long-break interval: 1–24 sessions.',

  tickSound: 'Tick sound while focusing',
  tickVolume: 'Tick volume',
  chime: 'Chime',
  preview: 'Preview',
  chimeOnEnd: 'Chime when a phase ends',
  notificationOnEnd: 'Desktop notification when a phase ends',
  autoStartNext: 'Start the next phase automatically',

  statToday: 'today',
  statWeek: 'last 7 days',
  statMonth: 'this month',
  statFocusMonth: 'focus this month',
  last14Days: 'Last 14 days',
  sessionsPerDay: 'Completed focus sessions per day',
  exportCsv: 'Export CSV',
  exportJson: 'Export JSON',
  importBackup: 'Import backup',
  historyNote:
    'History lives only on this device. Export a backup before clearing site data or moving to a new computer. Nothing is ever uploaded.',
  dangerZone: 'Danger zone',
  deleteWarning: 'Deleting history cannot be undone. Export a backup first.',
  deleteAll: 'Delete all history',

  saved: 'Saved',
  exportedCsv: 'Exported {n} sessions as CSV',
  exportedJson: 'Exported {n} sessions as JSON',
  importedNew: 'Imported {n} new session(s){skipped}.',
  importedNone: 'Those {n} sessions are already in your history. Nothing to add.',
  unreadableFile: 'That file did not contain any readable sessions. Nothing was changed.',
  tooLargeFile:
    'That file is {mb} MB, which is far too large to be a Gazpacho backup. Nothing was changed.',
  historyDeleted: 'History deleted.',
  confirmDelete:
    'Delete all Gazpacho history on this device? This cannot be undone. Export a backup first if you might want it later.',

  aboutBody:
    'Gazpacho is free and open source (MIT). No account, no ads, no tracking, and the history feature will never be sold back to you.',
  aboutPermissions:
    'Permissions: alarms (ring on time when Chrome suspends the extension), storage (your settings and history, on your device), notifications (tell you a session ended), offscreen (play sounds in Manifest V3). No access to your tabs or browsing history.',
  trademark:
    'Pomodoro® is a registered trademark of Francesco Cirillo. Gazpacho is not affiliated with, endorsed by, or sponsored by Francesco Cirillo.',
  versionLine: 'Version {v} · MIT licensed · github.com/tan-yang/gazpacho',

  notifyFocusDone: 'Focus session complete',
  notifyBreakOver: 'Break over',
  notifyBreakNext: 'Time for a short break.',
  notifyBreakLong: 'Time for a long break.',
  notifyReadyNext: 'Ready for the next focus session.',
};
