/**
 * The toolbar popup: the main switch, what is on the page in front, this site's switch, and the
 * map of where each site keeps its settings (`map.ts`). What it says of the page comes from
 * `popup-view.ts`.
 */
import { MAP, type Place } from "./map.ts";
import type { PageReport, ReportRequest, ShowRequest } from "./messages.ts";
import { pageView, type SettingLine } from "./popup-view.ts";
import { isOnAt, SITES_OFF_KEY, SWITCH_KEY, type Switches, switchesFrom } from "./settings.ts";
import { SITE_NAMES, SITES, type Site } from "./sites.ts";

/** Thrown when the popup's page lacks an element its script draws into. */
class PopupElementMissingError extends Error {
  override readonly name = "PopupElementMissingError";
}

/** Return the popup's element with this id, of the expected kind. */
function popupElement<ElementKind extends HTMLElement>(
  elementId: string,
  elementKind: new () => ElementKind,
): ElementKind {
  const element = document.getElementById(elementId);
  if (!(element instanceof elementKind)) {
    throw new PopupElementMissingError(`popup.html has no #${elementId}: rebuild the extension.`);
  }
  return element;
}

const mainSwitch = popupElement("switch", HTMLButtonElement);
const summaryLine = popupElement("summary", HTMLParagraphElement);
const settingList = popupElement("setting-list", HTMLUListElement);
const siteRow = popupElement("site-row", HTMLElement);
const siteLabel = popupElement("site-label", HTMLSpanElement);
const siteSwitch = popupElement("site-switch", HTMLButtonElement);
const mapElement = popupElement("map", HTMLDivElement);

/** How long to wait for the page to read itself again after a switch. */
const PAGE_ANSWERS_MILLISECONDS = 150;

/** The tab in front when the popup opened. */
let frontTabId: number | undefined;

/** Ask the page in front what is on it; null when Settings Map isn't on that page. */
async function reportOfPage(): Promise<PageReport | null> {
  if (frontTabId === undefined) {
    return null;
  }
  const request: ReportRequest = { kind: "report" };
  try {
    const report: PageReport | undefined = await chrome.tabs.sendMessage(frontTabId, request);
    return report ?? null;
  } catch {
    // Chrome answers so when no content script is listening there.
    return null;
  }
}

/** Set a pill switch. */
function drawSwitch(control: HTMLButtonElement, isOn: boolean): void {
  control.textContent = isOn ? "On" : "Off";
  control.setAttribute("aria-checked", String(isOn));
}

/** Draw one setting of the page, with a way to bring it into view. */
function settingItem(line: SettingLine): HTMLLIElement {
  const label = document.createElement("span");
  label.className = "name";
  label.textContent = line.label;
  const detail = document.createElement("span");
  detail.className = "detail";
  detail.textContent = line.detail;
  const words = document.createElement("div");
  words.append(label, detail);
  const show = document.createElement("button");
  show.type = "button";
  show.textContent = "Show";
  show.setAttribute("aria-label", `Show ${line.label} on the page`);
  show.addEventListener("click", () =>
    run(async () => {
      if (frontTabId !== undefined) {
        const request: ShowRequest = { kind: "show", index: line.index };
        await chrome.tabs.sendMessage(frontTabId, request);
      }
      window.close();
    }),
  );
  const item = document.createElement("li");
  item.append(words, show);
  return item;
}

/** Draw one place of the map: a link, and what to press and choose there. */
function placeItem(place: Place): HTMLLIElement {
  const link = document.createElement("a");
  link.href = place.address;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = place.name;
  const item = document.createElement("li");
  item.className = "place";
  item.append(link);
  for (const [verb, words] of [
    ["Then open", place.path],
    ["Choose", place.choose],
  ]) {
    if (words !== null) {
      const detail = document.createElement("span");
      detail.className = "detail";
      detail.textContent = `${verb}: ${words}`;
      item.append(detail);
    }
  }
  return item;
}

/** Draw the map, one site open at a time, `openSite` to begin with. */
function drawMap(openSite: Site | null): void {
  mapElement.replaceChildren(
    ...SITES.map((site) => {
      const name = document.createElement("summary");
      name.textContent = SITE_NAMES[site];
      const places = document.createElement("ul");
      places.append(...MAP[site].map(placeItem));
      const group = document.createElement("details");
      group.name = "site";
      group.open = site === openSite;
      group.append(name, places);
      return group;
    }),
  );
}

/** Read the switches. */
async function readSwitches(): Promise<Switches> {
  return switchesFrom(await chrome.storage.local.get([SWITCH_KEY, SITES_OFF_KEY]));
}

/** Draw everything but the map; return the page's report. */
async function draw(): Promise<PageReport | null> {
  const [switches, report] = await Promise.all([readSwitches(), reportOfPage()]);
  const view = pageView(switches, report);
  drawSwitch(mainSwitch, switches.isOn);
  summaryLine.textContent = view.summary;
  settingList.replaceChildren(...view.lines.map(settingItem));
  settingList.hidden = view.lines.length === 0;
  siteRow.hidden = report === null || !switches.isOn;
  if (report !== null) {
    siteLabel.textContent = `On ${SITE_NAMES[report.site]}`;
    drawSwitch(siteSwitch, isOnAt(switches, report.site));
  }
  return report;
}

/** Do something the person asked for, and say so when it can't be done. */
function run(action: () => Promise<void>): void {
  action().catch((error: unknown) => {
    console.error("Settings Map's popup failed:", error);
    summaryLine.textContent = "That didn’t work. Reload the page and try again.";
  });
}

/** Store a switch, let the page act on it, and draw again. */
async function store(values: Record<string, unknown>): Promise<void> {
  await chrome.storage.local.set(values);
  await new Promise((resolve) => setTimeout(resolve, PAGE_ANSWERS_MILLISECONDS));
  await draw();
}

mainSwitch.addEventListener("click", () =>
  run(async () => store({ [SWITCH_KEY]: !(await readSwitches()).isOn })),
);

siteSwitch.addEventListener("click", () =>
  run(async () => {
    const [{ sitesOff }, report] = await Promise.all([readSwitches(), reportOfPage()]);
    if (report !== null) {
      const { site } = report;
      const turnedOff = sitesOff.includes(site)
        ? sitesOff.filter((siteOff) => siteOff !== site)
        : [...sitesOff, site];
      await store({ [SITES_OFF_KEY]: turnedOff });
    }
  }),
);

run(async () => {
  const [frontTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  frontTabId = frontTab?.id;
  drawMap(null);
  const report = await draw();
  // With a list of this page's settings above it, the map can wait closed.
  drawMap(settingList.hidden ? (report?.site ?? null) : null);
});
