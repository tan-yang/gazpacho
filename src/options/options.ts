/**
 * Options page: settings (synced), statistics (local), and backup import/export.
 *
 * Settings are written through the background so a single code path validates and
 * re-renders the badge. History is only ever read/written here for export/import.
 *
 * All copy goes through the locale table: the page re-renders when the language changes,
 * including the strings that JS builds (toasts, bar titles, the version line).
 */

import {
  CHIME_IDS,
  MAX_LONG_BREAK_INTERVAL,
  MAX_PHASE_MINUTES,
  MIN_PHASE_MINUTES,
  sanitizeSettings,
  type ChimeId,
  type Settings,
} from '../core/settings.js';
import { CHIME_LABELS } from '../core/sound-spec.js';
import { LANG_NAMES, LANGS, LANG_TAGS, type Lang } from '../core/i18n.js';
import { format, messagesFor } from '../core/locale-table.js';
import type { Messages } from '../core/i18n.js';
import {
  csvToRecords,
  dailyBuckets,
  formatFocusDuration,
  jsonToRecords,
  mergeHistories,
  monthSummary,
  recentDayKeys,
  recordsToCsv,
  recordsToJson,
  staleHistoryKeys,
  todaySummary,
  toStoragePayload,
  type SessionRecord,
} from '../core/history.js';
import type { StateSnapshot, ToBackground } from '../shared/messages.js';

const $ = <T extends HTMLElement>(sel: string): T => document.querySelector(sel) as T;

const fields = {
  workMinutes: $<HTMLInputElement>('#workMinutes'),
  shortBreakMinutes: $<HTMLInputElement>('#shortBreakMinutes'),
  longBreakMinutes: $<HTMLInputElement>('#longBreakMinutes'),
  longBreakInterval: $<HTMLInputElement>('#longBreakInterval'),
  tickEnabled: $<HTMLInputElement>('#tickEnabled'),
  tickVolume: $<HTMLInputElement>('#tickVolume'),
  chimeId: $<HTMLSelectElement>('#chimeId'),
  chimeEnabled: $<HTMLInputElement>('#chimeEnabled'),
  notificationsEnabled: $<HTMLInputElement>('#notificationsEnabled'),
  autoStartNext: $<HTMLInputElement>('#autoStartNext'),
  lang: $<HTMLSelectElement>('#lang'),
};

const toast = $('#toast');
const warning = $('#warning');
const chart = $('#chart');

let settings: Settings = sanitizeSettings(undefined);
let saveTimer: number | null = null;
let toastTimer: number | null = null;
let lastRecords: SessionRecord[] = [];

/** Current strings for the active language. */
function t(): Messages {
  return messagesFor(settings.lang);
}

/** Replace every static string on the page from the active dictionary. */
function applyStaticText(): void {
  const m = t();
  document.documentElement.lang = LANG_TAGS[settings.lang];
  document.title = m.optionsTitle;

  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = el.dataset.i18n as keyof Messages | undefined;
    if (!key) continue;
    el.textContent = m[key];
  }

  // aria-labels that are not plain text nodes.
  chart.setAttribute('aria-label', `${m.last14Days}: ${m.sessionsPerDay}`);

  $('#version-line').textContent = format(m.versionLine, {
    v: chrome.runtime.getManifest().version,
  });
}

function fillLanguageOptions(): void {
  fields.lang.replaceChildren();
  for (const lang of LANGS) {
    const option = document.createElement('option');
    option.value = lang;
    option.textContent = LANG_NAMES[lang];
    // Native name plus the English name helps when the UI is in a third language.
    option.title = LANG_TAGS[lang];
    fields.lang.append(option);
  }
}

function fillChimeOptions(): void {
  fields.chimeId.replaceChildren();
  for (const id of CHIME_IDS) {
    const option = document.createElement('option');
    option.value = id;
    // Chime names are onomatopoeic; translate the container label, keep the names.
    option.textContent = CHIME_LABELS[id];
    fields.chimeId.append(option);
  }
}

