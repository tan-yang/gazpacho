/** Français */

import type { Messages } from '../i18n.js';

export const fr: Messages = {
  phaseFocus: 'Concentration',
  phaseShortBreak: 'Pause courte',
  phaseLongBreak: 'Pause longue',
  paused: 'En pause',
  start: 'Démarrer',
  pause: 'Mettre en pause',
  resume: 'Reprendre',
  resetAction: 'Réinitialiser',
  skipAction: 'Passer la phase',
  settingsHistory: 'Réglages et historique',
  tomatoesToday: '{n} tomates aujourd’hui',
  todayCount: '{n} aujourd’hui',
  toLongBreak: 'Encore {n} avant la pause longue',
  longBreakNow: 'Pause longue',
  cycleProgress: '{done} sur {total} sessions terminées dans ce cycle',

  optionsTitle: 'Gazpacho — Réglages et historique',
  brandTagline: 'Une soupe de tomate froide. La même tomate, servie fraîche.',
  intervals: 'Intervalles',
  soundAlerts: 'Sons et alertes',
  history: 'Historique',
  about: 'À propos',
  language: 'Langue',

  focusLength: 'Durée de concentration',
  shortBreak: 'Pause courte',
  longBreak: 'Pause longue',
  longBreakEvery: 'Pause longue toutes les',
  minutesUnit: 'min',
  sessionsUnit: 'sessions',
  intervalsHint:
    'La concentration, la pause courte et la pause longue peuvent durer de 1 à 1440 minutes. La pause longue revient toutes les 1 à 24 sessions.',

  tickSound: 'Tic-tac pendant la concentration',
  tickVolume: 'Volume du tic-tac',
  chime: 'Carillon',
  preview: 'Écouter',
  chimeOnEnd: 'Carillon à la fin d’une phase',
  notificationOnEnd: 'Notification de bureau à la fin d’une phase',
  autoStartNext: 'Démarrer la phase suivante automatiquement',

  statToday: 'aujourd’hui',
  statWeek: '7 derniers jours',
  statMonth: 'ce mois-ci',
  statFocusMonth: 'concentration ce mois-ci',
  last14Days: '14 derniers jours',
  sessionsPerDay: 'Sessions de concentration terminées par jour',
  exportCsv: 'Exporter en CSV',
  exportJson: 'Exporter en JSON',
  importBackup: 'Importer une sauvegarde',
  historyNote:
    'L’historique n’existe que sur cet appareil. Exportez une sauvegarde avant d’effacer les données du site ou de changer d’ordinateur. Rien n’est jamais envoyé.',
  dangerZone: 'Zone sensible',
  deleteWarning: 'Supprimer l’historique est irréversible. Exportez d’abord une sauvegarde.',
  deleteAll: 'Supprimer tout l’historique',

  saved: 'Enregistré',
  exportedCsv: '{n} sessions exportées en CSV',
  exportedJson: '{n} sessions exportées en JSON',
  importedNew: '{n} nouvelles sessions importées{skipped}.',
  importedNone: 'Ces {n} sessions sont déjà dans votre historique. Rien à ajouter.',
  unreadableFile: 'Ce fichier ne contenait aucune session lisible. Rien n’a été modifié.',
  tooLargeFile:
    'Ce fichier fait {mb} Mo, bien trop pour une sauvegarde Gazpacho. Rien n’a été modifié.',
  historyDeleted: 'Historique supprimé.',
  confirmDelete:
    'Supprimer tout l’historique Gazpacho de cet appareil ? C’est irréversible. Exportez une sauvegarde d’abord si vous pensez en avoir besoin.',

  aboutBody:
    'Gazpacho est gratuit et open source (MIT). Pas de compte, pas de publicité, pas de traçage, et l’historique ne sera jamais vendu.',
  aboutPermissions:
    'Autorisations : alarms (sonner à l’heure même si Chrome suspend l’extension), storage (vos réglages et votre historique, sur votre appareil), notifications (vous prévenir de la fin d’une session), offscreen (jouer du son avec Manifest V3). Aucun accès à vos onglets ni à votre historique de navigation.',
  trademark:
    'Pomodoro® est une marque déposée de Francesco Cirillo. Gazpacho n’est ni affilié, ni approuvé, ni sponsorisé par Francesco Cirillo.',
  versionLine: 'Version {v} · Licence MIT · github.com/tan-yang/gazpacho',

  notifyFocusDone: 'Session de concentration terminée',
  notifyBreakOver: 'Pause terminée',
  notifyBreakNext: 'C’est l’heure d’une pause courte.',
  notifyBreakLong: 'C’est l’heure d’une pause longue.',
  notifyReadyNext: 'Prêt pour la prochaine session de concentration.',
};
