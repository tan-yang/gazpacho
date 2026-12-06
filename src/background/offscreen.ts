/**
 * Offscreen document lifecycle.
 *
 * MV3 service workers cannot play audio, so sound lives in a hidden document with
 * the AUDIO_PLAYBACK reason. Creation is guarded by a module-level promise: two events
 * arriving in the same worker wake-up must not race into two createDocument calls
 * (the second would reject with "Only a single offscreen document may be created").
 */

const OFFSCREEN_PATH = 'offscreen.html';

let creating: Promise<void> | null = null;

async function hasDocument(): Promise<boolean> {
  // runtime.getContexts is available from Chrome 116 (our minimum_chrome_version).
  const contexts = await chrome.runtime.getContexts({
    contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
    documentUrls: [chrome.runtime.getURL(OFFSCREEN_PATH)],
  });
  return contexts.length > 0;
}

export async function ensureOffscreen(): Promise<void> {
  if (await hasDocument()) return;
  if (creating) {
    await creating;
    return;
  }
  creating = chrome.offscreen
    .createDocument({
      url: OFFSCREEN_PATH,
      reasons: [chrome.offscreen.Reason.AUDIO_PLAYBACK],
      justification: 'Play the Pomodoro tick and the phase-end chime.',
    })
    .catch(async (error: unknown) => {
      // A concurrent creation can still lose the race; treat "already exists" as success.
      if (String(error).includes('Only a single offscreen')) return;
      throw error;
    })
    .finally(() => {
      creating = null;
    });
  await creating;
}

export async function closeOffscreen(): Promise<void> {
  try {
    if (await hasDocument()) await chrome.offscreen.closeDocument();
  } catch {
    // Already gone.
  }
}

export async function sendToOffscreen(message: unknown): Promise<boolean> {
  try {
    await ensureOffscreen();
    await chrome.runtime.sendMessage(message);
    return true;
  } catch {
    return false;
  }
}
