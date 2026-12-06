import { describe, expect, it } from 'vitest';
import {
  csvToRecords,
  dailyBuckets,
  formatFocusDuration,
  groupByDay,
  isInMonth,
  jsonToRecords,
  mergeHistories,
  mergeRecord,
  monthSummary,
  recentDayKeys,
  recordsToCsv,
  recordsToJson,
  sanitizeRecords,
  summarize,
  todaySummary,
  type SessionRecord,
} from '../src/core/history.js';
import type { SessionRecord as TimerSession } from '../src/core/timer.js';

function makeRecord(over: Partial<SessionRecord> = {}): SessionRecord {
  const endedAt = over.endedAt ?? new Date(2026, 11, 6, 10, 0, 0).getTime();
  return {
    id: String(endedAt),
    type: 'work',
    startedAt: endedAt - 25 * 60_000,
    durationMs: 25 * 60_000,
    endedAt,
    day: '2026-12-06',
    ...over,
  };
}

describe('sanitizeRecords', () => {
  it('returns [] for anything that is not an array', () => {
    expect(sanitizeRecords(null)).toEqual([]);
    expect(sanitizeRecords('{}')).toEqual([]);
    expect(sanitizeRecords({ records: [] })).toEqual([]);
  });

  it('drops malformed entries but keeps valid ones', () => {
    const good = makeRecord();
    const out = sanitizeRecords([
      good,
      null,
      { id: 'x' },
      { ...good, id: 'bad-day', day: '2026/12/06' },
      { ...good, id: 'nan', endedAt: Number.NaN },
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]).toEqual(good);
  });

  it('dedupes by id keeping the first', () => {
    const a = makeRecord({ durationMs: 25 * 60_000 });
    const b = makeRecord({ durationMs: 10 * 60_000 });
    expect(sanitizeRecords([a, b])).toEqual([a]);
  });

  it('accepts the record shape the timer produces', () => {
    const r: TimerSession = makeRecord();
    expect(sanitizeRecords([r])).toHaveLength(1);
  });
});

describe('mergeRecord', () => {
  it('is idempotent on id', () => {
    const r = makeRecord();
    const once = mergeRecord([], r);
    const twice = mergeRecord(once, r);
    expect(once).toHaveLength(1);
    expect(twice).toBe(once);
  });

  it('keeps two real sessions in the same minute', () => {
    // Same wall-clock minute, different end times/ids: both must survive.
    const a = makeRecord({ endedAt: new Date(2026, 11, 6, 10, 0, 10).getTime() });
    const b = makeRecord({ endedAt: new Date(2026, 11, 6, 10, 0, 50).getTime() });
    const merged = mergeRecord(mergeRecord([], a), b);
    expect(merged).toHaveLength(2);
  });
});

describe('statistics', () => {
  const dec6 = new Date(2026, 11, 6, 12, 0, 0).getTime();
  const records: SessionRecord[] = [
    makeRecord({ id: '1', endedAt: new Date(2026, 11, 6, 9, 0, 0).getTime(), day: '2026-12-06' }),
    makeRecord({ id: '2', endedAt: new Date(2026, 11, 6, 10, 0, 0).getTime(), day: '2026-12-06' }),
    makeRecord({ id: '3', endedAt: new Date(2026, 11, 5, 10, 0, 0).getTime(), day: '2026-12-05' }),
  ];

  it('summarizes work sessions and focus time', () => {
    expect(summarize(records, 'work')).toEqual({ sessions: 3, focusMs: 75 * 60_000 });
  });

  it('today counts only today', () => {
    expect(todaySummary(records, dec6)).toEqual({ sessions: 2, focusMs: 50 * 60_000 });
  });

  it('groups by day key', () => {
    const grouped = groupByDay(records);
    expect(grouped.get('2026-12-06')).toHaveLength(2);
    expect(grouped.get('2026-12-05')).toHaveLength(1);
  });

  it('builds recent day buckets oldest first', () => {
    const keys = recentDayKeys(3, dec6);
    expect(keys).toEqual(['2026-12-04', '2026-12-05', '2026-12-06']);
    const buckets = dailyBuckets(records, keys);
    expect(buckets.map((b) => b.sessions)).toEqual([0, 1, 2]);
  });

  it('crosses month and year boundaries when building recent days', () => {
    const jan1 = new Date(2027, 0, 1, 9, 0, 0).getTime();
    expect(recentDayKeys(2, jan1)).toEqual(['2026-12-31', '2027-01-01']);
  });

  it('month stat does not mix years', () => {
    const march2024 = new Date(2024, 2, 15, 10, 0, 0).getTime();
    const march2026 = new Date(2026, 2, 15, 10, 0, 0).getTime();
    const list = [
      makeRecord({ id: 'old', endedAt: march2024, day: '2024-03-15' }),
      makeRecord({ id: 'new', endedAt: march2026, day: '2026-03-15' }),
    ];
    expect(monthSummary(list, march2026).sessions).toBe(1);
    expect(isInMonth('2024-03-15', 2026, 3)).toBe(false);
  });
});