function applySettingsToForm(s: Settings): void {
  fields.workMinutes.value = String(s.workMinutes);
  fields.shortBreakMinutes.value = String(s.shortBreakMinutes);
  fields.longBreakMinutes.value = String(s.longBreakMinutes);
  fields.longBreakInterval.value = String(s.longBreakInterval);
  fields.tickEnabled.checked = s.tickEnabled;
  fields.tickVolume.value = String(Math.round(s.tickVolume * 100));
  fields.chimeId.value = s.chimeId;
  fields.chimeEnabled.checked = s.chimeEnabled;
  fields.notificationsEnabled.checked = s.notificationsEnabled;
  fields.autoStartNext.checked = s.autoStartNext;
  fields.lang.value = s.lang;
}

function readForm(): Settings {
  return sanitizeSettings({
    workMinutes: fields.workMinutes.value,
    shortBreakMinutes: fields.shortBreakMinutes.value,
    longBreakMinutes: fields.longBreakMinutes.value,
    longBreakInterval: fields.longBreakInterval.value,
    tickEnabled: fields.tickEnabled.checked,
    tickVolume: Number(fields.tickVolume.value) / 100,
    chimeId: fields.chimeId.value as ChimeId,
    chimeEnabled: fields.chimeEnabled.checked,
    notificationsEnabled: fields.notificationsEnabled.checked,
    autoStartNext: fields.autoStartNext.checked,
    // Preserve the language unless the form itself changed it.
    lang: fields.lang.value as Lang,
  });
}

/** Flag out-of-range input visually, but still clamp on save (never reject silently). */
function markBounds(input: HTMLInputElement, min: number, max: number): void {
  const n = Number(input.value);
  const invalid = input.value.trim() === '' || !Number.isFinite(n) || n < min || n > max;
  input.classList.toggle('invalid', invalid);
}

function validateForm(): boolean {
  markBounds(fields.workMinutes, MIN_PHASE_MINUTES, MAX_PHASE_MINUTES);
  markBounds(fields.shortBreakMinutes, MIN_PHASE_MINUTES, MAX_PHASE_MINUTES);
  markBounds(fields.longBreakMinutes, MIN_PHASE_MINUTES, MAX_PHASE_MINUTES);
  markBounds(fields.longBreakInterval, 1, MAX_LONG_BREAK_INTERVAL);
  return !document.querySelector('input.invalid');
}

async function save(): Promise<void> {
  validateForm();
  const next = readForm();
  const langChanged = next.lang !== settings.lang;
  settings = next;

  // Reflect clamped values back, but never overwrite the field the user is still typing in:
  // an empty box on the way to "30" would otherwise snap to "1" mid-keystroke.
  const active = document.activeElement;
  if (!(active instanceof HTMLInputElement) || !active.type.includes('number')) {
    applySettingsToForm(next);
  }

  if (langChanged) {
    applyStaticText();
    refreshHistory(lastRecords);
  }

  await chrome.storage.local.set({ settingsMirror: next });
  try {
    await chrome.storage.sync.set({ settings: next });
  } catch {
    // Sync unavailable: the local mirror above already holds the change for this device.
  }
  await chrome.runtime
    .sendMessage({ target: 'background', type: 'settingsChanged' } satisfies ToBackground)
    .catch(() => null);
  showToast(t().saved, 'ok');
}

function scheduleSave(): void {
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    void save();
  }, 320);
}

/**
 * Page-level status line.
 *
 * The old "Saved" lived inside the intervals card, which read as if only the four number
 * fields had been saved — but it also fired for the sound switches and the language menu.
 * A single message pinned to the bottom of the viewport says the page saved, and the
 * tone lets import errors stay visible instead of fading after a second and a half.
 */
function showToast(text: string, tone: 'ok' | 'error' = 'ok'): void {
  toast.textContent = text;
  toast.dataset.tone = tone;
  toast.classList.add('visible');
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(
    () => {
      toast.classList.remove('visible');
      toastTimer = null;
    },
    tone === 'error' ? 6000 : 1800,
  );
}

