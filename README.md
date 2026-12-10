# Gazpacho — Pomodoro Timer

> Marinara is a tomato sauce. Gazpacho is a cold tomato soup. Same tomato, served cold.

A free Pomodoro timer for Chrome. No account, no ads, no tracking, no paywall — history and
statistics are free, forever.

**v1.0.0 is live on the [Chrome Web Store](https://chromewebstore.google.com/detail/gazpacho-%E2%80%94-pomodoro-timer/djicoaflhneaiongpgdihpcnegbhffjb)**
(published 2026-12-08).

**v1.1.0 is submitted to the [Chrome Web Store](https://chromewebstore.google.com/detail/gazpacho-%E2%80%94-pomodoro-timer/djicoaflhneaiongpgdihpcnegbhffjb) and awaiting review**
(submitted 2026-12-10). Its new features are the tomato cycle markers and Italian and
Vietnamese support, described below. Releases are tagged (`v1.0.0`, `v1.1.0`); the store
package is built with `npm run zip`.

## What it does

- **25/5/15 cycles, fully customizable.** Focus, short break and long break lengths are
  each adjustable from 1 to 1440 minutes, and you choose how many focus sessions come
  before a long break (1–24). Nothing here is behind a paywall.
- **Cycle markers you can read at a glance.** Every focus session in the current cycle is a
  small tomato in the popup. Finished ones fill in red, the ones still ahead stay a flat
  silhouette, and the session in progress carries a halo. A long break fills the row.
- **Countdown in the toolbar badge**, so you can see where you are without opening anything.
  It shows minutes while there is a minute left, then counts seconds in the final minute,
  and always fits the four-character badge.
- **Timestamps, not ticks.** The timer stores an end time and computes the remainder from
  the wall clock. Suspending the browser, closing the popup, or sleeping the laptop does
  not make it drift.
- **Pause and resume that work.** Pausing stores the remainder, clears every scheduled
  wake-up, and resuming rebuilds the end time from that remainder. A paused timer never
  jumps to zero and never counts a session it did not finish.
- **History you can export.** Completed focus sessions are stored on your device, grouped
  by local calendar day, with a 14-day chart, today/week/month counts, and CSV or JSON
  export plus import. Export is the backup; nothing leaves your machine.
- **Tick and chimes generated with WebAudio.** No audio files ship with the extension.
- **Desktop notifications** when a phase ends.
- **Keyboard shortcuts:** start/pause, reset, skip.
- **Optional auto-start** of the next phase (off by default).
- **Settings sync** through `chrome.storage.sync` on your own Google account. History stays
  local and is never synced.
- **Twelve languages**, picked from a menu in the options page rather than forced to follow
  your browser: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Português (Brasil),
  Français, Deutsch, Русский, Italiano, Tiếng Việt. The choice syncs with your settings. The
  item name and short description are also localized through `_locales/`, so the Chrome Web
  Store lists all twelve.

## Permissions, and why each one exists

| Permission      | Why                                                                     |
| --------------- | ----------------------------------------------------------------------- |
| `alarms`        | Ring on time when Chrome suspends the extension's service worker        |
| `storage`       | Your settings and history, on your device                               |
| `notifications` | Tell you a session ended                                                |
| `offscreen`     | Play sounds, which a Manifest V3 service worker cannot do               |

No `tabs`, no `history`, no `webNavigation`, no host permissions, no content scripts.

## What we will never do

- Charge for history or statistics
- Require an account
- Show ads
- Sell your data
- Add tracking or analytics of any kind

## How the timing works

A Manifest V3 service worker is killed after ~30 seconds of inactivity, so a `setInterval`
countdown silently stops existing. Gazpacho keeps its own schedule:

1. Starting a phase stores `endTime = now + duration` in `chrome.storage.local`.
2. A `gz.phase` alarm is set for `endTime`. That alarm wakes the service worker, so the
   phase settles on time even if the worker had been suspended for the whole session.
3. A single-shot `gz.badge` alarm is chained to each moment the toolbar digit changes,
   recomputed from the wall clock every time. It draws the badge and, inside the last
   90 seconds, arms a `setTimeout` for sub-second precision.
4. Whenever the worker wakes up for any reason it reconciles: if the phase is already over,
   it settles it against the stored end time; otherwise it re-arms both alarms.

Completion is a single storage write holding both the new timer state and the finished
session, keyed by the phase end time. A duplicate alarm, a duplicated `setTimeout` or a
page opened at the wrong moment therefore cannot count the same session twice.

Time follows the system clock. If you change your clock, the remaining time follows it,
clamped to `[0, phase length]` — it can be wrong by up to one phase, but it can never go
negative, freeze, or show hours of nonsense.

## Development

```bash
npm install
npm test          # unit + integration tests (vitest)
npm run typecheck
npm run build     # -> dist/
npm run check     # pre-publish guard: permissions, size, no audio, no remote URLs
npm run audit     # maps each spec pitfall to its code and its test
npm run verify    # typecheck + tests + build + check + audit
npm run test:e2e  # drives the real extension in Chromium (needs a Chrome binary)
```

Load `dist/` from `chrome://extensions` with Developer mode and "Load unpacked".

`npm run build:dev` compiles a build where one "minute" is one real second, so a full
25/5/15 cycle is testable by hand in under a minute. The package check refuses dev builds.

`npm run test:e2e` covers what unit tests cannot: a full phase settled by a real
`chrome.alarms` wake-up, the offscreen audio document, auto-advance, and survival across a
hard browser restart. Set `CHROME_BIN` if Chromium is not at `/usr/bin/chromium-browser`.

### Publishing

```bash
npm run verify && npm run zip     # produces gazpacho-<version>.zip at the repo root
```

`store/listing.md` holds the dashboard copy (name, short and detailed description,
permission justifications, privacy answers) with the store's character limits. The item name
and short description come from `_locales/`, not the dashboard, so edit those JSON files
before re-uploading. Screenshots and the listing language must agree:
`tools/make-store-assets.mjs` pins the UI to English for that reason. `PRIVACY.md` is the
privacy policy URL the dashboard asks for.

### Adding a language

There are two separate string systems, and a new language usually means touching both.

**1. The in-app interface** (`src/core/locales/`):

1. Copy `src/core/locales/en.ts` to the new code (e.g. `it.ts`) and translate every value.
   Keep the `{n}` / `{done}` placeholders intact.
2. Register it in `src/core/i18n.ts` (`Lang`, `LANGS`, `LANG_NAMES`, `LANG_TAGS`) and in
   `src/core/locale-table.ts`.
3. `npm test` fails if any key is missing, empty, or has different placeholders than
   English — that is deliberate, so a half-translated language cannot ship.

**2. The Chrome Web Store identity** (`_locales/`):

1. Add `_locales/<locale>/messages.json` with `appName` and `appDescription`. Only those two
   keys are needed: the manifest uses `__MSG_appName__` and `__MSG_appDescription__`, and the
   store reads both from here. Keep the brand name first, e.g. `Gazpacho — minuterie Pomodoro`.
2. Keep `appDescription` at or under 132 characters and `appName` at or under 75, since those
   are the store's limits. `npm run check` enforces both, plus the brand prefix and the word
   "Pomodoro" in the default locale.
3. Add a matching short and detailed description to `store/listing.md` for that locale.

The two systems share no strings on purpose: the interface is switchable inside the app,
while the store name follows the browser the visitor is using.

### Building the icons

`icons/*.png` are committed, so a plain checkout needs nothing extra. If you change
`assets/icon-source.jpeg`, regenerate them with ImageMagick:

```
node tools/make-icons.mjs            # cuts the pan out of the plate, tilts it 30° clockwise
GZ_ICON_ANGLE=-45 node tools/make-icons.mjs   # or override the tilt
```

The tilt matters: the source art is a pan drawn flat-on, which reads as a static circle at
toolbar size. Rotating it puts the handles and the spoon on a diagonal. 30° was chosen over
45° because the pan body is an ellipse — a full 45° stretches it and the silhouette stops
looking round at 16 px.

### Layout

```
_locales/       store identity: appName and appDescription per language (__MSG_ in manifest)
src/core/       pure logic (settings, cycle, state machine, badge, history, sound spec)
src/core/locales/ one file per language; every key must exist in every language
src/background/ service worker: storage, alarms, runner, offscreen lifecycle
src/offscreen/  WebAudio host (tick + chimes)
src/popup/      single-screen popup
src/options/    intervals, sound, history, export/import, language, author notes
test/           vitest suites, including a fake chrome and runner integration tests
scripts/        build, package guard, spec audit, zip
tools/          icon generator, store-asset capture, screenshots, promo tile
store/          listing copy, screenshots, promo tile (not shipped in the package)
icons/tomato.svg master artwork for the popup's cycle tomatoes
icons/apps/     icons for the two extensions recommended in the About card
```

Everything that decides *what happens* lives in `src/core` and is a pure function of
`(state, event, now, settings)`. Everything that *does* something lives in
`src/background/runner.ts`. That split is why the timer can be tested without a browser.

## Acknowledgements

Gazpacho is written from scratch. It was designed by studying the behaviour of earlier
open-source Pomodoro extensions, without copying their code:

- [schmich/marinara](https://github.com/schmich/marinara) (MIT) — the original Marinara.
  The feature set, the history storage model and the CSV export shape are informed by it.
- [Ksenofanex/enhanced-marinara](https://github.com/Ksenofanex/enhanced-marinara)
  (BSD-3-Clause) — the most complete MV3 successor. Its alarm/reconcile design and its
  bug-fix notes were the reference for the timing core, the badge rules, and the
  pause/resume behaviour.
- [samueljun/tomato-clock](https://github.com/samueljun/tomato-clock) (GPL-3.0) — read only
  for its permission surface and alarm strategy. No code was copied; nothing GPL-derived
  is included here.

No audio files, fonts, or third-party runtime libraries are bundled.

## Trademark

Pomodoro® is a registered trademark of Francesco Cirillo. Gazpacho is not affiliated with,
endorsed by, or sponsored by Francesco Cirillo.

## License

MIT — see [LICENSE](LICENSE).
