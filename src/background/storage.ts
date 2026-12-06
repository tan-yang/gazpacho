/**
 * Storage layer.
 *
 * - Timer state: `chrome.storage.local`, key `timer`.
 * - Settings: `chrome.storage.sync` (syncs via the user's Google account), with a
 *   local mirror so the first read after startup is never a network round trip.
 * - History: `chrome.storage.local`, sharded per local day under `hist:YYYY-MM-DD`.
 *   One corrupt day cannot poison the rest.
 *
 * Corruption policy: never silently return "no data" (that reads to the user as
 * "my history was deleted"). Bad values are moved to a `corrupt:` key, kept intact,
 * and surfaced as a warning in the options page.
 */

import { sanitizeSettings, type Settings } from '../core/settings.js';
import { sanitizeRecords, type SessionRecord } from '../core/history.js';
import type { TimerState } from '../core/timer.js';

export const TIMER_KEY = 'timer';
export const SETTINGS_KEY = 'settings';
export const SETTINGS_MIRROR_KEY = 'settingsMirror';
export const HISTORY_PREFIX = 'hist:';
export const CORRUPT_PREFIX = 'corrupt:';

export const HISTORY_DAYS_RETENTION = 366 * 3;

export interface LoadedData {
  /** Raw stored state, or null when there is none. Validation happens in the runner. */
  state: TimerState | null;
  settings: Settings;
  records: SessionRecord[];
  warning: string | null;
}

function historyKey(day: string): string {
  return `${HISTORY_PREFIX}${day}`;
}

function quarantine(key: string, raw: unknown): Promise<void> {
  const stamp = Date.now();
  return chrome.storage.local
    .set({ [`${CORRUPT_PREFIX}${key}:${stamp}`]: raw })
    .then(() => chrome.storage.local.remove(key));
}

/** Basic structural check; the pure layer does the real validation. */
function looksLikeTimerState(value: unknown): value is TimerState {
  if (!value || typeof value !== 'object') return false;
  const s = value as Record<string, unknown>;
  return (
    s.v === 1 &&
    (s.status === 'idle' || s.status === 'running' || s.status === 'paused') &&
    (s.phase === 'work' || s.phase === 'short' || s.phase === 'long') &&
    typeof s.durationMs === 'number' &&
    Number.isFinite(s.durationMs) &&
    s.durationMs > 0 &&
    typeof s.doneInCycle === 'number'
  );
}

/** Read every stored key and normalize. Quarantines anything unusable. */
export async function loadAll(): Promise<LoadedData> {
  const [local, sync] = await Promise.all([
    chrome.storage.local.get(null),
    chrome.storage.sync.get(SETTINGS_KEY).catch(() => ({}) as Record<string, unknown>),
  ]);

  const warnings: string[] = [];

  // --- settings -------------------------------------------------------------
  const syncSettings = (sync as Record<string, unknown>)[SETTINGS_KEY];
  const mirror = (local as Record<string, unknown>)[SETTINGS_MIRROR_KEY];
  const settings = sanitizeSettings(syncSettings ?? mirror);

  // --- timer state ----------------------------------------------------------
  let state: TimerState | null = null;
  const rawTimer = (local as Record<string, unknown>)[TIMER_KEY];
  if (rawTimer !== undefined) {
    if (looksLikeTimerState(rawTimer)) {
      state = rawTimer;
    } else {
      await quarantine(TIMER_KEY, rawTimer);
      warnings.push('The saved timer state was unreadable and has been set aside.');
    }
  }

  // --- history --------------------------------------------------------------
  const records: SessionRecord[] = [];
  const corruptDays: string[] = [];
  for (const [key, value] of Object.entries(local as Record<string, unknown>)) {
    if (!key.startsWith(HISTORY_PREFIX)) continue;
    const day = key.slice(HISTORY_PREFIX.length);
    if (!Array.isArray(value)) {
      await quarantine(key, value);
      corruptDays.push(day);
      continue;
    }
    const clean = sanitizeRecords(value);
    if (clean.length !== value.length) {
      corruptDays.push(day);
    }
    records.push(...clean);
  }
  if (corruptDays.length > 0) {
    warnings.push(
      `Some history entries could not be read (${corruptDays.slice(0, 3).join(', ')}${
        corruptDays.length > 3 ? ', …' : ''
      }). They were kept aside as "corrupt:" keys rather than deleted.`,
    );
  }

  records.sort((a, b) => a.endedAt - b.endedAt);

  return {
    state,
    settings,
    records,
    warning: warnings.length > 0 ? warnings.join(' ') : null,
  };
}