for (const key of ['workMinutes', 'shortBreakMinutes', 'longBreakMinutes', 'longBreakInterval'] as const) {
  fields[key].addEventListener('input', () => {
    validateForm();
    // Do not save while the box is empty or out of range: the user is mid-edit, and
    // persisting a clamped guess would fight their typing.
    if (Number(fields[key].value) >= 1) scheduleSave();
  });
  fields[key].addEventListener('blur', () => {
    // On leaving the field, snap the visible value to the clamped truth.
    applySettingsToForm(readForm());
    void save();
  });
}

fields.tickEnabled.addEventListener('change', scheduleSave);
fields.tickVolume.addEventListener('input', scheduleSave);
fields.tickVolume.addEventListener('change', scheduleSave);
fields.chimeId.addEventListener('change', () => {
  scheduleSave();
  void previewChime();
});
// The Preview button next to the chime picker. Without this binding the button renders
// but does nothing (the dropdown change above is the only other caller).
$('#preview').addEventListener('click', () => {
  void previewChime();
});
fields.chimeEnabled.addEventListener('change', scheduleSave);
fields.notificationsEnabled.addEventListener('change', scheduleSave);
fields.autoStartNext.addEventListener('change', scheduleSave);
fields.lang.addEventListener('change', () => {
  // Language is a structural change, not a debounced text edit: apply it immediately so
  // the page visibly switches without waiting for the save timer.
  settings = readForm();
  applyStaticText();
  refreshHistory(lastRecords);
  scheduleSave();
});

async function previewChime(): Promise<void> {
  await chrome.runtime
    .sendMessage({
      target: 'background',
      type: 'previewChime',
      chimeId: fields.chimeId.value as ChimeId,
    } satisfies ToBackground)
    .catch(() => null);
}

// ---------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------

async function readAllRecords(): Promise<SessionRecord[]> {
  const all = await chrome.storage.local.get(null);
  const records: SessionRecord[] = [];
  for (const [key, value] of Object.entries(all)) {
    if (!key.startsWith('hist:') || !Array.isArray(value)) continue;
    records.push(...(value as SessionRecord[]));
  }
  return records;
}

function renderStats(records: SessionRecord[]): void {
  const m = t();
  const now = Date.now();
  const today = todaySummary(records, now);
  const month = monthSummary(records, now);
  const weekKeys = recentDayKeys(7, now);
  const week = dailyBuckets(records, weekKeys).reduce((sum, b) => sum + b.sessions, 0);

  $('#stat-today').textContent = String(today.sessions);
  $('#stat-week').textContent = String(week);
  $('#stat-month').textContent = String(month.sessions);
  $('#stat-focus').textContent = formatFocusDuration(month.focusMs);

  const days = recentDayKeys(14, now);
  const buckets = dailyBuckets(records, days);
  const max = Math.max(1, ...buckets.map((b) => b.sessions));
  chart.replaceChildren();
  for (const bucket of buckets) {
    const slot = document.createElement('div');
    slot.className = 'bar-slot';
    slot.title = `${bucket.day}: ${bucket.sessions}`;

    const value = document.createElement('span');
    value.className = 'bar-value';
    value.textContent = bucket.sessions > 0 ? String(bucket.sessions) : '';

    const bar = document.createElement('div');
    bar.className = `bar${bucket.sessions === 0 ? ' zero' : ''}`;
    bar.style.height = `${Math.max(2, (bucket.sessions / max) * 100)}%`;

    const label = document.createElement('span');
    label.className = 'bar-day';
    // Show the day and month; the order follows the active locale.
    const [y, mo, d] = bucket.day.split('-').map(Number);
    label.textContent = new Intl.DateTimeFormat(LANG_TAGS[settings.lang], {
      month: 'numeric',
      day: 'numeric',
    }).format(new Date(y as number, (mo as number) - 1, d as number));

    slot.append(value, bar, label);
    chart.append(slot);
  }
  chart.setAttribute('aria-label', `${m.last14Days}: ${m.sessionsPerDay}`);
}

async function refreshHistory(records?: SessionRecord[]): Promise<void> {
  lastRecords = records ?? (await readAllRecords());
  renderStats(lastRecords);
}

// ---------------------------------------------------------------------------
// Export / import
// ---------------------------------------------------------------------------

