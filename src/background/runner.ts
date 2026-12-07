/**
 * Effect runner: the only place that touches chrome.* side effects.
 *
 * Ordering rule (pitfall #2): persist first, then alarms, then badge, then sound and
 * notifications. If the worker is killed mid-way, the stored state is already correct
 * and the next wake-up reconciles from it.
 */

import { reduce } from '../core/timer.js';
import type { Effect, SessionRecord, TimerEvent, TimerState } from '../core/timer.js';
import type { Settings } from '../core/settings.js';
import { badgeColor, badgeText, describeRemaining } from '../core/badge-format.js';
import { todaySummary } from '../core/history.js';
import { messagesFor } from '../core/locale-table.js';
import type { ToOffscreen } from '../shared/messages.js';
import { applyAlarmPlan } from './alarms.js';
import { sendToOffscreen } from './offscreen.js';
import { commit } from './storage.js';

export interface Runtime {
  state: TimerState;
  settings: Settings;
  records: SessionRecord[];
  warning: string | null;
  /** Guards the precise setTimeout so a stale one cannot settle a newer phase. */
  preciseTimer: ReturnType<typeof setTimeout> | null;
  preciseEndTime: number | null;
  /** Whether the offscreen document is currently ticking; avoids spurious wake-ups. */
  ticking: boolean;
}

const NOTIFICATION_ICON = 'icons/icon-128.png';
let activeNotificationIds: string[] = [];

async function renderBadge(state: TimerState, settings: Settings, now: number): Promise<void> {
  const text = badgeText(state, now);
  const color = badgeColor(state);
  await Promise.all([
    chrome.action.setBadgeText({ text }),
    chrome.action.setBadgeBackgroundColor({ color }),
  ]);
  if (text.length > 0) {
    await chrome.action.setBadgeTextColor({ color: '#ffffff' }).catch(() => undefined);
  }

  // The badge only has room for a bare number, so the tooltip carries the full time and
  // which phase it belongs to. Hovering is how a user confirms that "24" is 24 minutes.
  const m = messagesFor(settings.lang);
  const phaseName =
    state.status === 'paused'
      ? m.paused
      : state.phase === 'work'
        ? m.phaseFocus
        : state.phase === 'short'
          ? m.phaseShortBreak
          : m.phaseLongBreak;
  await chrome.action.setTitle({
    title: `${phaseName} · ${describeRemaining(state, now)}`,
  });
}

async function showNotification(title: string, message: string): Promise<void> {
  const id = `gz.${Date.now()}`;
  try {
    await chrome.notifications.create(id, {
      type: 'basic',
      iconUrl: NOTIFICATION_ICON,
      title,
      message,
      priority: 1,
      silent: true, // our own chime already played
    });
    activeNotificationIds.push(id);
    // Keep at most a handful of notifications around.
    if (activeNotificationIds.length > 5) {
      const stale = activeNotificationIds.splice(0, activeNotificationIds.length - 5);
      await Promise.all(stale.map((n) => chrome.notifications.clear(n).catch(() => false)));
    }
  } catch {
    // Notifications can be blocked by policy; never let that break the timer.
  }
}

function armPreciseTimer(rt: Runtime, at: number | null): void {
  if (rt.preciseTimer !== null) {
    clearTimeout(rt.preciseTimer);
    rt.preciseTimer = null;
  }
  rt.preciseEndTime = null;
  if (at === null) return;
  const delay = Math.max(0, at - Date.now());
  rt.preciseEndTime = at;
  rt.preciseTimer = setTimeout(() => {
    // The timer only sharpens the last ~90s; the alarm remains the safety net.
    void enqueue(rt, { type: 'PHASE_END', endTime: at }).catch(() => undefined);
  }, delay);
}

/**
 * serializes all state transitions. Concurrent triggers (popup click + alarm +
 * precise timer) must not interleave read-modify-write.
 */
let chain: Promise<unknown> = Promise.resolve();

export function enqueue(rt: Runtime, event: TimerEvent): Promise<void> {
  const run = chain.then(() => handle(rt, event));
  chain = run.catch(() => undefined);
  return run;
}

async function handle(rt: Runtime, event: TimerEvent): Promise<void> {
  const now = Date.now();
  const result = reduce(rt.state, event, now, rt.settings);

  const changed = result.state !== rt.state;
  const hasSession = Boolean(result.session);
  // A true no-op (illegal transition, or a reconcile that found nothing to change) must
  // touch nothing at all: no write, no side effects.
  if (!changed && !hasSession && result.effects.length === 0) return;

  if (changed) rt.state = result.state;

  // Write only when there is something new to persist. Re-writing on every reconcile would
  // fire storage.onChanged once a minute for no reason, and the popup listens to that.
  if (changed || hasSession) {
    // One write covers both the new state and the completed session, keyed by endTime.
    const persisted = await commit(result.state, result.session, rt.records);
    if (persisted) rt.records = persisted;
  }

  for (const effect of result.effects) {
    await runEffect(rt, effect, result.state);
  }
}

async function runEffect(rt: Runtime, effect: Effect, state: TimerState): Promise<void> {
  switch (effect.type) {
    case 'persist':
      // Already written by handle(); state and history commit together.
      return;

    case 'alarms':
      await applyAlarmPlan(effect.plan);
      armPreciseTimer(rt, effect.plan.preciseAt);
      return;

    case 'badge':
      await renderBadge(state, rt.settings, Date.now());
      return;

    case 'tick': {
      if (!effect.on) {
        // Only tear down if we believe something is playing; this avoids spinning up an
        // offscreen document just to tell it to stop.
        if (!rt.ticking) return;
        rt.ticking = false;
        await sendToOffscreen({ target: 'offscreen', type: 'tickStop' } satisfies ToOffscreen);
        return;
      }
      if (state.endTime === null) return;
      // Re-asserted on every reconcile: this revives the tick if Chrome closed the
      // offscreen document after 30s of silence, and realigns it to the phase clock.
      await sendToOffscreen({
        target: 'offscreen',
        type: 'tickStart',
        volume: rt.settings.tickVolume,
        secondBoundary: state.endTime,
      } satisfies ToOffscreen);
      rt.ticking = true;
      return;
    }

    case 'chime':
      await sendToOffscreen({
        target: 'offscreen',
        type: 'chime',
        chimeId: rt.settings.chimeId,
        volume: 1,
      } satisfies ToOffscreen);
      return;

    case 'notify': {
      // Localize at display time, using the language active right now.
      const m = messagesFor(rt.settings.lang);
      await showNotification(m[effect.titleKey], m[effect.bodyKey]);
      return;
    }
  }
}

/**
 * Re-align everything from the stored state: settle an expired phase, redraw the badge,
 * and re-arm alarms (or clear them when nothing is running).
 */
export async function runReconcile(rt: Runtime): Promise<void> {
  await enqueue(rt, { type: 'RECONCILE' });
}

/** Redraw the badge without touching scheduling. */
export async function renderAll(rt: Runtime): Promise<void> {
  await renderBadge(rt.state, rt.settings, Date.now());
}
