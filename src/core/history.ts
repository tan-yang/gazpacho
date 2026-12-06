/**
 * Session history: records, per-day grouping, statistics, and export/import.
 *
 * All comparisons use local `YYYY-MM-DD` day keys, never `getMonth()` alone
 * (that bug folded March 2024 into March 2026).
 */

import type { SessionRecord } from './timer.js';
import { MINUTE_MS } from './units.js';

export type { SessionRecord };

export interface Summary {
  sessions: number;
  focusMs: number;
}

const EMPTY: Summary = { sessions: 0, focusMs: 0 };

export function dayKeyOf(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

/** True when a day key belongs to the given local year and month (1-based). */
export function isInMonth(dayKey: string, year: number, month: number): boolean {
  const [y, m] = dayKey.split('-');
  return Number(y) === year && Number(m) === month;
}

function isValidRecord(value: unknown): value is SessionRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    r.id.length > 0 &&
    // Only completed focus sessions count. Breaks are not part of the history.
    r.type === 'work' &&
    typeof r.startedAt === 'number' &&
    Number.isFinite(r.startedAt) &&
    typeof r.endedAt === 'number' &&
    Number.isFinite(r.endedAt) &&
    typeof r.durationMs === 'number' &&
    Number.isFinite(r.durationMs) &&
    r.durationMs >= 0 &&
    typeof r.day === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(r.day)
  );
}

/** Keep only well-formed records; tolerate junk without discarding good entries. */
export function sanitizeRecords(raw: unknown): SessionRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: SessionRecord[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!isValidRecord(item)) continue;
    if (seen.has(item.id)) continue; // dedupe by phase end time, keeping the first
    seen.add(item.id);
    out.push({
      id: item.id,
      type: item.type,
      startedAt: item.startedAt,
      durationMs: item.durationMs,
      endedAt: item.endedAt,
      day: item.day,
    });
  }
  return out;
}

/** Insert a record, idempotent on `id`. Returns a new array. */
export function mergeRecord(records: SessionRecord[], record: SessionRecord): SessionRecord[] {
  if (records.some((r) => r.id === record.id)) return records;
  return [...records, record].sort((a, b) => a.endedAt - b.endedAt);
}

export function summarize(records: readonly SessionRecord[], type?: SessionRecord['type']): Summary {
  let sessions = 0;
  let focusMs = 0;
  for (const r of records) {
    if (type && r.type !== type) continue;
    if (r.type === 'work') {
      sessions += 1;
      focusMs += r.durationMs;
    }
  }
  return sessions === 0 && focusMs === 0 ? EMPTY : { sessions, focusMs };
}

/** Group by local day key in one pass. */
export function groupByDay(records: readonly SessionRecord[]): Map<string, SessionRecord[]> {
  const map = new Map<string, SessionRecord[]>();
  for (const r of records) {
    const list = map.get(r.day);
    if (list) list.push(r);
    else map.set(r.day, [r]);
  }
  return map;
}

/** Shape a record list into the per-day storage payload, e.g. `{ 'hist:2026-12-06': [...] }`. */
export function toStoragePayload(
  records: readonly SessionRecord[],
  prefix = 'hist:',
): Record<string, SessionRecord[]> {
  const payload: Record<string, SessionRecord[]> = {};
  for (const [day, list] of groupByDay(records)) {
    payload[`${prefix}${day}`] = list;
  }
  return payload;
}

/** Storage keys under `prefix` that are no longer represented in a payload. */
export function staleHistoryKeys(
  allKeys: readonly string[],
  payload: Record<string, unknown>,
  prefix = 'hist:',
): string[] {
  return allKeys.filter((k) => k.startsWith(prefix) && !(k in payload));
}

/** Day keys for the last `days` local days, oldest first, ending on `now`'s day. */
export function recentDayKeys(days: number, now: number): string[] {
  const out: string[] = [];
  const base = new Date(now);
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
    out.push(dayKeyOf(d.getTime()));
  }
  return out;
}

export interface DayBucket {
  day: string;
  sessions: number;
  focusMs: number;
}

export function dailyBuckets(records: readonly SessionRecord[], dayKeys: readonly string[]): DayBucket[] {
  const grouped = groupByDay(records);
  return dayKeys.map((day) => {
    const s = summarize(grouped.get(day) ?? [], 'work');
    return { day, sessions: s.sessions, focusMs: s.focusMs };
  });
}

export function todaySummary(records: readonly SessionRecord[], now: number): Summary {
  const day = dayKeyOf(now);
  return summarize(
    records.filter((r) => r.day === day),
    'work',
  );
}

export function monthSummary(records: readonly SessionRecord[], now: number): Summary {
  const d = new Date(now);
  return summarize(
    records.filter((r) => isInMonth(r.day, d.getFullYear(), d.getMonth() + 1)),
    'work',
  );
}

