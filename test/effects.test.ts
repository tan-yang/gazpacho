/**
 * Side effects must honour the user's switches. A chime that plays when chimes are off, or a
 * notification when notifications are off, is the kind of bug that makes people uninstall.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type Settings } from '../src/core/settings.js';
import { createIdleState } from '../src/core/timer.js';
import { flush, installFakeChrome, type FakeChrome } from './fake-chrome.js';

let fake: FakeChrome;

const T0 = new Date(2026, 11, 7, 9, 0, 0).getTime();
const MIN = 60_000;

async function freshRunner() {
  vi.resetModules();
  const mod = await import('../src/background/runner.js');
  return mod;
}

function runningRuntime(settings: Settings) {
  return {
    state: {
      ...createIdleState(settings),
      status: 'running' as const,
      endTime: T0,
      startedAt: T0 - 25 * MIN,
      durationMs: 25 * MIN,
    },
    settings,
    records: [] as never[],
    warning: null,
    preciseTimer: null,
    preciseEndTime: null,
    ticking: false,
  };
}

const chimes = () =>
  fake.offscreenMessages.filter((m) => (m as { type: string }).type === 'chime');
const ticks = () =>
  fake.offscreenMessages.filter((m) => (m as { type: string }).type === 'tickStart');

beforeEach(() => {
  fake = installFakeChrome();
  fake.reset();
});

describe('completion honours settings', () => {
  it('plays a chime and notifies when both are on', async () => {
    const { enqueue } = await freshRunner();
    const rt = runningRuntime({ ...DEFAULT_SETTINGS, chimeEnabled: true, notificationsEnabled: true });

    vi.setSystemTime(T0 + 1000);
    await enqueue(rt, { type: 'PHASE_END', endTime: T0 });
    await flush();

    expect(chimes()).toHaveLength(1);
    expect(fake.notifications).toHaveLength(1);
    vi.useRealTimers();
  });

  it('stays silent when chimes are off', async () => {
    const { enqueue } = await freshRunner();
    const rt = runningRuntime({ ...DEFAULT_SETTINGS, chimeEnabled: false });

    vi.setSystemTime(T0 + 1000);
    await enqueue(rt, { type: 'PHASE_END', endTime: T0 });
    await flush();

    expect(chimes()).toHaveLength(0);
    // The offscreen document should not even be created for a silent completion.
    expect(fake.offscreenCreated).toBe(0);
    vi.useRealTimers();
  });

  it('skips the notification when notifications are off', async () => {
    const { enqueue } = await freshRunner();
    const rt = runningRuntime({ ...DEFAULT_SETTINGS, notificationsEnabled: false });

    vi.setSystemTime(T0 + 1000);
    await enqueue(rt, { type: 'PHASE_END', endTime: T0 });
    await flush();

    expect(fake.notifications).toHaveLength(0);
    vi.useRealTimers();
  });

  it('notifies about a long break when the cycle reaches it', async () => {
    const { enqueue } = await freshRunner();
    const rt = runningRuntime({ ...DEFAULT_SETTINGS, longBreakInterval: 1 });

    vi.setSystemTime(T0 + 1000);
    await enqueue(rt, { type: 'PHASE_END', endTime: T0 });
    await flush();

    expect(rt.state.phase).toBe('long');
    const note = fake.notifications[0];
    expect(String(note?.options.message)).toMatch(/long break/i);
    vi.useRealTimers();
  });

  it('localizes the notification in the configured language', async () => {
    const { enqueue } = await freshRunner();
    const rt = runningRuntime({ ...DEFAULT_SETTINGS, longBreakInterval: 1, lang: 'zh_CN' });

    vi.setSystemTime(T0 + 1000);
    await enqueue(rt, { type: 'PHASE_END', endTime: T0 });
    await flush();

    const note = fake.notifications[0];
    expect(String(note?.options.title)).toBe('专注完成');
    expect(String(note?.options.message)).toBe('该长休息了。');
    vi.useRealTimers();
  });
});

describe('start honours the tick switch', () => {
  it('starts the tick when enabled', async () => {
    const { enqueue } = await freshRunner();
    const rt = {
      state: createIdleState(DEFAULT_SETTINGS),
      settings: { ...DEFAULT_SETTINGS, tickEnabled: true },
      records: [] as never[],
      warning: null,
      preciseTimer: null,
      preciseEndTime: null,
      ticking: false,
    };
    await enqueue(rt, { type: 'START' });
    await flush();
    expect(ticks().length).toBeGreaterThan(0);
  });

  it('does not create an audio document when the tick is off', async () => {
    const { enqueue } = await freshRunner();
    const rt = {
      state: createIdleState(DEFAULT_SETTINGS),
      settings: { ...DEFAULT_SETTINGS, tickEnabled: false },
      records: [] as never[],
      warning: null,
      preciseTimer: null,
      preciseEndTime: null,
      ticking: false,
    };
    await enqueue(rt, { type: 'START' });
    await flush();
    expect(ticks()).toHaveLength(0);
    expect(fake.offscreenCreated).toBe(0);
  });

  it('stops the tick on pause', async () => {
    const { enqueue } = await freshRunner();
    const rt = {
      state: createIdleState(DEFAULT_SETTINGS),
      settings: { ...DEFAULT_SETTINGS, tickEnabled: true },
      records: [] as never[],
      warning: null,
      preciseTimer: null,
      preciseEndTime: null,
      ticking: false,
    };
    await enqueue(rt, { type: 'START' });
    await enqueue(rt, { type: 'PAUSE' });
    await flush();
    expect(fake.offscreenMessages.some((m) => (m as { type: string }).type === 'tickStop')).toBe(true);
  });

  it('resuming a tick-enabled timer restarts the tick', async () => {
    const { enqueue } = await freshRunner();
    const rt = {
      state: createIdleState(DEFAULT_SETTINGS),
      settings: { ...DEFAULT_SETTINGS, tickEnabled: true },
      records: [] as never[],
      warning: null,
      preciseTimer: null,
      preciseEndTime: null,
      ticking: false,
    };
    await enqueue(rt, { type: 'START' });
    await enqueue(rt, { type: 'PAUSE' });
    fake.offscreenMessages.length = 0;
    await enqueue(rt, { type: 'RESUME' });
    await flush();
    expect(ticks().length).toBeGreaterThan(0);
    // The tick must be re-anchored to the new end time, not the old one.
    const msg = ticks()[0] as { secondBoundary: number };
    expect(msg.secondBoundary).toBe(rt.state.endTime);
  });
});

describe('repeat protection', () => {
  it('two concurrent finishes produce one session and one chime', async () => {
    const { enqueue } = await freshRunner();
    const rt = runningRuntime({ ...DEFAULT_SETTINGS });

    vi.setSystemTime(T0 + 1000);
    // The phase alarm and the precision timer can land in the same wake-up.
    await Promise.all([
      enqueue(rt, { type: 'PHASE_END', endTime: T0 }),
      enqueue(rt, { type: 'PHASE_END', endTime: T0 }),
    ]);
    await flush();

    const all = Object.entries(fake.local)
      .filter(([k]) => k.startsWith('hist:'))
      .flatMap(([, v]) => v as unknown[]);
    expect(all).toHaveLength(1);
    expect(chimes()).toHaveLength(1);
    vi.useRealTimers();
  });
});
