# Privacy Policy — Settings Map

**Last updated:** December 30, 2026

Settings Map runs entirely inside your browser. Nothing leaves your browser, and nothing about you is collected, transmitted off-device, sold, or shared.

## Summary

- **No network requests, no accounts, no analytics, no telemetry, no remote code, and no developer servers.**
- **Zero off-device transmission or sale of personal data.**
- **Local-only storage** limited to your on/off switches (not synced across devices).
- **Read-only on settings pages:** Settings Map marks the private choice beside known settings and never changes any setting for you.

## What the Extension Reads

On the settings pages of Facebook, Instagram, TikTok, Google, and Amazon, Settings Map reads the visible names of known privacy settings and their current on/off states so it can display a local badge showing the private choice. This information is processed only in memory and is discarded when you leave the page.

Because Facebook, Instagram, and TikTok open settings without loading a new page, the content script matches those sites to watch the page URL and detect when settings open. Outside settings pages, it inspects only the URL and reads nothing else—no posts, no messages, and nothing you type.

## What the Extension Stores Locally

Settings Map stores only your extension switches in Chrome's local extension storage (`chrome.storage.local`):

- Whether the extension is turned on globally
- Which supported sites you turned it off on

These settings are never synced to other devices. Settings Map stores nothing about your accounts, your site settings, or the pages you visit. Uninstalling the extension deletes all stored switches.

## What the Extension Sends

Nothing. Settings Map makes no network requests of its own. Links in the extension popup simply open the respective sites' own settings pages in your browser.

## Permissions Justification

- **`storage`:** Required to remember your global and per-site on/off switches locally in your browser.
- **Host access (Facebook, Instagram, TikTok, Google, and Amazon settings URLs declared in `content_scripts`):** Required solely to detect settings pages and mark the private choice next to known privacy controls.

## Chrome Web Store User Data Policy

Settings Map reads page content solely to mark the private choice beside known settings in your browser. Data is never stored beyond your on/off switches, never transmitted off-device, and never sold, shared, or used for advertising, profiling, or creditworthiness. Its use of information received from Chrome APIs adheres to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the Limited Use requirements.

## Contact

If you have questions about this privacy policy or want to report an issue:

- **Email:** me@nickharder.dev
- **GitHub Issues:** https://github.com/NickHarder/settings-map/issues
