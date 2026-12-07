/**
 * Offscreen audio host.
 *
 * All sound is synthesized with WebAudio oscillators — no audio files ship with the
 * extension (keeps the package tiny and avoids third-party audio licensing).
 *
 * The tick is scheduled ahead in small batches rather than with setInterval, so a
 * throttled timer in a hidden document cannot cause an audible stutter.
 *
 * Note on lifetime: the AUDIO_PLAYBACK offscreen document is closed by Chrome after
 * ~30s without audio. A continuous tick keeps it alive; if the document goes away
 * silently, the next tick-start message re-creates it and resyncs.
 */

import { CHIME_RECIPES, TICK_TONE, type Tone } from '../core/sound-spec.js';
import type { ToOffscreen } from '../shared/messages.js';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let tickTimer: ReturnType<typeof setInterval> | null = null;
let tickVolume = 0.35;
let nextTickAt = 0;
/** Number of tick tones actually scheduled. Lets a test prove ticks are being emitted. */
let tickCount = 0;
/** Number of chimes actually scheduled. Lets a test prove the preview button works. */
let chimeCount = 0;

/** Debug surface for the e2e harness: what the audio host believes it is doing. */
function publishDebug(): void {
  (globalThis as { __gzAudio?: unknown }).__gzAudio = {
    ticking: tickTimer !== null,
    tickCount,
    chimeCount,
    contextState: ctx?.state ?? 'none',
    contextTime: ctx?.currentTime ?? 0,
  };
}

function ensureContext(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 1;
    master.connect(ctx.destination);
    // Exposed for the e2e harness so it can assert the context is actually running
    // (Chrome may hand back a suspended context under its autoplay policy).
    (globalThis as { __gzCtx?: AudioContext }).__gzCtx = ctx;
  }
  return ctx;
}

function playTone(tone: Tone, volume: number, at: number): void {
  const audio = ensureContext();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = tone.wave;
  osc.frequency.value = tone.freq;

  const start = at + tone.at;
  const end = start + tone.duration;
  const peak = Math.max(0.0001, tone.gain * volume);

  // Short attack, exponential decay: avoids the click of a hard start.
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.012, tone.duration / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(gain);
  gain.connect(master as GainNode);
  osc.start(start);
  osc.stop(end + 0.02);
}

async function playChime(chimeId: keyof typeof CHIME_RECIPES, volume: number): Promise<void> {
  const audio = ensureContext();
  if (audio.state === 'suspended') await audio.resume().catch(() => undefined);
  const tones = CHIME_RECIPES[chimeId] ?? CHIME_RECIPES.chime;
  const now = audio.currentTime + 0.02;
  for (const tone of tones) playTone(tone, volume, now);
  chimeCount += 1;
  publishDebug();
  // Keep the document alive just long enough to finish the chime.
  keepAlive(fromTones(tones));
}

function fromTones(tones: Tone[]): number {
  return tones.reduce((max, t) => Math.max(max, t.at + t.duration), 0) * 1000 + 500;
}

let keepAliveTimer: ReturnType<typeof setTimeout> | null = null;
function keepAlive(ms: number): void {
  if (keepAliveTimer !== null) clearTimeout(keepAliveTimer);
  keepAliveTimer = setTimeout(() => {
    keepAliveTimer = null;
  }, ms);
}

function startTicking(volume: number, endTime: number): void {
  stopTicking();
  tickVolume = volume;
  const audio = ensureContext();
  if (audio.state === 'suspended') void audio.resume().catch(() => undefined);

  // Align ticks to whole seconds of the *phase* clock, not to the moment this message
  // arrived: the tick should feel like it belongs to the countdown.
  const now = Date.now();
  const remainder = (endTime - now) % 1000;
  nextTickAt = audio.currentTime + Math.max(0.01, remainder / 1000);

  tickTimer = setInterval(() => {
    const audioNow = ensureContext().currentTime;
    // Schedule every whole-second boundary that has come due (catch up after throttling).
    while (nextTickAt < audioNow + 0.25) {
      playTone(TICK_TONE, tickVolume, nextTickAt);
      nextTickAt += 1;
      tickCount += 1;
    }
    publishDebug();
  }, 200);
  publishDebug();
}

function stopTicking(): void {
  if (tickTimer !== null) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
  publishDebug();
}

chrome.runtime.onMessage.addListener((message: unknown) => {
  if (!message || typeof message !== 'object') return;
  const msg = message as ToOffscreen;
  if (msg.target !== 'offscreen') return;

  switch (msg.type) {
    case 'tickStart':
      startTicking(msg.volume, msg.secondBoundary);
      break;
    case 'tickStop':
      stopTicking();
      break;
    case 'chime':
      void playChime(msg.chimeId, msg.volume);
      break;
  }
});

// Resume the context on the first user-gesture relay from the background (autoplay
// policy can leave a freshly created context suspended).
chrome.runtime.onMessage.addListener(() => {
  const audio = ctx;
  if (audio && audio.state === 'suspended') void audio.resume().catch(() => undefined);
});

export {};