// ---------------------------------------------------------------------------
// Export / import
// ---------------------------------------------------------------------------

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Local timestamp, "2026-12-06 14:03:22". Avoids UTC/local mixing in CSV. */
export function formatLocalTimestamp(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function parseLocalTimestamp(text: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(text.trim());
  if (!m) {
    // Fall back to a plain date, taken as local midnight.
    const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
    if (!d) return null;
    return new Date(Number(d[1]), Number(d[2]) - 1, Number(d[3])).getTime();
  }
  return new Date(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    Number(m[4]),
    Number(m[5]),
    Number(m[6]),
  ).getTime();
}

const CSV_HEADER = ['id', 'type', 'started_at', 'ended_at', 'duration_seconds', 'day'] as const;

export function recordsToCsv(records: readonly SessionRecord[]): string {
  const lines = [CSV_HEADER.join(',')];
  for (const r of [...records].sort((a, b) => a.endedAt - b.endedAt)) {
    lines.push(
      [
        r.id,
        r.type,
        formatLocalTimestamp(r.startedAt),
        formatLocalTimestamp(r.endedAt),
        String(Math.round(r.durationMs / 1000)),
        r.day,
      ]
        .map(csvCell)
        .join(','),
    );
  }
  return `${lines.join('\n')}\n`;
}

/** Quote a CSV cell when needed and neutralize spreadsheet formula injection. */
function csvCell(value: string): string {
  let v = value;
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

/** Split one CSV line, honoring double quotes. */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export interface ImportResult {
  records: SessionRecord[];
  skipped: number;
}

/** Parse a CSV export back into records. Junk rows are skipped, not fatal. */
export function csvToRecords(text: string): ImportResult {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { records: [], skipped: 0 };
  const header = splitCsvLine(lines[0] ?? '').map((h) => h.trim().toLowerCase());
  const idx = {
    id: header.indexOf('id'),
    type: header.indexOf('type'),
    startedAt: header.indexOf('started_at'),
    endedAt: header.indexOf('ended_at'),
    duration: header.indexOf('duration_seconds'),
    day: header.indexOf('day'),
  };
  const hasHeader = idx.id >= 0 && idx.endedAt >= 0 && idx.startedAt >= 0;
  const start = hasHeader ? 1 : 0;

  const rows: SessionRecord[] = [];
  let skipped = 0;
  for (let i = start; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i] ?? '').map((c) => stripFormulaGuard(c.trim()));
    const id = hasHeader ? cells[idx.id] : cells[0];
    const startedText = hasHeader ? cells[idx.startedAt] : cells[2];
    const endedText = hasHeader ? cells[idx.endedAt] : cells[3];
    const durationText = hasHeader ? cells[idx.duration] : cells[4];
    const dayText = hasHeader ? cells[idx.day] : cells[5];

    const startedAt = startedText ? parseLocalTimestamp(startedText) : null;
    const endedAt = endedText ? parseLocalTimestamp(endedText) : null;
    const durationSeconds = Number(durationText);
    if (!id || startedAt === null || endedAt === null) {
      skipped += 1;
      continue;
    }
    const durationMs = Number.isFinite(durationSeconds)
      ? Math.max(0, durationSeconds) * 1000
      : Math.max(0, endedAt - startedAt);
    const day = dayText && /^\d{4}-\d{2}-\d{2}$/.test(dayText) ? dayText : dayKeyOf(endedAt);
    rows.push({ id, type: 'work', startedAt, durationMs, endedAt, day });
  }
  return { records: sanitizeRecords(rows), skipped };
}

function stripFormulaGuard(value: string): string {
  return value.replace(/^'/, '');
}

export interface BackupFile {
  format: 'gazpacho-history';
  version: 1;
  exportedAt: string;
  records: SessionRecord[];
}

export function recordsToJson(records: readonly SessionRecord[], exportedAt: number): string {
  const payload: BackupFile = {
    format: 'gazpacho-history',
    version: 1,
    exportedAt: new Date(exportedAt).toISOString(),
    records: [...records].sort((a, b) => a.endedAt - b.endedAt),
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function jsonToRecords(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { records: [], skipped: 0 };
  }
  const rawRecords =
    parsed && typeof parsed === 'object' && Array.isArray((parsed as BackupFile).records)
      ? (parsed as BackupFile).records
      : Array.isArray(parsed)
        ? parsed
        : [];
  const records = sanitizeRecords(rawRecords);
  return { records, skipped: Math.max(0, rawRecords.length - records.length) };
}

/** Union by id. Existing records win; imported extras are appended. */
export function mergeHistories(
  existing: readonly SessionRecord[],
  incoming: readonly SessionRecord[],
): { records: SessionRecord[]; added: number } {
  const byId = new Map<string, SessionRecord>();
  for (const r of existing) byId.set(r.id, r);
  let added = 0;
  for (const r of incoming) {
    if (byId.has(r.id)) continue;
    byId.set(r.id, r);
    added += 1;
  }
  const records = [...byId.values()].sort((a, b) => a.endedAt - b.endedAt);
  return { records, added };
}

/** "1h 05m" / "25m" / "0m" */
export function formatFocusDuration(ms: number): string {
  const totalMinutes = Math.floor(ms / MINUTE_MS);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h > 0) return `${h}h ${pad(m)}m`;
  return `${m}m`;
}
