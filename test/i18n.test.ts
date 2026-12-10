/**
 * i18n coverage. A language missing a key would render `undefined` in the UI, which is the
 * kind of bug that ships silently because nobody opens that one page in that one language.
 */

import { describe, expect, it } from 'vitest';
import { LANGS, LANG_NAMES, LANG_TAGS, detectLang, isLang } from '../src/core/i18n.js';
import { MESSAGES, format, messagesFor } from '../src/core/locale-table.js';
import { en } from '../src/core/locales/en.js';

describe('locale table', () => {
  it('defines exactly the advertised languages', () => {
    expect(Object.keys(MESSAGES).sort()).toEqual([...LANGS].sort());
  });

  it('every language implements every key, with no empty strings', () => {
    const reference = Object.keys(en) as (keyof typeof en)[];
    for (const lang of LANGS) {
      const table = MESSAGES[lang] as unknown as Record<string, unknown>;
      const keys = Object.keys(table);
      // No missing key, no stray extra key.
      expect(keys.sort(), `${lang} key set`).toEqual([...reference].sort());
      for (const key of reference) {
        const value = table[key];
        expect(typeof value, `${lang}.${key} type`).toBe('string');
        expect((value as string).trim().length, `${lang}.${key} empty`).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the same placeholders in every language', () => {
    const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      const reference = placeholders(en[key]);
      for (const lang of LANGS) {
        expect(placeholders(MESSAGES[lang][key]), `${lang}.${key} placeholders`).toBe(reference);
      }
    }
  });

  it('has a native name and a BCP 47 tag for each language', () => {
    for (const lang of LANGS) {
      expect(LANG_NAMES[lang]).toBeTruthy();
      expect(() => new Intl.DateTimeFormat(LANG_TAGS[lang])).not.toThrow();
    }
  });
});

describe('format', () => {
  it('substitutes named placeholders', () => {
    expect(format('{n} tomatoes today', { n: 3 })).toBe('3 tomatoes today');
    expect(format('{done}/{total}', { done: 2, total: 4 })).toBe('2/4');
  });

  it('leaves unknown placeholders alone so a typo is visible', () => {
    expect(format('{n} of {oops}', { n: 1 })).toBe('1 of {oops}');
  });

  it('handles templates with no placeholders', () => {
    expect(format('Saved', { n: 1 })).toBe('Saved');
  });
});

describe('detectLang', () => {
  it('matches the browser language to a supported one', () => {
    expect(detectLang('en-US')).toBe('en');
    expect(detectLang('zh-CN')).toBe('zh_CN');
    expect(detectLang('zh-Hans-CN')).toBe('zh_CN');
    expect(detectLang('zh-TW')).toBe('zh_TW');
    expect(detectLang('zh-HK')).toBe('zh_TW');
    expect(detectLang('ja-JP')).toBe('ja');
    expect(detectLang('ko-KR')).toBe('ko');
    expect(detectLang('pt-PT')).toBe('pt_BR');
    expect(detectLang('fr-FR')).toBe('fr');
    expect(detectLang('de-AT')).toBe('de');
    expect(detectLang('ru-RU')).toBe('ru');
    expect(detectLang('it-IT')).toBe('it');
    expect(detectLang('vi-VN')).toBe('vi');
  });

  it('falls back to English for unsupported languages', () => {
    expect(detectLang('ar-EG')).toBe('en');
    expect(detectLang('th-TH')).toBe('en');
    expect(detectLang(undefined)).toBe('en');
    expect(detectLang('')).toBe('en');
  });
});

describe('isLang', () => {
  it('accepts known languages only', () => {
    expect(isLang('en')).toBe(true);
    expect(isLang('zh_CN')).toBe(true);
    expect(isLang('xx')).toBe(false);
    expect(isLang(null)).toBe(false);
    expect(isLang(42)).toBe(false);
  });
});

describe('messagesFor', () => {
  it('returns the requested language', () => {
    expect(messagesFor('zh_CN').start).toBe('开始');
    expect(messagesFor('de').start).toBe('Starten');
  });

  it('never returns undefined for a valid language', () => {
    for (const lang of LANGS) {
      expect(messagesFor(lang).saved.length).toBeGreaterThan(0);
    }
  });
});
