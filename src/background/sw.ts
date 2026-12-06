/**
 * Service worker entry point.
 *
 * Every listener is registered synchronously at module top level. That is mandatory in
 * MV3: a worker woken by an event must register its handler during the initial
 * evaluation, before any await. All work then goes through the `ready` gate, so no entry
 * point can act on default state and wipe a live timer (pitfall #7).
 *
 * Scheduling uses exactly two alarms:
 *  - `gz.phase`  fires at endTime and settles the phase.
 *  - `gz.badge`  is a one-shot chain at each minute boundary; it also wakes the worker
 *                inside the final 90 seconds, which is when the precise timer gets armed.
 *
 * Every reconcile re-reads the stored state first. In-memory state is a cache, storage is
 * the truth; that way nothing can drift if storage is written by another context.
 */

import { createIdleState, type TimerState } from '../core/timer.js';
import { phaseDurationMs, sanitizeSettings, type Settings } from '../core/settings.js';
import { todaySummary } from '../core/history.js';
import { BADGE_ALARM, PHASE_ALARM } from './alarms.js';
import { enqueue, renderAll, runReconcile, type Runtime } from './runner.js';
import { commit, loadAll, readHistory, SETTINGS_KEY, SETTINGS_MIRROR_KEY, TIMER_KEY } from './storage.js';
import { sendToOffscreen } from './offscreen.js';
import type { PopupCommand, StateSnapshot, ToBackground } from '../shared/messages.js';

let runtime: Runtime | null = null;
let readyPromise: Promise<Runtime> | null = null;

/** A stored timer must carry the field its status depends on. */
function needsRepair(state: TimerState): boolean {
  if (state.status === 'running') {
    return typeof state.endTime !== 'number' || !Number.isFinite(state.endTime);
  }
  if (state.status === 'paused') {
    const r = state.remainingMs;
    return typeof r !== 'number' || !Number.isFinite(r) || r <= 0 || r > state.durationMs;
  }
  return false;
}

function repaired(state: TimerState, settings: Settings): TimerState {
  // Keep the phase and the cycle count; rebuild the timing fields from settings.
  return {
    v: 1,
    status: 'idle',
    phase: state.phase,
    durationMs: phaseDurationMs(settings, state.phase),
    endTime: null,
    remainingMs: null,
    startedAt: null,
    doneInCycle: state.doneInCycle,
  };
}

async function boot(): Promise<Runtime> {
  const loaded = await loadAll();
  const settings = sanitizeSettings(loaded.settings);
  let state = loaded.state;

  if (state === null) {
    state = createIdleState(settings);
    await commit(state, undefined, loaded.records);
  } else if (needsRepair(state)) {
    state = repaired(state, settings);
    await commit(state, undefined, loaded.records);
  }

  const rt: Runtime = {
    state,
    settings,
    records: loaded.records,
    warning: loaded.warning,
    preciseTimer: null,
    preciseEndTime: null,
    ticking: false,
  };
  runtime = rt;
  return rt;
}

/** The ready gate: every entry point awaits this before touching state. */
function ready(): Promise<Runtime> {
  if (!readyPromise) readyPromise = boot();
  return readyPromise;
}

/**
 * Refresh the in-memory cache from storage. Cheaper than it looks and it removes an
 * entire class of bugs where memory and storage disagree (external edit, import, repair).
 */
async function reload(rt: Runtime): Promise<void> {
  const raw = await chrome.storage.local.get(TIMER_KEY);
  const stored = raw[TIMER_KEY];
  if (stored && !needsRepair(stored as TimerState)) {
    rt.state = stored as TimerState;
  }
  rt.records = await readHistory();
}

async function snapshot(rt: Runtime): Promise<StateSnapshot> {
  const now = Date.now();
  return {
    state: rt.state,
    settings: rt.settings,
    now,
    todaySessions: todaySummary(rt.records, now).sessions,
    cycle: { doneInCycle: rt.state.doneInCycle, longBreakInterval: rt.settings.longBreakInterval },
    storageWarning: rt.warning,
  };
}

async function handleCommand(rt: Runtime, command: PopupCommand): Promise<void> {
  const types = {
    toggle: 'TOGGLE',
    start: 'START',
    pause: 'PAUSE',
    resume: 'RESUME',
    reset: 'RESET',
    skip: 'SKIP',
  } as const;
  await enqueue(rt, { type: types[command] });
  await renderAll(rt);
}

/** Startup/reconcile path: re-read truth, settle anything expired, redraw. */
async function bootReconcile(rt: Runtime): Promise<void> {
  await reload(rt);
  await runReconcile(rt);
  await renderAll(rt);
}

