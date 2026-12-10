/** Italiano */

import type { Messages } from '../i18n.js';

export const it: Messages = {
  phaseFocus: 'Concentrazione',
  phaseShortBreak: 'Pausa breve',
  phaseLongBreak: 'Pausa lunga',
  paused: 'In pausa',
  start: 'Avvia',
  pause: 'Pausa',
  resume: 'Riprendi',
  resetAction: 'Azzera',
  skipAction: 'Salta fase',
  settingsHistory: 'Impostazioni e cronologia',
  tomatoesToday: 'Pomodori oggi: {n}',
  todayCount: 'Oggi: {n}',
  toLongBreak: 'Alla pausa lunga: {n}',
  longBreakNow: 'Pausa lunga',
  cycleProgress: '{done} di {total} sessioni di concentrazione completate in questo ciclo',

  optionsTitle: 'Gazpacho — Impostazioni e cronologia',
  brandTagline: 'Una zuppa fredda di pomodoro. Lo stesso pomodoro, servito freddo.',
  intervals: 'Intervalli',
  soundAlerts: 'Suoni e avvisi',
  history: 'Cronologia',
  about: 'Informazioni',
  language: 'Lingua',

  focusLength: 'Durata della concentrazione',
  shortBreak: 'Pausa breve',
  longBreak: 'Pausa lunga',
  longBreakEvery: 'Pausa lunga ogni',
  minutesUnit: 'min',
  sessionsUnit: 'sessioni',
  intervalsHint:
    'Concentrazione, pausa breve e pausa lunga possono durare da 1 a 1440 minuti. Intervallo della pausa lunga: da 1 a 24 sessioni.',

  tickSound: 'Ticchettio durante la concentrazione',
  tickVolume: 'Volume del ticchettio',
  chime: 'Segnale',
  preview: 'Ascolta',
  chimeOnEnd: 'Segnale a fine fase',
  notificationOnEnd: 'Notifica desktop a fine fase',
  autoStartNext: 'Avvia automaticamente la fase successiva',

  statToday: 'oggi',
  statWeek: 'ultimi 7 giorni',
  statMonth: 'questo mese',
  statFocusMonth: 'concentrazione questo mese',
  last14Days: 'Ultimi 14 giorni',
  sessionsPerDay: 'Sessioni di concentrazione completate al giorno',
  exportCsv: 'Esporta CSV',
  exportJson: 'Esporta JSON',
  importBackup: 'Importa backup',
  historyNote:
    'La cronologia resta solo su questo dispositivo. Esporta un backup prima di cancellare i dati del sito o di passare a un nuovo computer. Nulla viene mai caricato online.',
  dangerZone: 'Zona pericolosa',
  deleteWarning: 'Eliminare la cronologia non si può annullare. Esporta prima un backup.',
  deleteAll: 'Elimina tutta la cronologia',

  saved: 'Salvato',
  exportedCsv: 'Esportate {n} sessioni in CSV',
  exportedJson: 'Esportate {n} sessioni in JSON',
  importedNew: 'Importate {n} nuove sessioni{skipped}.',
  importedNone: 'Queste {n} sessioni sono già nella cronologia. Nulla da aggiungere.',
  unreadableFile: 'Il file non conteneva sessioni leggibili. Non è stato modificato nulla.',
  tooLargeFile:
    'Il file pesa {mb} MB, troppo per un backup di Gazpacho. Non è stato modificato nulla.',
  historyDeleted: 'Cronologia eliminata.',
  confirmDelete:
    'Eliminare tutta la cronologia di Gazpacho su questo dispositivo? L’operazione non si può annullare. Esporta prima un backup se potresti volerla in seguito.',

  aboutBody:
    'Gazpacho è gratuito e open source (MIT). Niente account, niente pubblicità, nessun tracciamento, e la funzione cronologia non ti verrà mai rivenduta.',
  aboutPermissions:
    'Permessi: alarms (suonare in orario quando Chrome sospende l’estensione), storage (impostazioni e cronologia sul tuo dispositivo), notifications (avvisarti a fine sessione), offscreen (riprodurre i suoni in Manifest V3). Nessun accesso alle schede o alla cronologia di navigazione.',
  trademark:
    'Pomodoro® è un marchio registrato di Francesco Cirillo. Gazpacho non è affiliato, approvato o sponsorizzato da Francesco Cirillo.',
  versionLine: 'Versione {v} · licenza MIT · github.com/tan-yang/gazpacho',

  authorZoneTitle: 'Note, link e una ricetta',
  devNoteTitle: 'Una nota dell’autore',
  devNoteIntro:
    'Ho creato Gazpacho nel tempo libero, quindi procede piano e fa poche cose. Il set ridotto di funzioni è voluto.',
  devNotePrivacy:
    'Niente account, niente pubblicità, nessun tracciamento. Non so quanto lo usi né in quali giorni ti sei concentrato. La cronologia resta nel tuo browser e puoi esportarla e portarla con te.',
  devNoteFeatures:
    'Alcune cose non le costruisco di proposito: serie di giorni consecutivi, badge, classifiche. Spingono a guardare i numeri invece di finire il lavoro.',
  devNotePermissions:
    'I permessi richiesti sono spiegati qui sopra. Non legge le tue schede né la cronologia di navigazione.',
  devNoteSupport:
    'Se ti ha aiutato a distrarti qualche volta in meno, puoi offrirmi un caffè',
  recommendTitle: 'Anche nella mia libreria',
  tradingClockDesc: 'Un orologio per il mercato: mostra se ogni borsa è aperta in questo momento.',
  perritoDesc:
    'Un custode del tempo davanti allo schermo a base di cuccioli. Un cagnolino ti fa compagnia mentre navighi e ti ricorda con delicatezza di fare una pausa.',

  recipeTitle: 'La ricetta del gazpacho',
  recipeIntro:
    'Il gazpacho è una zuppa fredda dell’Andalusia, in Spagna, migliore d’estate. Il metodo è semplice. I pomodori maturi sono l’unica cosa che conta davvero.',
  recipeIngredients: 'Ingredienti',
  recipeServes: 'Per 4 persone',
  ingredientTomatoes: 'Pomodori maturi',
  ingredientCucumber: 'Cetriolo',
  ingredientPepper: 'Peperone rosso',
  ingredientGarlic: 'Aglio',
  ingredientBread: 'Pane raffermo, senza crosta',
  ingredientOil: 'Olio extravergine d’oliva',
  ingredientVinegar: 'Aceto di sherry',
  ingredientSalt: 'Sale',
  amountToTaste: 'quanto basta',
  amountVinegar: '2 cucchiai',
  ingredientWater: 'Acqua ghiacciata, se la vuoi più liquida',
  recipeToppings:
    'Per servire, se ti piace: pomodoro, cetriolo e peperone a cubetti, crostini di pane, uovo sodo tritato, un filo d’olio.',
  recipeSteps: 'Procedimento',
  stepTomatoes:
    'Incidere i pomodori a croce, sbollentarli 30 secondi in acqua bollente, poi raffreddarli in acqua fredda. Pelarli, togliere i semi e tagliarli.',
  stepVegetables:
    'Pelare e tagliare il cetriolo. Togliere semi e picciolo al peperone e tagliarlo. Pelare l’aglio.',
  stepBread: 'Spezzettare il pane, ammollarlo in acqua finché non è morbido, poi strizzarlo.',
  stepBlend:
    'Mettere nel frullatore pomodoro, cetriolo, peperone, aglio e pane con sale e aceto. Frullare prima a velocità bassa.',
  stepOil:
    'Aggiungere l’olio a filo e continuare a frullare finché la zuppa non è liscia e di colore uniforme.',
  stepAdjust:
    'Aggiungere acqua ghiacciata fino alla consistenza desiderata. Per una consistenza più fine, passare la zuppa al setaccio.',
  stepSeason: 'Assaggiare e regolare sale e aceto.',
  stepChill: 'Raffreddare in frigo per almeno 2 ore. Va servito ben freddo.',
  stepServe:
    'Mettere gli ingredienti di guarnizione in ciotole sul tavolo, così ognuno si serve da sé.',

  notifyFocusDone: 'Sessione di concentrazione completata',
  notifyBreakOver: 'Pausa finita',
  notifyBreakNext: 'È ora di una pausa breve.',
  notifyBreakLong: 'È ora di una pausa lunga.',
  notifyReadyNext: 'Pronto per la prossima sessione di concentrazione.',
};
