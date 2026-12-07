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

  authorZoneTitle: 'Mot de l’auteur, liens et une recette',
  devNoteTitle: 'Un mot de l’auteur',
  devNoteIntro:
    'Je développe Gazpacho sur mon temps libre, donc ça avance lentement et il en fait peu. Ce peu est voulu.',
  devNotePrivacy:
    'Pas de compte, pas de publicité, pas de traçage. Je ne sais ni combien de fois vous l’utilisez ni quels jours vous vous êtes concentré. L’historique reste dans votre navigateur, et vous pouvez l’exporter pour l’emporter.',
  devNoteFeatures:
    'Certaines choses, je ne compte pas les faire : séries de jours, badges, classements. Ils poussent souvent à regarder les chiffres plutôt qu’à finir le travail.',
  devNotePermissions:
    'Les autorisations demandées sont expliquées plus haut. L’extension ne lit ni vos onglets ni votre historique de navigation.',
  devNoteSupport:
    'Si ça vous a aidé à décrocher un peu moins souvent, vous pouvez m’offrir un café',
  recommendTitle: 'Aussi sur mon étagère',
  tradingClockDesc:
    'Une horloge pour le marché : elle indique si chaque bourse est ouverte en ce moment.',
  perritoDesc:
    'Un gardien du temps d’écran avec un chiot. Un petit chien vous tient compagnie pendant que vous naviguez et vous rappelle doucement de faire une pause.',

  recipeTitle: 'La recette du gazpacho',
  recipeIntro:
    'Le gazpacho est une soupe froide d’Andalousie, en Espagne, qu’on apprécie surtout en été. La préparation est simple. L’essentiel, ce sont des tomates bien mûres.',
  recipeIngredients: 'Ingrédients',
  recipeServes: 'Pour 4 personnes',
  ingredientTomatoes: 'Tomates bien mûres',
  ingredientCucumber: 'Concombre',
  ingredientPepper: 'Poivron rouge',
  ingredientGarlic: 'Ail',
  ingredientBread: 'Pain de la veille, sans croûte',
  ingredientOil: 'Huile d’olive vierge extra',
  ingredientVinegar: 'Vinaigre de Xérès',
  ingredientSalt: 'Sel',
  amountToTaste: 'selon le goût',
  amountVinegar: '2 c. à soupe',
  ingredientWater: 'Eau glacée, pour ajuster la consistance',
  recipeToppings:
    'Pour servir, si vous voulez : tomate, concombre et poivron en dés, croûtons, œuf dur haché, un filet d’huile d’olive.',
  recipeSteps: 'Préparation',
  stepTomatoes:
    'Faites une croix sur les tomates, blanchissez-les 30 secondes dans l’eau bouillante puis rafraîchissez-les. Pelez-les, épépinez-les et coupez-les.',
  stepVegetables:
    'Pelez le concombre et coupez-le. Épépinez le poivron et coupez-le. Pelez l’ail.',
  stepBread:
    'Coupez le pain en morceaux, faites-le tremper dans l’eau jusqu’à ce qu’il ramollisse, puis pressez-le.',
  stepBlend:
    'Mettez la tomate, le concombre, le poivron, l’ail et le pain dans le mixeur avec le sel et le vinaigre. Mixez d’abord à petite vitesse.',
  stepOil:
    'Ajoutez l’huile d’olive peu à peu et continuez à mixer jusqu’à ce que la soupe soit lisse et de couleur uniforme.',
  stepAdjust:
    'Ajoutez de l’eau glacée jusqu’à la consistance voulue. Pour une texture plus fine, passez la soupe au chinois.',
  stepSeason: 'Goûtez et ajustez le sel et le vinaigre.',
  stepChill:
    'Laissez au réfrigérateur au moins 2 heures. La soupe doit être bien froide au moment de la manger.',
  stepServe:
    'Servez les garnitures dans de petits bols pour que chacun se serve à table.',

  notifyFocusDone: 'Session de concentration terminée',
  notifyBreakOver: 'Pause terminée',
  notifyBreakNext: 'C’est l’heure d’une pause courte.',
  notifyBreakLong: 'C’est l’heure d’une pause longue.',
  notifyReadyNext: 'Prêt pour la prochaine session de concentration.',
};
