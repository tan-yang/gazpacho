/**
 * Minimal in-memory `chrome` stand-in. Only the surface the extension actually uses is
 * implemented, and every call is recorded so tests can assert on write ordering.
 */

type Listener = (...args: unknown[]) => void;

interface FakeEvent {
  addListener: (fn: Listener) => void;
  removeListener: (fn: Listener) => void;
  emit: (...args: unknown[]) => void;
  listeners: Listener[];
}

function event(): FakeEvent {
  const listeners: Listener[] = [];
  return {
    listeners,
    addListener(fn) {
      listeners.push(fn);
    },
    removeListener(fn) {
      const i = listeners.indexOf(fn);
      if (i >= 0) listeners.splice(i, 1);
    },
    emit(...args) {
      for (const fn of [...listeners]) fn(...args);
    },
  };
}

export interface FakeChrome {
  chrome: Record<string, unknown>;
  local: Record<string, unknown>;
  sync: Record<string, unknown>;
  log: string[];
  alarms: Map<string, { name: string; scheduledTime: number }>;
  badge: { text: string; color: string };
  notifications: Array<{ id: string; options: Record<string, unknown> }>;
  offscreenMessages: unknown[];
  offscreenCreated: number;
  onChanged: FakeEvent;
  reset: () => void;
}

export function installFakeChrome(): FakeChrome {
  const local: Record<string, unknown> = {};
  const sync: Record<string, unknown> = {};
  const log: string[] = [];
  const alarms = new Map<string, { name: string; scheduledTime: number }>();
  const badge = { text: '', color: '' };
  const notifications: Array<{ id: string; options: Record<string, unknown> }> = [];
  const offscreenMessages: unknown[] = [];
  const onChanged = event();

  function storageArea(backing: Record<string, unknown>, area: 'local' | 'sync') {
    return {
      get: async (keys?: string | string[] | Record<string, unknown> | null) => {
        if (keys === null || keys === undefined) return { ...backing };
        if (typeof keys === 'string') {
          return keys in backing ? { [keys]: backing[keys] } : {};
        }
        if (Array.isArray(keys)) {
          const out: Record<string, unknown> = {};
          for (const k of keys) if (k in backing) out[k] = backing[k];
          return out;
        }
        const out: Record<string, unknown> = {};
        for (const [k, fallback] of Object.entries(keys)) {
          out[k] = k in backing ? backing[k] : fallback;
        }
        return out;
      },
      set: async (items: Record<string, unknown>) => {
        log.push(`set:${area}:${Object.keys(items).sort().join('+')}`);
        const changes: Record<string, { oldValue: unknown; newValue: unknown }> = {};
        for (const [k, v] of Object.entries(items)) {
          changes[k] = { oldValue: backing[k], newValue: v };
        }
        Object.assign(backing, items);
        onChanged.emit(changes, area);
      },
      remove: async (keys: string | string[]) => {
        const list = Array.isArray(keys) ? keys : [keys];
        log.push(`remove:${area}:${list.join('+')}`);
        const changes: Record<string, { oldValue: unknown; newValue: unknown }> = {};
        for (const k of list) {
          changes[k] = { oldValue: backing[k], newValue: undefined };
          delete backing[k];
        }
        onChanged.emit(changes, area);
      },
      clear: async () => {
        for (const k of Object.keys(backing)) delete backing[k];
      },
    };
  }

  const fake: FakeChrome = {
    chrome: {},
    local,
    sync,
    log,
    alarms,
    badge,
    notifications,
    offscreenMessages,
    offscreenCreated: 0,
    onChanged,
    reset() {
      for (const k of Object.keys(local)) delete local[k];
      for (const k of Object.keys(sync)) delete sync[k];
      log.length = 0;
      alarms.clear();
      notifications.length = 0;
      offscreenMessages.length = 0;
      onChanged.listeners.length = 0;
      fake.offscreenCreated = 0;
      badge.text = '';
      badge.color = '';
    },
  };

  const chrome = {
    storage: {
      local: storageArea(local, 'local'),
      sync: storageArea(sync, 'sync'),
      onChanged,
    },
    alarms: {
      create: async (
        name: string,
        info: { when?: number; delayInMinutes?: number; periodInMinutes?: number },
      ) => {
        const when = info.when ?? Date.now() + (info.delayInMinutes ?? 0) * 60_000;
        alarms.set(name, { name, scheduledTime: when });
      },
      get: async (name: string) => alarms.get(name),
      getAll: async () => [...alarms.values()],
      clear: async (name: string) => alarms.delete(name),
      clearAll: async () => {
        alarms.clear();
      },
      onAlarm: event(),
    },
    action: {
      setBadgeText: async ({ text }: { text: string }) => {
        badge.text = text;
      },
      setBadgeBackgroundColor: async ({ color }: { color: string }) => {
        badge.color = color;
      },
      setBadgeTextColor: async () => undefined,
      setTitle: async () => undefined,
    },
    notifications: {
      create: async (id: string, options: Record<string, unknown>) => {
        notifications.push({ id, options });
        return id;
      },
      clear: async () => true,
      onClicked: event(),
    },
    offscreen: {
      createDocument: async () => {
        fake.offscreenCreated += 1;
      },
      closeDocument: async () => undefined,
      Reason: { AUDIO_PLAYBACK: 'AUDIO_PLAYBACK' },
    },
    runtime: {
      getURL: (p: string) => `chrome-extension://fake/${p}`,
      getContexts: async () => [],
      ContextType: { OFFSCREEN_DOCUMENT: 'OFFSCREEN_DOCUMENT' },
      sendMessage: async (msg: unknown) => {
        offscreenMessages.push(msg);
      },
      getManifest: () => ({ version: '1.0.0' }),
      onMessage: event(),
      onInstalled: event(),
      onStartup: event(),
      onSuspend: event(),
    },
    commands: { onCommand: event() },
  };

  fake.chrome = chrome;
  (globalThis as unknown as { chrome: unknown }).chrome = chrome;
  return fake;
}

/** Flush pending microtasks (fake chrome promises resolve synchronously in order). */
export async function flush(times = 8): Promise<void> {
  for (let i = 0; i < times; i += 1) await Promise.resolve();
}
