# Chrome Web Store listing copy

Everything the store dashboard asks for, in the order it asks for it. Character counts are
verified against the limits.

## Item name (25 / 75)

```
Gazpacho — Pomodoro Timer
```

"Pomodoro Timer" must stay in the name: it is the query people actually type.

## Short description (115 / 132)

```
Free Pomodoro timer, a Marinara alternative. No account, no ads. Toolbar countdown, custom intervals, free history.
```

## Detailed description

```
Marinara is a tomato sauce. Gazpacho is a cold tomato soup. Same tomato, served cold.

Gazpacho is a free Pomodoro timer for Chrome. No account. No ads. No tracking. No paywall — history and statistics are free, forever.

• 25/5/15 Pomodoro cycles, fully customizable: set any focus, short break, and long break length
• Countdown right in the toolbar badge, so you always know where you are
• Pause and resume that actually work
• Tick sound and gentle chimes, generated in the browser — no audio files
• History and statistics, stored locally on your device, exportable to CSV or JSON at any time
• Ten UI languages you pick yourself: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Português (Brasil), Français, Deutsch, Русский
• Dark mode, following your system theme
• Keyboard shortcuts: start/pause, reset, skip
• Settings sync across your Chrome browsers with your own Google account — free, and no server of ours is involved

Permissions, and why each one exists:
• alarms — ring on time even when Chrome suspends the extension
• storage — your settings and history, on your device
• notifications — tell you when a session ended
• offscreen — play sounds, which Manifest V3 requires a hidden document for

That is the whole list. No access to your tabs, no browsing history, no data leaves your device.

What we will never do: charge for history or statistics, require an account, show ads, or sell your data.

Open source (MIT): https://github.com/tan-yang/gazpacho
```

## Category

`Productivity` — fall back to `Workflow & Planning` if that is not offered.

## Language

`English (United States)`

## Keywords / search terms

```
pomodoro timer, marinara alternative, focus timer, tomato timer, study timer
```

## Screenshots

`store/screenshots/*.png`, all 1280x800, opaque 8-bit sRGB PNG (the store rejects 16-bit),
regenerated from the real extension with
`node tools/make-store-assets.mjs dist && node tools/compose-store-screenshots.mjs`.
The capture pins the UI language to English, so the screenshots match the listing below.

| File               | Shows                                          |
| ------------------ | ---------------------------------------------- |
| `1-popup.png`      | Running focus session with the dial and dots   |
| `2-settings.png`   | Intervals, sound and the language menu         |
| `3-history.png`    | History card with the 14-day chart and export  |
| `4-dark.png`       | The same popup in dark mode                    |

## Promotional tile (440x280)

`store/promo-tile-440x280.png`, opaque 8-bit sRGB. Regenerate with
`node tools/make-promo-tile.mjs`. Optional in the dashboard, but it is the image shown
next to the listing in some store placements, and it was cheaper to make than to skip.

## Privacy policy URL

Required by the dashboard. Use the GitHub URL:

```
https://github.com/tan-yang/gazpacho/blob/main/PRIVACY.md
```

`PRIVACY.md` in the repo root covers storage locations, the four permissions, what is never
collected, and how a user deletes or exports everything.

## Privacy practices (dashboard questionnaire)

| Question                                     | Answer                                                 |
| -------------------------------------------- | ------------------------------------------------------ |
| Single purpose                               | A Pomodoro timer with free local history.               |
| `alarms` justification                       | Ring at the end of a phase even after Chrome suspends the service worker. |
| `storage` justification                      | Store settings (synced) and session history (local only). |
| `notifications` justification                | Show a desktop notification when a focus session or break ends. |
| `offscreen` justification                    | Play the tick sound and the phase-end chime from a hidden document; MV3 service workers cannot play audio. |
| Remote code                                  | No.                                                     |
| Data collected                               | None. Nothing leaves the device; settings sync uses the user's own Chrome sync. |
| Data sold to third parties                   | No.                                                     |
| Data used for purposes unrelated to the item | No.                                                     |
| Data used to determine creditworthiness      | No.                                                     |

## Single-purpose statement for review notes

> Gazpacho does one thing: it runs Pomodoro focus/break cycles and keeps a local record of
> completed focus sessions. Every permission supports that one function.

## Trademark disclaimer

Included in the detailed description and the options page:

> Pomodoro® is a registered trademark of Francesco Cirillo. Gazpacho is not affiliated with,
> endorsed by, or sponsored by Francesco Cirillo.
