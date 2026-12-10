/** Locale table and lookup. Every language must implement the full Messages shape. */

import type { Messages } from './i18n.js';
import { en } from './locales/en.js';
import { zhCN } from './locales/zh_CN.js';
import { zhTW } from './locales/zh_TW.js';
import { ja } from './locales/ja.js';
import { ko } from './locales/ko.js';
import { es } from './locales/es.js';
import { fr } from './locales/fr.js';
import { de } from './locales/de.js';
import { ptBR } from './locales/pt_BR.js';
import { ru } from './locales/ru.js';
import { it } from './locales/it.js';
import { vi } from './locales/vi.js';
import type { Lang } from './i18n.js';

export const MESSAGES: Record<Lang, Messages> = {
  en,
  zh_CN: zhCN,
  zh_TW: zhTW,
  ja,
  ko,
  es,
  fr,
  de,
  pt_BR: ptBR,
  ru,
  it,
  vi,
};

/** Messages for a language, with English as the safety net for anything missing. */
export function messagesFor(lang: Lang): Messages {
  return MESSAGES[lang] ?? en;
}

/**
 * Substitute `{name}` placeholders.
 * Unknown placeholders are left untouched so a typo is visible instead of silently blank.
 */
export function format(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    key in vars ? String(vars[key]) : whole,
  );
}