describe('focus duration formatting', () => {
  it('formats hours and minutes', () => {
    expect(formatFocusDuration(0)).toBe('0m');
    expect(formatFocusDuration(25 * 60_000)).toBe('25m');
    expect(formatFocusDuration(65 * 60_000)).toBe('1h 05m');
    expect(formatFocusDuration(120 * 60_000)).toBe('2h 00m');
  });
});

describe('CSV export / import', () => {
  it('round-trips records', () => {
    const records = [makeRecord({ id: 'a' }), makeRecord({ id: 'b', endedAt: new Date(2026, 11, 7, 8, 0, 0).getTime() })];
    const csv = recordsToCsv(records);
    const back = csvToRecords(csv);
    expect(back.skipped).toBe(0);
    expect(back.records).toHaveLength(2);
    expect(back.records.map((r) => r.id).sort()).toEqual(['a', 'b']);
    expect(back.records[0]?.durationMs).toBe(25 * 60_000);
  });

  it('uses local time in both date columns', () => {
    const csv = recordsToCsv([makeRecord()]);
    expect(csv).toContain('2026-12-06 10:00:00');
    expect(csv).not.toContain('Z');
  });

  it('warns the user before the formula-injection guard breaks an id', () => {
    const csv = recordsToCsv([makeRecord({ id: '=cmd' })]);
    expect(csv).toContain("'=cmd");
    // and the guard is stripped again on import
    expect(csvToRecords(csv).records[0]?.id).toBe('=cmd');
  });

  it('skips junk rows without failing the import', () => {
    const csv = `${recordsToCsv([makeRecord()])}not,a,row\n,,\n`;
    const back = csvToRecords(csv);
    expect(back.records).toHaveLength(1);
    expect(back.skipped).toBe(2);
  });

  it('handles quoted cells', () => {
    const csv = 'id,type,started_at,ended_at,duration_seconds,day\n"a,b",work,2026-12-06 09:35:00,2026-12-06 10:00:00,1500,2026-12-06\n';
    const back = csvToRecords(csv);
    expect(back.records[0]?.id).toBe('a,b');
  });
});

describe('JSON export / import', () => {
  it('round-trips records', () => {
    const records = [makeRecord({ id: 'a' })];
    const json = recordsToJson(records, new Date(2026, 11, 6, 12).getTime());
    const parsed = JSON.parse(json);
    expect(parsed.format).toBe('gazpacho-history');
    const back = jsonToRecords(json);
    expect(back.records).toEqual(records);
  });

  it('returns nothing for invalid JSON instead of throwing', () => {
    expect(jsonToRecords('{oops')).toEqual({ records: [], skipped: 0 });
  });

  it('accepts a bare array', () => {
    const json = JSON.stringify([makeRecord()]);
    expect(jsonToRecords(json).records).toHaveLength(1);
  });

  it('reports how many records were dropped', () => {
    const json = JSON.stringify({ records: [makeRecord(), { id: 'x' }] });
    expect(jsonToRecords(json).skipped).toBe(1);
  });
});

describe('mergeHistories', () => {
  it('unions without duplicating', () => {
    const a = makeRecord({ id: 'a' });
    const b = makeRecord({ id: 'b' });
    expect(mergeHistories([a], [a, b]).added).toBe(1);
    expect(mergeHistories([a], [a, b]).records).toHaveLength(2);
  });

  it('importing the same file twice does not double the count', () => {
    const existing = [makeRecord({ id: 'a' })];
    const incoming = [makeRecord({ id: 'a' }), makeRecord({ id: 'b' })];
    const once = mergeHistories(existing, incoming);
    const twice = mergeHistories(once.records, incoming);
    expect(once.added).toBe(1);
    expect(twice.added).toBe(0);
    expect(twice.records).toHaveLength(2);
  });
});
