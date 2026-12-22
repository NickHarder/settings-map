# Settings Map: Chrome Web Store listing

## Name

Settings Map

## Summary (119 characters; the manifest's description)

Marks the private choice on Facebook, Instagram, TikTok, Google and Amazon settings pages. Nothing leaves your browser.

## Description

They buried the switch. Here’s the map.

Open a settings page on Facebook, Instagram, TikTok, Google or Amazon, and Settings Map marks the private choice beside each switch it knows. You decide what to change, and you make the change.

- Beside each setting: "Private choice: Off", or a tick when it’s already set that way.
- On the toolbar icon: how many settings on the page are on the less private choice.
- In the toolbar popup: where each site keeps its ad, activity and visibility settings, what to choose there, and how to delete your account.
- Turn it off everywhere, or on one site.

Why: in a 2025 study of 541 people, 92% wanted at least one social media setting more private than its default, and 79% found at least one hard to locate. (Navigating Social Media Privacy, PoPETs 2025: petsymposium.org/popets/2025/popets-2025-0148.pdf)

What it can’t do: it reads pages in English, and marks only the settings it knows. The popup says how many switches on a page it doesn’t know. The names come from the sites’ help pages and published guides, so a setting worded differently on your account has no mark. The private choice isn’t always the one you want, so it never presses a switch for you.

No account, no server and no network requests. Nothing leaves your browser.

Settings Map isn’t made by or connected to Meta, TikTok, Google or Amazon.

## Category

Privacy & Security.

## Single purpose

Shows people the more private choice for the settings on five sites' settings pages, and where those
settings are.

## Permission justifications

- **storage**: keeps the on and off switches: whether Settings Map is on, and the sites it was
  turned off on. Nothing else is stored.
- **Host access through content scripts**: to read the names of the settings and how each is set, and
  draw a mark beside them.
  - myaccount, myactivity, myadcenter and adssettings.google.com, accountscenter.facebook.com and
    accountscenter.instagram.com, and Amazon's advertising preferences, privacy choices and browsing
    history pages: these hold the settings.
  - www.facebook.com, www.instagram.com and www.tiktok.com: these open their settings without
    loading a new page, so the script has to be there before. On any page that isn’t a settings
    page it looks at the address and reads nothing else.

## Remote code

No. Every script is in the package.

## Data usage (privacy practices tab)

Chrome asks for data that is only read in the browser to be disclosed too. Tick this one, and no
others:

- **Website content**: the names of settings, and how each is set, are read from the settings page.

None of it is kept or sent anywhere. The privacy policy says the same.

- Certify: not sold to third parties; not used or transferred for purposes unrelated to the single
  purpose; not used for creditworthiness or lending.

## Privacy policy URL

https://nickharder.github.io/plot-armor-site/settings-map/privacy.html (the same text as
`src/privacy.html`).

## Notes for the reviewer

Sign in to any Google account and open myactivity.google.com/personalization/settings/waa: a mark
stands beside "Web & App Activity". The toolbar popup works on any page and lists the settings pages.
The welcome page, opened on install, shows an example.

## Images and video

Made from the built extension on made-up settings pages (`tools/demo-settings.ts`), in the family's
frames, by `node tools/make-store-images.ts` and `node tools/make-promo-videos.ts` after
`npm run build`. Make them again whenever the marks or the popup change.

| File | What it shows |
|---|---|
| `store/images/screenshot-1-effect.png` | "See the private choice beside the switch." A made-up settings page with its marks. |
| `store/images/screenshot-2-before-after.png` | "Know which way is private." The page without and with the marks. |
| `store/images/screenshot-3-popup.png` | "Find the settings they buried." The map in the popup. |
| `store/images/screenshot-4-control.png` | "You make every change." The popup's list of what is left, and this site’s switch. |
| `store/images/screenshot-5-privacy.png` | "Nothing leaves your browser." Four short facts. |
| `store/images/promo-tile-440x280.png` | Small promo tile: icon and name, full bleed in cocoa. |
| `store/images/marquee-tile-1400x560.png` | Marquee tile: icon, name, "An extension by Nick Harder" and the marks. |
| `store/promo-trailer.mp4` | 30 seconds, 1920x1080, with music, for the listing's YouTube video: an ad that knows you’re engaged, Facebook’s switch for it five menus down, the blade, the switch with its mark, a person’s own press, the end card. |
| `store/promo-video.mp4` | 15 seconds, 1280x720, for X and LinkedIn: the menus, the marked switch, a person’s own press, the end card. |
| `store/promo-short.mp4` | The same 15 seconds upright, 1080x1920, for Shorts, Reels and TikTok. |
