/**
 * In-app internationalization.
 *
 * This is deliberately not `chrome.i18n`: that API follows the browser's UI language and
 * cannot be overridden from an extension page, and the product requirement is a language
 * picker inside the options page. A small dictionary + a `lang` setting gives us both a
 * picker and a deterministic string set to test against.
 *
 * Locale codes follow Chrome's `_locales` convention (zh_CN, pt_BR) because those are the
 * names users recognise in a language menu and they map cleanly onto Intl.
 */

export type Lang =
  | 'en'
  | 'zh_CN'
  | 'zh_TW'
  | 'ja'
  | 'ko'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt_BR'
  | 'ru'
  | 'it'
  | 'vi';

/** Language picker order: English first, then by number of speakers we expect. */
export const LANGS: readonly Lang[] = [
  'en',
  'zh_CN',
  'zh_TW',
  'ja',
  'ko',
  'es',
  'pt_BR',
  'fr',
  'de',
  'ru',
  'it',
  'vi',
];

/** Native names, so the picker is readable no matter what language the UI is in. */
export const LANG_NAMES: Record<Lang, string> = {
  en: 'English',
  zh_CN: '简体中文',
  zh_TW: '繁體中文',
  ja: '日本語',
  ko: '한국어',
  es: 'Español',
  pt_BR: 'Português (Brasil)',
  fr: 'Français',
  de: 'Deutsch',
  ru: 'Русский',
  it: 'Italiano',
  vi: 'Tiếng Việt',
};

/** BCP 47 tags for Intl (dates, plurals). */
export const LANG_TAGS: Record<Lang, string> = {
  en: 'en-US',
  zh_CN: 'zh-CN',
  zh_TW: 'zh-TW',
  ja: 'ja-JP',
  ko: 'ko-KR',
  es: 'es-ES',
  pt_BR: 'pt-BR',
  fr: 'fr-FR',
  de: 'de-DE',
  ru: 'ru-RU',
  it: 'it-IT',
  vi: 'vi-VN',
};

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && (LANGS as readonly string[]).includes(value);
}

/**
 * Best guess for a first visit: match the browser's UI language, else English.
 * Only used to pick the initial value; the user's choice is stored and wins afterwards.
 */
export function detectLang(uiLanguage: string | undefined): Lang {
  if (!uiLanguage) return 'en';
  const tag = uiLanguage.toLowerCase().replace('_', '-');
  if (tag.startsWith('zh')) {
    return /hant|tw|hk|mo/.test(tag) ? 'zh_TW' : 'zh_CN';
  }
  if (tag.startsWith('pt')) return 'pt_BR';
  const base = tag.split('-')[0];
  const hit = LANGS.find((l) => l.toLowerCase().split('_')[0] === base);
  return hit ?? 'en';
}

/** Every string the UI needs. Keys are stable; values are per-language. */
export interface Messages {
  // popup
  phaseFocus: string;
  phaseShortBreak: string;
  phaseLongBreak: string;
  paused: string;
  start: string;
  pause: string;
  resume: string;
  resetAction: string;
  skipAction: string;
  settingsHistory: string;
  tomatoesToday: string; // "{n} tomatoes today" — {n} substituted, bare number
  todayCount: string; // full sentence with {n}
  toLongBreak: string; // "{n} to long break"
  longBreakNow: string;
  cycleProgress: string; // "{done} of {total} focus sessions done in this cycle"

  // options: headings
  optionsTitle: string;
  brandTagline: string;
  intervals: string;
  soundAlerts: string;
  history: string;
  about: string;
  language: string;

  // options: interval fields
  focusLength: string;
  shortBreak: string;
  longBreak: string;
  longBreakEvery: string;
  minutesUnit: string;
  sessionsUnit: string;
  intervalsHint: string;

  // options: sound fields
  tickSound: string;
  tickVolume: string;
  chime: string;
  preview: string;
  chimeOnEnd: string;
  notificationOnEnd: string;
  autoStartNext: string;

  // options: history
  statToday: string;
  statWeek: string;
  statMonth: string;
  statFocusMonth: string;
  last14Days: string;
  sessionsPerDay: string;
  exportCsv: string;
  exportJson: string;
  importBackup: string;
  historyNote: string;
  dangerZone: string;
  deleteWarning: string;
  deleteAll: string;

  // options: status messages
  saved: string;
  exportedCsv: string; // "Exported {n} sessions as CSV"
  exportedJson: string;
  importedNew: string; // "Imported {n} new session(s){skipped}"
  importedNone: string; // "already present"
  unreadableFile: string;
  tooLargeFile: string;
  historyDeleted: string;
  confirmDelete: string;

  // about
  aboutBody: string;
  aboutPermissions: string;
  trademark: string;
  versionLine: string; // "Version {v} · MIT licensed · github.com/tan-yang/gazpacho"

  // about: notes and the gazpacho recipe, inside the second danger zone
  authorZoneTitle: string;
  devNoteTitle: string;
  devNoteIntro: string;
  devNotePrivacy: string;
  devNoteFeatures: string;
  devNotePermissions: string;
  devNoteSupport: string;
  recommendTitle: string;
  tradingClockDesc: string;
  perritoDesc: string;
  recipeTitle: string;
  recipeIntro: string;
  recipeIngredients: string;
  recipeServes: string;
  ingredientTomatoes: string;
  ingredientCucumber: string;
  ingredientPepper: string;
  ingredientGarlic: string;
  ingredientBread: string;
  ingredientOil: string;
  ingredientVinegar: string;
  ingredientSalt: string;
  amountToTaste: string;
  amountVinegar: string;
  ingredientWater: string;
  recipeToppings: string;
  recipeSteps: string;
  stepTomatoes: string;
  stepVegetables: string;
  stepBread: string;
  stepBlend: string;
  stepOil: string;
  stepAdjust: string;
  stepSeason: string;
  stepChill: string;
  stepServe: string;

  // notifications
  notifyFocusDone: string;
  notifyBreakOver: string;
  notifyBreakNext: string;
  notifyBreakLong: string;
  notifyReadyNext: string;
}
