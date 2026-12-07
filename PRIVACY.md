# Privacy policy

Gazpacho is a Pomodoro timer that runs entirely in your browser. It has no server, no
account system, and no analytics.

## What Gazpacho stores, and where

| Data | Where it lives | Leaves your device? |
| ---- | -------------- | ------------------- |
| Interval lengths, sound settings, language, auto-start preference | `chrome.storage.sync` | Only through Chrome Sync, on your own Google account, if you have it enabled |
| Completed session history (start time, duration, which phase) | `chrome.storage.local` | No. It never syncs and is never uploaded |

There is no third-party SDK, no tracking pixel, no crash reporter, and no remote server of
ours to send anything to. The extension makes no network requests at all.

## What Gazpacho does not do

- It does not read or modify the content of any page. It requests no host permissions and
  injects no content scripts.
- It does not read your tabs, browsing history, bookmarks, downloads, or clipboard.
- It does not use the microphone or the camera. Sound is generated with WebAudio
  oscillators inside a local `offscreen` document.
- It does not sell, share, or transfer any data to third parties, and does not use data for
  advertising, creditworthiness, or any purpose unrelated to being a timer.

## Permissions, in plain language

- **alarms** — so a phase still ends on time after Chrome suspends the extension.
- **storage** — to keep your settings and your local session history.
- **notifications** — to tell you a focus session or break has ended.
- **offscreen** — Manifest V3 service workers cannot play audio, so the tick and chime play
  from a hidden document.

## Your control over the data

- **Export** your full history as CSV or JSON from the options page at any time.
- **Delete** all history from the options page (Danger zone → Delete all).
- **Uninstall** the extension, or clear its site data in `chrome://extensions`, to remove
  everything it stored locally. Synced settings can be cleared from the same page.

## Contact

Open an issue at <https://github.com/tan-yang/gazpacho/issues>.

_Last updated: 2026-12-07_