export async function saveSettings(settings: Settings): Promise<void> {
  // Mirror first so a background read never depends on sync latency.
  await chrome.storage.local.set({ [SETTINGS_MIRROR_KEY]: settings });
  try {
    await chrome.storage.sync.set({ [SETTINGS_KEY]: settings });
  } catch {
    // Quota or offline: the local mirror still keeps this device consistent.
  }
}

export async function readSettings(): Promise<Settings> {
  const [local, sync] = await Promise.all([
    chrome.storage.local.get(SETTINGS_MIRROR_KEY),
    chrome.storage.sync.get(SETTINGS_KEY).catch(() => ({}) as Record<string, unknown>),
  ]);
  const syncValue = (sync as Record<string, unknown>)[SETTINGS_KEY];
  const mirrorValue = (local as Record<string, unknown>)[SETTINGS_MIRROR_KEY];
  return sanitizeSettings(syncValue ?? mirrorValue);
}

/**
 * Persist the timer state and, when a session was completed, the history entry,
 * in ONE storage write. The session id is the phase end time, so a repeated write
 * is idempotent.
 */
export async function commit(
  state: TimerState,
  session: SessionRecord | undefined,
  existingRecords: SessionRecord[],
): Promise<SessionRecord[] | null> {
  const payload: Record<string, unknown> = { [TIMER_KEY]: state };
  let nextRecords: SessionRecord[] | null = null;

  if (session) {
    const already = existingRecords.some((r) => r.id === session.id);
    if (!already) {
      const dayRecords = existingRecords.filter((r) => r.day === session.day);
      dayRecords.push(session);
      dayRecords.sort((a, b) => a.endedAt - b.endedAt);
      payload[historyKey(session.day)] = dayRecords;
      nextRecords = existingRecords.concat(session).sort((a, b) => a.endedAt - b.endedAt);
    }
  }

  await chrome.storage.local.set(payload);
  return nextRecords;
}

/** All history records, read from storage (bypasses any in-memory cache). */
export async function readHistory(): Promise<SessionRecord[]> {
  const all = await chrome.storage.local.get(null);
  const records: SessionRecord[] = [];
  for (const [key, value] of Object.entries(all as Record<string, unknown>)) {
    if (!key.startsWith(HISTORY_PREFIX) || !Array.isArray(value)) continue;
    records.push(...sanitizeRecords(value));
  }
  return records.sort((a, b) => a.endedAt - b.endedAt);
}

/** Replace the entire history (import restore). */
export async function writeHistory(records: readonly SessionRecord[]): Promise<void> {
  const byDay = new Map<string, SessionRecord[]>();
  for (const r of records) {
    const list = byDay.get(r.day);
    if (list) list.push(r);
    else byDay.set(r.day, [r]);
  }
  const payload: Record<string, unknown> = {};
  for (const [day, list] of byDay) payload[historyKey(day)] = list;
  // Drop days that are no longer present so a restore is exact.
  const existing = await chrome.storage.local.get(null);
  const stale = Object.keys(existing).filter(
    (k) => k.startsWith(HISTORY_PREFIX) && !(k in payload),
  );
  if (stale.length > 0) await chrome.storage.local.remove(stale);
  await chrome.storage.local.set(payload);
}
