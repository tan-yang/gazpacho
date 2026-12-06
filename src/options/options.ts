/**
 * Options page: settings (synced), statistics (local), and backup import/export.
 *
 * Settings are written through the background so a single code path validates and
 * re-renders the badge. History is only ever read/written here for export/import.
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
};

const saveState = $('#save-state');
const importState = $('#import-state');
const warning = $('#warning');
const chart = $('#chart');

let settings: Settings = sanitizeSettings(undefined);
let saveTimer: number | null = null;

function fillChimeOptions(): void {
  fields.chimeId.replaceChildren();
  for (const id of CHIME_IDS) {
    const option = document.createElement('option');
    option.value = id;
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
  settings = next;

  // Reflect clamped values back, but never overwrite the field the user is still typing in:
  // an empty box on the way to "30" would otherwise snap to "1" mid-keystroke.
  const active = document.activeElement;
  if (!(active instanceof HTMLInputElement) || !active.type.includes('number')) {
    applySettingsToForm(next);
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
  flash(saveState, 'Saved');
}

function scheduleSave(): void {
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    void save();
  }, 320);
}

function flash(el: HTMLElement, text: string): void {
  el.textContent = text;
  const timer = window.setTimeout(() => {
    if (el.textContent === text) el.textContent = '';
  }, 1800);
  void timer;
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
fields.chimeEnabled.addEventListener('change', scheduleSave);
fields.notificationsEnabled.addEventListener('change', scheduleSave);
fields.autoStartNext.addEventListener('change', scheduleSave);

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
    slot.title = `${bucket.day}: ${bucket.sessions} session${bucket.sessions === 1 ? '' : 's'}`;

    const value = document.createElement('span');
    value.className = 'bar-value';
    value.textContent = bucket.sessions > 0 ? String(bucket.sessions) : '';

    const bar = document.createElement('div');
    bar.className = `bar${bucket.sessions === 0 ? ' zero' : ''}`;
    bar.style.height = `${Math.max(2, (bucket.sessions / max) * 100)}%`;

    const label = document.createElement('span');
    label.className = 'bar-day';
    label.textContent = bucket.day.slice(5).replace('-', '/');

    slot.append(value, bar, label);
    chart.append(slot);
  }
}

async function refreshHistory(): Promise<void> {
  const records = await readAllRecords();
  renderStats(records);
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
    flash(importState, `Exported ${records.length} sessions as CSV`);
  })();
});

$('#export-json').addEventListener('click', () => {
  void (async () => {
    const records = await readAllRecords();
    download(`gazpacho-history-${stamp()}.json`, 'application/json', recordsToJson(records, Date.now()));
    flash(importState, `Exported ${records.length} sessions as JSON`);
  })();
});

$('#import-file').addEventListener('change', () => {
  void (async () => {
    const input = $('#import-file') as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      // A backup is tiny (a few hundred bytes per session). Anything huge is either the
      // wrong file or hostile; refuse rather than hang the page.
      const MAX_IMPORT_BYTES = 8 * 1024 * 1024;
      if (file.size > MAX_IMPORT_BYTES) {
        importState.textContent = `That file is ${(file.size / 1024 / 1024).toFixed(1)} MB, which is far too large to be a Gazpacho backup. Nothing was changed.`;
        input.value = '';
        return;
      }
      const text = await file.text();
      const parsed = file.name.toLowerCase().endsWith('.csv')
        ? csvToRecords(text)
        : jsonToRecords(text);
      if (parsed.records.length === 0) {
        importState.textContent =
          'That file did not contain any readable sessions. Nothing was changed.';
        input.value = '';
        return;
      }
      const existing = await readAllRecords();
      const { records, added } = mergeHistories(existing, parsed.records);
      if (added > 0) await writeHistoryRecords(records);
      await refreshHistory();
      const skipped = parsed.skipped > 0 ? `, ${parsed.skipped} unreadable rows skipped` : '';
      importState.textContent =
        added === 0
          ? `Those ${parsed.records.length} sessions are already in your history. Nothing to add.`
          : `Imported ${added} new session${added === 1 ? '' : 's'}${skipped}.`;
      input.value = '';
    } catch (error) {
      importState.textContent = `Could not read that file: ${
        error instanceof Error ? error.message : 'unknown error'
      }. Nothing was changed.`;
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
    const ok = window.confirm(
      'Delete all Gazpacho history on this device? This cannot be undone. Export a backup first if you might want it later.',
    );
    if (!ok) return;
    const all = await chrome.storage.local.get(null);
    const keys = Object.keys(all).filter((k) => k.startsWith('hist:'));
    if (keys.length > 0) await chrome.storage.local.remove(keys);
    await refreshHistory();
    importState.textContent = 'History deleted.';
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
  applySettingsToForm(settings);
}

async function boot(): Promise<void> {
  fillChimeOptions();
  await loadSettings();
  await refreshHistory();

  const snapshot: StateSnapshot | null = await chrome.runtime
    .sendMessage({ target: 'background', type: 'getState' } satisfies ToBackground)
    .catch(() => null);
  if (snapshot?.storageWarning) {
    warning.hidden = false;
    warning.textContent = snapshot.storageWarning;
  }

  const version = chrome.runtime.getManifest().version;
  $('#version-line').textContent = `Version ${version} · MIT licensed · github.com/tan-yang/gazpacho`;
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && 'settings' in changes) {
    const fresh = sanitizeSettings(changes.settings?.newValue);
    settings = fresh;
    // Do not stomp the field the user is currently editing.
    const active = document.activeElement;
    if (!active || !(active instanceof HTMLInputElement)) applySettingsToForm(fresh);
  }
  if (area === 'local' && Object.keys(changes).some((k) => k.startsWith('hist:'))) {
    void refreshHistory();
  }
});

void boot();
