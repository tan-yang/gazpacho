/**
 * Popup: a single screen. It never holds its own copy of the timer — every frame is
 * computed from `endTime`/`remainingMs` plus the live clock, so reopening the popup
 * can never show a frozen number.
 */

import { formatRemaining, remainingMs, type TimerState } from '../core/timer.js';
import type { Settings } from '../core/settings.js';
import { BADGE_COLORS } from '../core/badge-format.js';
import type { StateSnapshot, ToBackground } from '../shared/messages.js';

const app = document.querySelector<HTMLElement>('.app') as HTMLElement;
const countdown = document.querySelector<HTMLElement>('#countdown') as HTMLElement;
const phaseLabel = document.querySelector<HTMLElement>('#phase-label') as HTMLElement;
const dialProgress = document.querySelector<SVGCircleElement>('#dial-progress') as SVGCircleElement;
const dots = document.querySelector<HTMLElement>('#dots') as HTMLElement;
const todayEl = document.querySelector<HTMLElement>('#today') as HTMLElement;
const toLongEl = document.querySelector<HTMLElement>('#to-long') as HTMLElement;
const warningEl = document.querySelector<HTMLElement>('#warning') as HTMLElement;
const toggleBtn = document.querySelector<HTMLButtonElement>('#toggle') as HTMLButtonElement;
const resetBtn = document.querySelector<HTMLButtonElement>('#reset') as HTMLButtonElement;
const skipBtn = document.querySelector<HTMLButtonElement>('#skip') as HTMLButtonElement;
const optionsBtn = document.querySelector<HTMLButtonElement>('#open-options') as HTMLButtonElement;

const DIAL_CIRCUMFERENCE = 2 * Math.PI * 52;

let snapshot: StateSnapshot | null = null;
let raf = 0;

const PHASE_LABELS: Record<TimerState['phase'], string> = {
  work: 'Focus',
  short: 'Short break',
  long: 'Long break',
};

function send(message: ToBackground): Promise<StateSnapshot | null> {
  return chrome.runtime.sendMessage(message).catch(() => null);
}

function renderFrame(): void {
  if (!snapshot) return;
  const { state, settings } = snapshot;
  // Everything is derived from the live clock, never from a stored countdown value.
  const now = Date.now();

  const text = formatRemaining(state, now);
  if (countdown.textContent !== text) countdown.textContent = text;

  app.dataset.status = state.status;
  app.dataset.phase = state.phase;

  const label = state.status === 'paused' ? 'Paused' : PHASE_LABELS[state.phase];
  if (phaseLabel.textContent !== label) phaseLabel.textContent = label;

  const remaining = remainingMs(state, now);
  const fraction = state.durationMs > 0 ? remaining / state.durationMs : 0;
  const offset = DIAL_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, fraction)));
  dialProgress.style.strokeDashoffset = String(offset);
  dialProgress.style.stroke = state.status === 'paused' ? BADGE_COLORS.paused : BADGE_COLORS[state.phase];

  // The label must say what the button will do next, which differs for paused and idle.
  const toggleLabels: Record<TimerState['status'], string> = {
    running: 'Pause',
    paused: 'Resume',
    idle: 'Start',
  };
  const toggleLabel = toggleLabels[state.status];
  toggleBtn.setAttribute('aria-label', toggleLabel);
  toggleBtn.title =
    state.status === 'running'
      ? 'Pause (Alt+Shift+P)'
      : state.status === 'paused'
        ? 'Resume (Alt+Shift+P)'
        : 'Start (Alt+Shift+P)';

  // Reset is pointless before a phase has begun; hide it instead of offering a no-op.
  resetBtn.disabled = state.status === 'idle';
  resetBtn.classList.toggle('inactive', state.status === 'idle');
  skipBtn.disabled = false;
  todayEl.textContent = `${snapshot.todaySessions} ${
    snapshot.todaySessions === 1 ? 'tomato' : 'tomatoes'
  } today`;

  const interval = settings.longBreakInterval;
  const left = Math.max(0, interval - (state.doneInCycle % interval));
  toLongEl.textContent =
    state.phase === 'long'
      ? 'Long break'
      : `${left} to long break`;

  renderDots(state, settings);
}

function renderDots(state: TimerState, settings: Settings): void {
  const count = settings.longBreakInterval;
  const done = state.doneInCycle % count;
  if (dots.childElementCount !== count) {
    dots.replaceChildren();
    for (let i = 0; i < count; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'dot';
      dots.append(dot);
    }
  }
  // A long break means every dot in the finished cycle is filled.
  const inLongBreak = state.phase === 'long';
  const filled = inLongBreak ? count : done;
  const children = Array.from(dots.children) as HTMLElement[];
  children.forEach((dot, i) => {
    dot.classList.toggle('done', i < filled);
    // Mark the session in progress, not merely the next empty slot.
    dot.classList.toggle('current', i === filled && state.phase === 'work' && state.status === 'running');
  });
  dots.setAttribute(
    'aria-label',
    `${done} of ${count} focus sessions done in this cycle`,
  );
}

function tick(): void {
  renderFrame();
  const state = snapshot?.state;
  const running = state?.status === 'running';
  // Only repaint while running; idle/paused frames are static.
  raf = running ? window.requestAnimationFrame(tick) : 0;
}

function startLoop(): void {
  if (raf) return;
  raf = window.requestAnimationFrame(tick);
}

async function refresh(): Promise<void> {
  const fresh = await send({ target: 'background', type: 'getState' });
  if (!fresh) return;
  snapshot = fresh;
  renderWarning();
  renderFrame();
  startLoop();
}

function renderWarning(): void {
  if (snapshot?.storageWarning) {
    warningEl.hidden = false;
    warningEl.textContent = snapshot.storageWarning;
  } else {
    warningEl.hidden = true;
  }
}

async function command(type: 'toggle' | 'reset' | 'skip'): Promise<void> {
  const fresh = await send({ target: 'background', type: 'command', command: type });
  if (!fresh) return;
  snapshot = fresh;
  renderFrame();
  startLoop();
}

toggleBtn.addEventListener('click', () => void command('toggle'));
resetBtn.addEventListener('click', () => void command('reset'));
skipBtn.addEventListener('click', () => void command('skip'));
optionsBtn.addEventListener('click', () => {
  void chrome.runtime.openOptionsPage();
  window.close();
});

// Keep a popup that stays open in sync when the timer or history changes elsewhere.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if ('timer' in changes || Object.keys(changes).some((k) => k.startsWith('hist:'))) {
    void refresh();
  }
});

void refresh();

// Blur the popup's RAF loop when hidden to avoid burning cycles in the background.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
  } else {
    void refresh();
  }
});
