/**
 * The content script, on the five sites. On a settings page it reads the settings it knows
 * (`settings-reader.ts`), marks the more private choice of each (`marks.ts`), and tells the toolbar
 * icon how many are on the less private one. It reads again when the page changes.
 *
 * It never presses, ticks or sends anything. These sites open their settings without loading a
 * page, so it is on their other pages too, where it reads the address and nothing else.
 */
import { settingsOf } from "./catalogue.ts";
import { Marks } from "./marks.ts";
import type { CountNotice, PageReport } from "./messages.ts";
import { isOnAt, SITES_OFF_KEY, SWITCH_KEY, switchesFrom } from "./settings.ts";
import { countUnknownSwitches, type Reading, readSettings } from "./settings-reader.ts";
import { isSettingsAddress, siteOf } from "./sites.ts";

/** The shortest wait between two readings of a page that keeps changing. */
const SHORTEST_GAP_MILLISECONDS = 200;

/** How much longer than the last reading took to wait, so reading takes a twentieth of the time. */
const GAP_PER_READING = 19;

/** The attributes a change of a setting shows in. */
const WATCHED_ATTRIBUTES = ["aria-checked", "aria-label", "checked", "hidden", "open", "style"];

const site = siteOf(location.href);
const marks = new Marks();

/** What the page showed when it was last read, in the page's order. */
let readings: readonly Reading[] = [];
let isOn = false;
let lastCount = 0;
let gapMilliseconds = SHORTEST_GAP_MILLISECONDS;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Say whether the page is in English. A page that doesn't say is taken to be. */
function isEnglishPage(): boolean {
  const { lang } = document.documentElement;
  return lang === "" || /^en\b/i.test(lang);
}

/** How many of the page's settings are on the less private choice, a setting counted once. */
function lessPrivateCount(): number {
  return reported().filter(({ state }) => state === "less-private").length;
}

/** The readings as the popup lists them: one for each setting, though it has several marks. */
function reported(): readonly Reading[] {
  return readings.filter(
    (reading, index) => readings.findIndex(({ label }) => label === reading.label) === index,
  );
}

/** Put readings in the order they are met on the page. */
function inPageOrder(unordered: readonly Reading[]): Reading[] {
  return [...unordered].sort((first, second) =>
    first.anchor.compareDocumentPosition(second.anchor) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
}

/** Say whether this is a page to read: a settings page, with Settings Map on. */
function isPageToRead(): boolean {
  return isOn && isSettingsAddress(location.href);
}

/** Read the page and mark it, or clear it when it isn't one to mark. */
function readPage(): void {
  timer = undefined;
  const startedAt = performance.now();
  readings =
    site !== null && isPageToRead()
      ? inPageOrder(readSettings(document.body, settingsOf(site)))
      : [];
  marks.show(readings);
  // Drop the notes of the marks just drawn, or they would set off another reading.
  observer.takeRecords();
  gapMilliseconds = Math.max(
    SHORTEST_GAP_MILLISECONDS,
    (performance.now() - startedAt) * GAP_PER_READING,
  );
  const count = lessPrivateCount();
  if (count !== lastCount) {
    lastCount = count;
    tellCount(count);
  }
}

/** Tell the service worker the count; once the extension is updated there is no one to tell. */
function tellCount(lessPrivate: number): void {
  if (chrome.runtime?.id === undefined) {
    stop();
    return;
  }
  const notice: CountNotice = { kind: "count", lessPrivate };
  chrome.runtime.sendMessage(notice).catch(() => undefined);
}

/** Read the page soon, once for however many changes come before then. */
function readSoon(): void {
  timer ??= setTimeout(readPage, gapMilliseconds);
}

const observer = new MutationObserver(readSoon);

/** Stop watching the page. */
function stop(): void {
  observer.disconnect();
  document.removeEventListener("change", readSoon, true);
  removeEventListener("resize", readSoon);
  clearTimeout(timer);
  timer = undefined;
}

/** Watch the page if it is a settings page and Settings Map is on; otherwise leave it alone. */
function watchOrLeave(): void {
  stop();
  if (isPageToRead()) {
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: WATCHED_ATTRIBUTES,
    });
    // A native switch changes without changing the page's markup.
    document.addEventListener("change", readSoon, true);
    // A mark can wrap to a line of its own in a narrower window, or back.
    addEventListener("resize", readSoon);
  }
  readPage();
}

/** Read the switches from storage and act on them. */
async function applySwitches(): Promise<void> {
  const switches = switchesFrom(await chrome.storage.local.get([SWITCH_KEY, SITES_OFF_KEY]));
  isOn = site !== null && isOnAt(switches, site);
  watchOrLeave();
}

chrome.runtime.onMessage.addListener(
  (message: unknown, sender, respond: (report: PageReport) => void) => {
    if (sender.id !== chrome.runtime.id) {
      return;
    }
    if (typeof message !== "object" || message === null || !("kind" in message)) {
      return;
    }
    if (message.kind === "show") {
      if (
        "index" in message &&
        typeof message.index === "number" &&
        Number.isInteger(message.index) &&
        message.index >= 0
      ) {
        const reading = reported()[message.index];
        if (reading !== undefined) {
          marks.hostOf(reading).scrollIntoView({ block: "center" });
        }
      }
      return;
    }
    if (message.kind === "report" && site !== null) {
      respond({
        site,
        isSettingsPage: isSettingsAddress(location.href),
        isEnglish: isEnglishPage(),
        settings: reported().map(({ label, choiceWords, state }) => ({
          label,
          choiceWords,
          state,
        })),
        unknownSwitches: isPageToRead() ? countUnknownSwitches(document.body, settingsOf(site)) : 0,
      });
    }
  },
);

chrome.storage.onChanged.addListener((changes) => {
  if (SWITCH_KEY in changes || SITES_OFF_KEY in changes) {
    void applySwitches();
  }
});

// Chrome clears the icon's count when a tab moves on, and going back can bring this page back as it was.
addEventListener("pageshow", ({ persisted }) => {
  if (persisted) {
    tellCount(lastCount);
  }
});

navigation.addEventListener("currententrychange", watchOrLeave);

void applySwitches();
