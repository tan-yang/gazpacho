/** Deutsch */

import type { Messages } from '../i18n.js';

export const de: Messages = {
  phaseFocus: 'Fokus',
  phaseShortBreak: 'Kurze Pause',
  phaseLongBreak: 'Lange Pause',
  paused: 'Pausiert',
  start: 'Starten',
  pause: 'Pausieren',
  resume: 'Fortsetzen',
  resetAction: 'Zurücksetzen',
  skipAction: 'Phase überspringen',
  settingsHistory: 'Einstellungen und Verlauf',
  tomatoesToday: 'Heute {n} Tomaten',
  todayCount: 'Heute {n}',
  toLongBreak: 'Noch {n} bis zur langen Pause',
  longBreakNow: 'Lange Pause',
  cycleProgress: '{done} von {total} Sitzungen in diesem Zyklus geschafft',

  optionsTitle: 'Gazpacho — Einstellungen und Verlauf',
  brandTagline: 'Eine kalte Tomatensuppe. Dieselbe Tomate, kalt serviert.',
  intervals: 'Intervalle',
  soundAlerts: 'Ton und Hinweise',
  history: 'Verlauf',
  about: 'Über',
  language: 'Sprache',

  focusLength: 'Fokusdauer',
  shortBreak: 'Kurze Pause',
  longBreak: 'Lange Pause',
  longBreakEvery: 'Lange Pause alle',
  minutesUnit: 'Min.',
  sessionsUnit: 'Sitzungen',
  intervalsHint:
    'Fokus, kurze und lange Pause lassen sich jeweils auf 1–1440 Minuten einstellen. Die lange Pause kommt alle 1–24 Sitzungen.',

  tickSound: 'Tickgeräusch während des Fokus',
  tickVolume: 'Lautstärke des Ticks',
  chime: 'Klang',
  preview: 'Anhören',
  chimeOnEnd: 'Klang am Ende einer Phase',
  notificationOnEnd: 'Desktop-Hinweis am Ende einer Phase',
  autoStartNext: 'Nächste Phase automatisch starten',

  statToday: 'heute',
  statWeek: 'letzte 7 Tage',
  statMonth: 'dieser Monat',
  statFocusMonth: 'Fokus diesen Monat',
  last14Days: 'Letzte 14 Tage',
  sessionsPerDay: 'Abgeschlossene Fokussitzungen pro Tag',
  exportCsv: 'CSV exportieren',
  exportJson: 'JSON exportieren',
  importBackup: 'Sicherung importieren',
  historyNote:
    'Der Verlauf liegt nur auf diesem Gerät. Exportiere eine Sicherung, bevor du Websitedaten löschst oder den Rechner wechselst. Es wird nie etwas hochgeladen.',
  dangerZone: 'Gefahrenbereich',
  deleteWarning: 'Das Löschen des Verlaufs lässt sich nicht rückgängig machen. Exportiere zuerst eine Sicherung.',
  deleteAll: 'Gesamten Verlauf löschen',

  saved: 'Gespeichert',
  exportedCsv: '{n} Sitzungen als CSV exportiert',
  exportedJson: '{n} Sitzungen als JSON exportiert',
  importedNew: '{n} neue Sitzungen importiert{skipped}.',
  importedNone: 'Diese {n} Sitzungen sind bereits im Verlauf. Nichts hinzuzufügen.',
  unreadableFile: 'Diese Datei enthielt keine lesbaren Sitzungen. Es wurde nichts geändert.',
  tooLargeFile:
    'Diese Datei ist {mb} MB groß – viel zu groß für eine Gazpacho-Sicherung. Es wurde nichts geändert.',
  historyDeleted: 'Verlauf gelöscht.',
  confirmDelete:
    'Gesamten Gazpacho-Verlauf auf diesem Gerät löschen? Das lässt sich nicht rückgängig machen. Exportiere vorher eine Sicherung, falls du sie noch brauchst.',

  aboutBody:
    'Gazpacho ist kostenlos und quelloffen (MIT). Kein Konto, keine Werbung, kein Tracking – und der Verlauf wird nie verkauft.',
  aboutPermissions:
    'Berechtigungen: alarms (pünktlich klingeln, auch wenn Chrome die Erweiterung anhält), storage (Einstellungen und Verlauf auf deinem Gerät), notifications (Hinweis am Ende einer Sitzung), offscreen (Ton unter Manifest V3 abspielen). Kein Zugriff auf Tabs oder Browserverlauf.',
  trademark:
    'Pomodoro® ist eine eingetragene Marke von Francesco Cirillo. Gazpacho steht in keiner Verbindung zu Francesco Cirillo und wird von ihm weder unterstützt noch gesponsert.',
  versionLine: 'Version {v} · MIT-Lizenz · github.com/tan-yang/gazpacho',

  notifyFocusDone: 'Fokussitzung abgeschlossen',
  notifyBreakOver: 'Pause vorbei',
  notifyBreakNext: 'Zeit für eine kurze Pause.',
  notifyBreakLong: 'Zeit für eine lange Pause.',
  notifyReadyNext: 'Bereit für die nächste Fokussitzung.',
};
