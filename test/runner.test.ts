/**
 * Integration tests for the background runner: real storage layer, real pure core,
 * fake chrome API. Covers the two "life or death" behaviours from the spec:
 * paused timers surviving a worker restart, and completion being written exactly once.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/core/settings.js';
import { createIdleState } from '../src/core/timer.js';
import { flush, installFakeChrome, type FakeChrome } from './fake-chrome.js';

let fake: FakeChrome;

const T0 = new Date(2026, 11, 6, 9, 0, 0).getTime();
const MIN = 60_000;

async function freshRunner() {
  vi.resetModules();
  const mod = await import('../src/background/runner.js');
  const storage = await import('../src/background/storage.js');
  return { ...mod, ...storage };
}

function makeRuntime(state: ReturnType<typeof createIdleState>, records: unknown[] = []) {
  return {
    state,
    settings: { ...DEFAULT_SETTINGS },
    records: records as never[],
    warning: null,
    preciseTimer: null,
    preciseEndTime: null,
    ticking: false,
  };
}

beforeEach(() => {
  fake = installFakeChrome();
  fake.reset();
  vi.useRealTimers();
});

describe('runner: lifecycle', () => {
  it('start writes state and arms both alarms', async () => {
    const { enqueue } = await freshRunner();
    const rt = makeRuntime(createIdleState({ ...DEFAULT_SETTINGS }));

    await enqueue(rt, { type: 'START' });

    expect(rt.state.status).toBe('running');
    expect(fake.local.timer).toMatchObject({ status: 'running' });
    expect(fake.alarms.has('gz.phase')).toBe(true);
    expect(fake.alarms.has('gz.badge')).toBe(true);
    expect(fake.badge.text).toMatch(/^\d{1,2}$/);
  });

  it('pause clears alarms and stores the remainder', async () => {
    const { enqueue } = await freshRunner();
    const rt = makeRuntime(createIdleState({ ...DEFAULT_SETTINGS }));
    await enqueue(rt, { type: 'START' });
    await enqueue(rt, { type: 'PAUSE' });

    expect(rt.state.status).toBe('paused');
    expect(fake.alarms.has('gz.phase')).toBe(false);
    expect(fake.alarms.has('gz.badge')).toBe(false);
    expect(fake.badge.text).toBe('||');
    const stored = fake.local.timer as { status: string; remainingMs: number };
    expect(stored.status).toBe('paused');
    expect(stored.remainingMs).toBeGreaterThan(24 * MIN);
  });

  it('an illegal transition writes nothing at all', async () => {
    const { enqueue } = await freshRunner();
    const rt = makeRuntime(createIdleState({ ...DEFAULT_SETTINGS }));
    fake.log.length = 0;

    await enqueue(rt, { type: 'PAUSE' }); // idle -> pause is illegal
    await enqueue(rt, { type: 'RESUME' }); // idle -> resume is illegal

    expect(fake.log).toEqual([]);
    expect(rt.state.status).toBe('idle');
  });
});

describe('runner: completion', () => {
  it('writes state and history in a single storage call', async () => {
    const { enqueue } = await freshRunner();
    const start = T0 + 1000;
    const rt = makeRuntime({
      ...createIdleState({ ...DEFAULT_SETTINGS }),
      status: 'running',
      endTime: start,
      startedAt: start - 25 * MIN,
    });
    fake.log.length = 0;

    // The wall clock has passed the end time.
    const realNow = Date.now;
    vi.setSystemTime(start + 5000);
    await enqueue(rt, { type: 'PHASE_END', endTime: start });

    const writes = fake.log.filter((l) => l.startsWith('set:'));
    expect(writes).toHaveLength(1);
    expect(writes[0]).toContain('timer');
    expect(writes[0]).toContain('hist:');

    expect(rt.state.phase).toBe('short');
    expect(fake.notifications.length).toBeGreaterThan(0);
    vi.setSystemTime(realNow());
  });

  it('a duplicate PHASE_END never records the same session twice', async () => {
    const { enqueue } = await freshRunner();
    const endTime = T0;
    const rt = makeRuntime({
      ...createIdleState({ ...DEFAULT_SETTINGS }),
      status: 'running',
      endTime,
      startedAt: endTime - 25 * MIN,
    });

    const realNow = Date.now;
    vi.setSystemTime(endTime + 1000);
    await enqueue(rt, { type: 'PHASE_END', endTime });
    // The precise timer fires right after the alarm; the second call must be a no-op.
    await enqueue(rt, { type: 'PHASE_END', endTime });

    const records = Object.entries(fake.local).filter(([k]) => k.startsWith('hist:'));
    const all = records.flatMap(([, v]) => v as unknown[]);
    expect(all).toHaveLength(1);
    vi.setSystemTime(realNow());
  });

  it('two genuine sessions in the same minute are both kept', async () => {
    const { enqueue } = await freshRunner();
    const a = new Date(2026, 11, 6, 10, 0, 20).getTime();
    const b = new Date(2026, 11, 6, 10, 0, 55).getTime();

    const rt = makeRuntime({
      ...createIdleState({ ...DEFAULT_SETTINGS }),
      status: 'running',
      endTime: a,
      startedAt: a - 25 * MIN,
    });
    const realNow = Date.now;
    // Both completions happen while the clock sits inside the same minute.
    vi.setSystemTime(new Date(2026, 11, 6, 10, 1, 0).getTime());
    await enqueue(rt, { type: 'PHASE_END', endTime: a });
    await enqueue(rt, { type: 'START' });
    // Force a second phase ending at b by rewriting the runtime state.
    rt.state = { ...rt.state, status: 'running', endTime: b, startedAt: b - 25 * MIN, durationMs: 25 * MIN, phase: 'work' };
    await enqueue(rt, { type: 'PHASE_END', endTime: b });

    const all = Object.entries(fake.local)
      .filter(([k]) => k.startsWith('hist:'))
      .flatMap(([, v]) => v as unknown[]);
    expect(all).toHaveLength(2);
    vi.setSystemTime(realNow());
  });

  it('a stale alarm from an earlier phase is ignored', async () => {
    const { enqueue } = await freshRunner();
    const rt = makeRuntime({
      ...createIdleState({ ...DEFAULT_SETTINGS }),
      status: 'running',
      endTime: T0 + 25 * MIN,
      startedAt: T0,
    });
    const before = rt.state;

    const realNow = Date.now;
    vi.setSystemTime(T0 + 30 * MIN);
    await enqueue(rt, { type: 'PHASE_END', endTime: T0 }); // wrong end time

    expect(rt.state).toBe(before);
    vi.setSystemTime(realNow());
  });
});

describe('runner: reconcile after sleep', () => {
  it('settles a long-expired phase using the stored end time', async () => {
    const { enqueue } = await freshRunner();
    const endTime = T0;
    const rt = makeRuntime({
      ...createIdleState({ ...DEFAULT_SETTINGS }),
      status: 'running',
      endTime,
      startedAt: endTime - 25 * MIN,
    });

    const realNow = Date.now;
    // Laptop lid closed for 3 hours; the phase ended 3 hours ago.
    vi.setSystemTime(endTime + 3 * 60 * MIN);
    await enqueue(rt, { type: 'RECONCILE' });

    const session = Object.entries(fake.local)
      .filter(([k]) => k.startsWith('hist:'))
      .flatMap(([, v]) => v as { durationMs: number; endedAt: number }[])[0];
    expect(session?.endedAt).toBe(endTime);
    // Sleep time is not counted as focus: the recorded duration is the planned length.
    expect(session?.durationMs).toBe(25 * MIN);
    expect(rt.state.status).toBe('idle');
    vi.setSystemTime(realNow());
  });

  it('does not settle a phase that is still running', async () => {
    const { enqueue } = await freshRunner();
    const rt = makeRuntime({
      ...createIdleState({ ...DEFAULT_SETTINGS }),
      status: 'running',
      endTime: Date.now() + 10 * MIN,
      startedAt: Date.now(),
    });
    const before = rt.state;

    await enqueue(rt, { type: 'RECONCILE' });

    expect(rt.state).toBe(before);
  });

  it('reconcile does not rewrite storage when nothing changed', async () => {
    const { enqueue } = await freshRunner();
    const rt = makeRuntime({
      ...createIdleState({ ...DEFAULT_SETTINGS }),
      status: 'running',
      endTime: Date.now() + 10 * MIN,
      startedAt: Date.now(),
    });
    fake.log.length = 0;

    await enqueue(rt, { type: 'RECONCILE' });
    await enqueue(rt, { type: 'RECONCILE' });

    // A write here would fire storage.onChanged once a minute for nothing, and the popup
    // listens to that event, so it would re-request state in a loop.
    expect(fake.log.filter((l) => l.startsWith('set:'))).toEqual([]);
    expect(fake.badge.text).toMatch(/^\d{1,2}$/);
  });
});

describe('runner: storage restart', () => {
  it('a paused timer survives a worker restart with the same remainder', async () => {
    const { enqueue } = await freshRunner();
    const rt = makeRuntime(createIdleState({ ...DEFAULT_SETTINGS }));
    await enqueue(rt, { type: 'START' });
    await enqueue(rt, { type: 'PAUSE' });
    const pausedRemaining = (fake.local.timer as { remainingMs: number }).remainingMs;

    // Simulate the worker dying and coming back with a brand new module instance.
    const second = await freshRunner();
    const loaded = await second.loadAll();
    expect(loaded.state?.status).toBe('paused');
    expect(loaded.state?.remainingMs).toBe(pausedRemaining);

    const rt2 = makeRuntime(loaded.state!);
    await second.enqueue(rt2, { type: 'RESUME' });
    expect(rt2.state.status).toBe('running');
    expect(rt2.state.remainingMs).toBeNull();
  });

  it('corrupt timer state is quarantined, not silently dropped', async () => {
    fake.local.timer = { status: 'running', v: 1 }; // missing endTime and friends
    const { loadAll } = await freshRunner();

    const loaded = await loadAll();
    expect(loaded.state).toBeNull();
    expect(loaded.warning).toContain('set aside');
    const quarantineKeys = Object.keys(fake.local).filter((k) => k.startsWith('corrupt:timer'));
    expect(quarantineKeys).toHaveLength(1);
    expect(fake.local.timer).toBeUndefined();
  });

  it('a corrupt history day is quarantined while other days survive', async () => {
    fake.local['hist:2026-12-05'] = [
      {
        id: '1',
        type: 'work',
        startedAt: T0 - 25 * MIN,
        durationMs: 25 * MIN,
        endedAt: T0,
        day: '2026-12-05',
      },
    ];
    fake.local['hist:2026-12-06'] = 'this should be an array';

    const { loadAll } = await freshRunner();
    const loaded = await loadAll();

    expect(loaded.records).toHaveLength(1);
    expect(loaded.warning).toContain('2026-12-06');
    expect(Object.keys(fake.local).some((k) => k.startsWith('corrupt:hist:2026-12-06'))).toBe(true);
    expect(fake.local['hist:2026-12-05']).toBeDefined();
  });
});

describe('runner: sound', () => {
  it('starting with tick enabled asks the offscreen document to tick', async () => {
    const { enqueue } = await freshRunner();
    const rt = makeRuntime(createIdleState({ ...DEFAULT_SETTINGS }));
    rt.settings = { ...DEFAULT_SETTINGS, tickEnabled: true };

    await enqueue(rt, { type: 'START' });
    await flush();

    const tick = fake.offscreenMessages.find(
      (m) => (m as { type: string }).type === 'tickStart',
    );
    expect(tick).toBeDefined();
    expect(fake.offscreenCreated).toBeGreaterThan(0);
  });

  it('does not create an offscreen document when nothing is playing', async () => {
    const { enqueue } = await freshRunner();
    const rt = makeRuntime(createIdleState({ ...DEFAULT_SETTINGS }));
    await enqueue(rt, { type: 'PAUSE' }); // illegal, so no effects
    expect(fake.offscreenCreated).toBe(0);
  });

  it('completing a phase plays a chime', async () => {
    const { enqueue } = await freshRunner();
    const endTime = T0;
    const rt = makeRuntime({
      ...createIdleState({ ...DEFAULT_SETTINGS }),
      status: 'running',
      endTime,
      startedAt: endTime - 25 * MIN,
    });
    const realNow = Date.now;
    vi.setSystemTime(endTime + 1000);
    await enqueue(rt, { type: 'PHASE_END', endTime });
    await flush();

    expect(
      fake.offscreenMessages.some((m) => (m as { type: string }).type === 'chime'),
    ).toBe(true);
    vi.setSystemTime(realNow());
  });
});
