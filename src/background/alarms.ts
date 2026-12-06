/**
 * Alarm scheduling.
 *
 * Two one-shot alarms, never a repeating one:
 *  - PHASE_ALARM: fires at `endTime`. This is what wakes the service worker after
 *    Chrome suspended it, so the phase is settled on time.
 *  - BADGE_ALARM: fires at the exact moment the toolbar digit changes. Re-armed in a
 *    chain from the wall clock each time, because Chrome reschedules repeating alarms
 *    from "now" after a device sleep, which would drift away from the countdown.
 *
 * A repeating BADGE alarm would also fire while paused/idle; one-shot chains simply
 * stop when there is nothing to display.
 */

import type { AlarmPlan } from '../core/timer.js';

export const PHASE_ALARM = 'gz.phase';
export const BADGE_ALARM = 'gz.badge';

async function setAt(name: string, when: number): Promise<void> {
  await chrome.alarms.create(name, { when });
}

async function clear(name: string): Promise<void> {
  await chrome.alarms.clear(name);
}

export async function applyAlarmPlan(plan: AlarmPlan): Promise<void> {
  if (plan.phaseAt === null) {
    await clear(PHASE_ALARM);
  } else {
    await setAt(PHASE_ALARM, plan.phaseAt);
  }

  if (plan.badgeAt === null) {
    await clear(BADGE_ALARM);
  } else {
    await setAt(BADGE_ALARM, plan.badgeAt);
  }
}

export async function clearAllAlarms(): Promise<void> {
  await Promise.all([clear(PHASE_ALARM), clear(BADGE_ALARM)]);
}