chrome.alarms.onAlarm.addListener((alarm) => {
  void (async () => {
    const rt = await ready();
    if (alarm.name === PHASE_ALARM) {
      // Settle by the stored endTime. A stale alarm is rejected inside reduce().
      await reload(rt);
      await enqueue(rt, { type: 'PHASE_END', endTime: rt.state.endTime ?? null });
      await renderAll(rt);
      return;
    }
    if (alarm.name === BADGE_ALARM) {
      // Redraw, and let RECONCILE re-arm the next boundary from the wall clock. This is
      // also what arms the sub-second precision timer inside the final 90 seconds.
      await reload(rt);
      await enqueue(rt, { type: 'RECONCILE' });
      await renderAll(rt);
    }
  })();
});

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

chrome.runtime.onInstalled.addListener(() => {
  void (async () => {
    const rt = await ready();
    await bootReconcile(rt);
  })();
});

chrome.runtime.onStartup.addListener(() => {
  void (async () => {
    const rt = await ready();
    await bootReconcile(rt);
  })();
});

// The worker is also woken by plain events (messages, alarms) without a lifecycle
// event; reconcile the first time it comes up.
void (async () => {
  const rt = await ready();
  await bootReconcile(rt);
})();

// ---------------------------------------------------------------------------
// Alarms
// ---------------------------------------------------------------------------

chrome.alarms.onAlarm.addListener((alarm) => {
  void (async () => {
    const rt = await ready();
    if (alarm.name === PHASE_ALARM) {
      // Settle by the stored endTime. A stale alarm is rejected inside reduce().
      await reload(rt);
      await enqueue(rt, { type: 'PHASE_END', endTime: rt.state.endTime ?? null });
      await renderAll(rt);
      return;
    }
    if (alarm.name === BADGE_ALARM) {
      // Redraw, and let RECONCILE re-arm the next boundary from the wall clock. This is
      // also what arms the sub-second precision timer inside the final 90 seconds.
      await reload(rt);
      await enqueue(rt, { type: 'RECONCILE' });
      await renderAll(rt);
    }
  })();
});

// ---------------------------------------------------------------------------
// Messages from popup / options
// ---------------------------------------------------------------------------

chrome.runtime.onMessage.addListener(
  (message: unknown, sender, sendResponse: (value: unknown) => void) => {
    if (!message || typeof message !== 'object') return false;
    const msg = message as ToBackground;
    if (msg.target !== 'background') return false;
    // Never treat the offscreen document's own traffic as a command.
    if (sender.url?.endsWith('offscreen.html')) return false;

    void (async () => {
      const rt = await ready();
      switch (msg.type) {
        case 'command':
          // Commands act on live state; re-read first so a concurrent writer cannot be lost.
          await reload(rt);
          await handleCommand(rt, msg.command);
          sendResponse(await snapshot(rt));
          return;
        case 'getState':
          await bootReconcile(rt);
          sendResponse(await snapshot(rt));
          return;
        case 'settingsChanged': {
          const raw = await chrome.storage.sync.get(SETTINGS_KEY);
          const fresh = sanitizeSettings(raw[SETTINGS_KEY]);
          rt.settings = fresh;
          await chrome.storage.local.set({ [SETTINGS_MIRROR_KEY]: fresh });
          await enqueue(rt, { type: 'SETTINGS_CHANGED', settings: fresh });
          await renderAll(rt);
          sendResponse(await snapshot(rt));
          return;
        }
        case 'previewChime': {
          const chimeId = msg.chimeId ?? rt.settings.chimeId;
          await sendToOffscreen({
            target: 'offscreen',
            type: 'chime',
            chimeId,
            volume: 1,
          });
          sendResponse(true);
          return;
        }
      }
    })().catch(() => {
      sendResponse(null);
    });

    return true; // keep the channel open for the async response
  },
);

// ---------------------------------------------------------------------------
// Keyboard shortcuts
// ---------------------------------------------------------------------------

chrome.commands.onCommand.addListener((command) => {
  void (async () => {
    const rt = await ready();
    await reload(rt);
    switch (command) {
      case 'toggle-timer':
        await enqueue(rt, { type: 'TOGGLE' });
        break;
      case 'reset-timer':
        await enqueue(rt, { type: 'RESET' });
        break;
      case 'skip-phase':
        await enqueue(rt, { type: 'SKIP' });
        break;
      default:
        return;
    }
    await renderAll(rt);
  })();
});

// ---------------------------------------------------------------------------
// Settings synced from another device
// ---------------------------------------------------------------------------

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync') return;
  const change = changes[SETTINGS_KEY];
  if (!change) return;
  void (async () => {
    const rt = await ready();
    const fresh = sanitizeSettings(change.newValue);
    rt.settings = fresh;
    // Keep the local mirror in step so a cold start reads the same values.
    await chrome.storage.local.set({ [SETTINGS_MIRROR_KEY]: fresh });
    await enqueue(rt, { type: 'SETTINGS_CHANGED', settings: fresh });
    await renderAll(rt);
  })();
});

// Clicking a notification dismisses it.
chrome.notifications.onClicked.addListener((id) => {
  if (id.startsWith('gz.')) void chrome.notifications.clear(id);
});

// Exported for tests / debugging only.
export { runtime, snapshot, TIMER_KEY };
