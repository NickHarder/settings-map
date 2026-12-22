/**
 * A made-up site's settings page, for the store images and the promo videos: never a real site's
 * look. Only the names of its settings are Instagram's, so the real extension reads it when it is
 * served at Instagram's settings address.
 */

/** The made-up pages' switches. */
const SWITCH_CSS = `
    input { appearance: none; flex: none; width: 46px; height: 26px; margin: 0; border-radius: 13px; background: #a7adb8; }
    input::before { content: ""; display: block; width: 20px; height: 20px; margin: 3px; border-radius: 10px; background: #fff; }
    input:checked { background: #2f6b4a; }
    input:checked::before { margin-left: 23px; }`;

/** One switch of the made-up page. */
interface DemoSwitch {
  readonly label: string;
  readonly detail: string;
  readonly isOn: boolean;
}

/** The page's switches: one already private, two not. */
const DEMO_SWITCHES: readonly DemoSwitch[] = [
  { label: "Private account", detail: "Only people you approve see your posts.", isOn: true },
  { label: "Show activity status", detail: "People see when you were last online.", isOn: true },
  {
    label: "Show account suggestions on profiles",
    detail: "Your account is suggested to strangers.",
    isOn: true,
  },
];

/** The setting the promo videos follow: one of Facebook's, and its private choice is Off. */
export const VIDEO_SETTING = "Relationship status";

/**
 * A made-up page with one switch, for the promo videos. The heading is the one Facebook's page has
 * above this setting, without which Settings Map doesn't mark it.
 *
 * @param fontFaceCss - The family's pinned font, so the page looks the same on every computer.
 * @returns The page's HTML; the switch and its name are in `#row`.
 */
export function oneSwitchPage(fontFaceCss: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Settings</title><style>
    ${fontFaceCss}
    body { margin: 0; background: #fff; color: #20242c; font: 15px/1.45 "Family Inter", sans-serif; }
    #row { box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: 16px; height: 96px; padding: 0 22px; }
    .name { font-weight: 600; font-size: 16px; }
    ${SWITCH_CSS}
  </style></head><body><div id="row"><div class="name">${VIDEO_SETTING}</div>
    <input type="checkbox" role="switch" aria-label="${VIDEO_SETTING}" checked></div>
    <h2>Categories used to reach you</h2></body></html>`;
}

/**
 * The made-up settings page, wide, or narrow in a small window.
 *
 * @param fontFaceCss - The family's pinned font, so the page looks the same on every computer.
 * @returns The page's HTML.
 */
export function demoSettingsPage(fontFaceCss: string): string {
  const rows = DEMO_SWITCHES.map(
    ({
      label,
      detail,
      isOn,
    }) => `<div class="row"><div class="words"><div class="name">${label}</div>
      <div class="detail">${detail}</div></div>
      <input type="checkbox" role="switch" aria-label="${label}" ${isOn ? "checked" : ""}></div>`,
  ).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Settings</title><style>
    ${fontFaceCss}
    * { box-sizing: border-box; }
    body { margin: 0; background: #fff; color: #20242c; font: 15px/1.45 "Family Inter", sans-serif; }
    .page { height: 328px; padding: 20px 28px; }
    h1 { margin: 0 0 6px; font-size: 22px; line-height: 1.25; }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 0; min-height: 78px; }
    .row + .row { border-top: 1px solid #e6e8ec; }
    .name { font-weight: 600; font-size: 16px; }
    .detail { color: #5d6470; font-size: 14px; }
    ${SWITCH_CSS}
    @media (max-width: 480px) { .page { height: 425px; padding: 22px 20px; } .row { min-height: 112px; } }
  </style></head><body><main class="page"><h1>Who can see you</h1>${rows}</main></body></html>`;
}
