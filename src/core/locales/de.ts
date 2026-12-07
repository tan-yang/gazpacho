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

  authorZoneTitle: 'Notiz, Links und ein Rezept',
  devNoteTitle: 'Eine Notiz vom Autor',
  devNoteIntro:
    'Ich baue Gazpacho in meiner Freizeit, deshalb geht es langsam voran und kann wenig. Dass es wenig kann, ist Absicht.',
  devNotePrivacy:
    'Kein Konto, keine Werbung, kein Tracking. Ich weiß nicht, wie oft du ihn benutzt oder an welchen Tagen du dich konzentriert hast. Der Verlauf bleibt in deinem Browser, und du kannst ihn exportieren und mitnehmen.',
  devNoteFeatures:
    'Manches baue ich bewusst nicht: Serien, Abzeichen, Ranglisten. Sie verleiten oft dazu, auf die Zahlen zu schauen statt die Arbeit fertig zu machen.',
  devNotePermissions:
    'Die angefragten Berechtigungen sind oben erklärt. Er liest weder deine Tabs noch deinen Browserverlauf.',
  devNoteSupport:
    'Wenn er dir geholfen hat, dich ein paarmal weniger ablenken zu lassen, darfst du mir gern einen Kaffee spendieren',
  recommendTitle: 'Auch in meinem Regal',
  tradingClockDesc:
    'Eine Uhr für den Markt: Sie zeigt, ob eine Börse gerade geöffnet ist.',
  perritoDesc:
    'Ein Bildschirmzeit-Wächter mit Welpe. Ein kleiner Hund begleitet dich beim Surfen und erinnert dich sanft an eine Pause.',

  recipeTitle: 'Das Gazpacho-Rezept',
  recipeIntro:
    'Gazpacho ist eine kalte Suppe aus Andalusien in Spanien, am besten im Sommer. Die Zubereitung ist einfach. Worauf es wirklich ankommt, sind reife Tomaten.',
  recipeIngredients: 'Zutaten',
  recipeServes: 'Für 4 Personen',
  ingredientTomatoes: 'Reife Tomaten',
  ingredientCucumber: 'Gurke',
  ingredientPepper: 'Rote Paprika',
  ingredientGarlic: 'Knoblauch',
  ingredientBread: 'Brot vom Vortag, ohne Kruste',
  ingredientOil: 'Natives Olivenöl extra',
  ingredientVinegar: 'Sherryessig',
  ingredientSalt: 'Salz',
  amountToTaste: 'nach Geschmack',
  amountVinegar: '2 EL',
  ingredientWater: 'Eiswasser, falls du es dünner möchtest',
  recipeToppings:
    'Zum Servieren, wenn du magst: gewürfelte Tomate, Gurke und rote Paprika, Brotwürfel, gehacktes hartgekochtes Ei, etwas Olivenöl.',
  recipeSteps: 'Zubereitung',
  stepTomatoes:
    'Die Tomaten oben kreuzweise einschneiden, 30 Sekunden in kochendem Wasser blanchieren und in kaltem Wasser abkühlen. Häuten, entkernen und zerkleinern.',
  stepVegetables:
    'Die Gurke schälen und zerkleinern. Die Paprika entkernen, von den weißen Häuten befreien und zerkleinern. Den Knoblauch schälen.',
  stepBread:
    'Das Brot in Stücke reißen, in Wasser einweichen und anschließend gut ausdrücken.',
  stepBlend:
    'Tomate, Gurke, Paprika, Knoblauch und Brot mit Salz und Essig in den Mixer geben. Zuerst auf niedriger Stufe mixen.',
  stepOil:
    'Das Olivenöl nach und nach dazugeben und weiter mixen, bis die Suppe glatt und die Farbe gleichmäßig ist.',
  stepAdjust:
    'Mit Eiswasser auf die gewünschte Konsistenz bringen. Für eine feinere Textur durch ein feines Sieb streichen.',
  stepSeason: 'Abschmecken und Salz und Essig nachjustieren.',
  stepChill:
    'Mindestens 2 Stunden kalt stellen. Zum Essen sollte die Suppe richtig kalt sein.',
  stepServe:
    'Die Beilagen in kleine Schalen füllen, damit sich jeder am Tisch selbst etwas nimmt.',

  notifyFocusDone: 'Fokussitzung abgeschlossen',
  notifyBreakOver: 'Pause vorbei',
  notifyBreakNext: 'Zeit für eine kurze Pause.',
  notifyBreakLong: 'Zeit für eine lange Pause.',
  notifyReadyNext: 'Bereit für die nächste Fokussitzung.',
};
