# Store assets

Everything in this directory is generated from the shipped extension, not mocked up:

```bash
npm run build
node tools/make-store-assets.mjs dist        # captures the real popup, history card, dark mode
node tools/compose-store-screenshots.mjs     # lays them out at 1280x800 with captions
```

- `screenshots/1-popup.png` — running focus session
- `screenshots/2-options.png` — history card with the 14-day chart and export buttons
- `screenshots/3-dark.png` — dark mode popup
- `listing.md` — title, short and long descriptions, permission justifications, privacy
  answers, all with the store's character limits checked

The two scripts live in `tools/` and are not part of the extension package: `npm run check`
only looks at `dist/`.
