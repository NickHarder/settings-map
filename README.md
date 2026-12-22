# Settings Map

A Chrome extension that marks the private choice beside each switch on the settings pages of
Facebook, Instagram, TikTok, Google and Amazon, and lists where the buried ones are. It never
changes a setting. Nothing leaves your browser.

Part of the same family as No Sale, Plainlink, Plot Armor and Same Size: one quiet change to the
page, made in your browser.

## What it does

- Beside each setting it knows, a small mark: `Private choice: Off`, or `✓ Private choice` when it
  is already set so.
- The number on the toolbar icon is how many settings on the page are on the less private choice.
- The popup lists those with a button that brings each into view, and below them the map: where each
  site keeps its settings, what to choose there, and how to delete the account.
- It turns off everywhere, or on one site.

It reads pages in English. It would rather mark nothing than the wrong switch: a setting is known by
its whole name, and where two controls share a row neither is marked.

## Build and try it

```bash
npm ci
npm run build       # dist/: load it at chrome://extensions with Developer mode, "Load unpacked"
npm run typecheck && npm run lint && npm test
npm run e2e         # build, then the extension in Chromium on made-up settings pages
npm run package     # settings-map-<version>.zip for the Chrome Web Store
node tools/make-icons.ts          # redraw the PNG icons from src/icons/*.svg
node tools/make-store-images.ts   # after a build: store/images/
node tools/make-promo-videos.ts   # after a build, with ffmpeg: store/promo-*.mp4
```

## Layout

| Path | What it is |
|---|---|
| `src/catalogue.ts` | Every setting: the site's words for it and its private choice. |
| `src/map.ts` | The map the popup lists: addresses, what to press, what to choose. |
| `src/settings-reader.ts` | Finds the known settings on a page and reads how each is set. |
| `src/marks.ts` | Draws the marks, each in a closed shadow root. |
| `src/content-script.ts` | Reads a settings page, and again when it changes; elsewhere only the address. |
| `src/sites.ts`, `src/settings.ts`, `src/messages.ts` | Which pages are settings pages; the switches; what the parts tell each other. |
| `src/popup.*`, `src/popup-view.ts`, `src/welcome.html`, `src/privacy.html` | The family's popup, welcome page and privacy page. |
| `docs/sources.md` | Where every name and address was checked, and what still needs a signed-in look. |
| `docs/store/listing.md`, `store/` | The Chrome Web Store listing, its images and videos. |
| `tests/site-pages.ts` | The made-up settings pages the tests read. |

## When a site changes a setting

Add its new name first in `labels` in `src/catalogue.ts`, keep the old one, add it to
`tests/site-pages.ts`, and note the source in `docs/sources.md`.