function download(filename: string, mime: string, content: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

$('#export-csv').addEventListener('click', () => {
  void (async () => {
    const records = await readAllRecords();
    download(`gazpacho-history-${stamp()}.csv`, 'text/csv', recordsToCsv(records));
    showToast(format(t().exportedCsv, { n: records.length }), 'ok');
  })();
});

$('#export-json').addEventListener('click', () => {
  void (async () => {
    const records = await readAllRecords();
    download(`gazpacho-history-${stamp()}.json`, 'application/json', recordsToJson(records, Date.now()));
    showToast(format(t().exportedJson, { n: records.length }), 'ok');
  })();
});

$('#import-file').addEventListener('change', () => {
  void (async () => {
    const m = t();
    const input = $('#import-file') as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      // A backup is tiny (a few hundred bytes per session). Anything huge is either the
      // wrong file or hostile; refuse rather than hang the page.
      const MAX_IMPORT_BYTES = 8 * 1024 * 1024;
      if (file.size > MAX_IMPORT_BYTES) {
        showToast(format(m.tooLargeFile, { mb: (file.size / 1024 / 1024).toFixed(1) }), 'error');
        input.value = '';
        return;
      }
      const text = await file.text();
      const parsed = file.name.toLowerCase().endsWith('.csv')
        ? csvToRecords(text)
        : jsonToRecords(text);
      if (parsed.records.length === 0) {
        showToast(m.unreadableFile, 'error');
        input.value = '';
        return;
      }
      const existing = await readAllRecords();
      const { records, added } = mergeHistories(existing, parsed.records);
      if (added > 0) await writeHistoryRecords(records);
      await refreshHistory();
      const skipped = parsed.skipped > 0 ? `, ${parsed.skipped}` : '';
      showToast(
        added === 0
          ? format(m.importedNone, { n: parsed.records.length })
          : format(m.importedNew, { n: added, skipped }),
        'ok',
      );
      input.value = '';
    } catch (error) {
      showToast(String(error instanceof Error ? error.message : error), 'error');
      input.value = '';
    }
  })();
});

async function writeHistoryRecords(records: SessionRecord[]): Promise<void> {
  const payload = toStoragePayload(records);

  const all = await chrome.storage.local.get(null);
  const stale = staleHistoryKeys(Object.keys(all), payload);
  if (stale.length > 0) await chrome.storage.local.remove(stale);
  await chrome.storage.local.set(payload);
}

$('#clear-history').addEventListener('click', () => {
  void (async () => {
    const ok = window.confirm(t().confirmDelete);
    if (!ok) return;
    const all = await chrome.storage.local.get(null);
    const keys = Object.keys(all).filter((k) => k.startsWith('hist:'));
    if (keys.length > 0) await chrome.storage.local.remove(keys);
    await refreshHistory();
    showToast(t().historyDeleted, 'ok');
  })();
});

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

async function loadSettings(): Promise<void> {
  const [sync, local] = await Promise.all([
    chrome.storage.sync.get('settings').catch(() => ({}) as Record<string, unknown>),
    chrome.storage.local.get('settingsMirror'),
  ]);
  settings = sanitizeSettings(sync.settings ?? local.settingsMirror);
}

async function boot(): Promise<void> {
  fillLanguageOptions();
  fillChimeOptions();
  await loadSettings();
  applySettingsToForm(settings);
  applyStaticText();
  await refreshHistory();

  const snapshot: StateSnapshot | null = await chrome.runtime
    .sendMessage({ target: 'background', type: 'getState' } satisfies ToBackground)
    .catch(() => null);
  if (snapshot?.storageWarning) {
    warning.hidden = false;
    warning.textContent = snapshot.storageWarning;
  }
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && 'settings' in changes) {
    const fresh = sanitizeSettings(changes.settings?.newValue);
    const langChanged = fresh.lang !== settings.lang;
    settings = fresh;
    // Do not stomp the field the user is currently editing.
    const active = document.activeElement;
    if (!active || !(active instanceof HTMLInputElement)) applySettingsToForm(fresh);
    if (langChanged) {
      applyStaticText();
      refreshHistory(lastRecords);
    }
  }
  if (area === 'local' && Object.keys(changes).some((k) => k.startsWith('hist:'))) {
    void refreshHistory();
  }
});

void boot();
