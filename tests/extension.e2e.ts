/**
 * Settings Map end to end: the built extension in Chromium, on made-up settings pages served at
 * the sites' addresses (`site-pages.ts`).
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import type { BrowserContext, Page } from "playwright";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  type ExtensionBrowser,
  launchWithExtension,
  marksOn,
  popupOver,
} from "./chrome-extension.ts";
import {
  AMAZON_PAGE,
  accountsCenterPage,
  FACEBOOK_PAGE,
  googleActivityPage,
  INSTAGRAM_PAGE,
  pageOf,
  switchRow,
  TIKTOK_PAGE,
} from "./site-pages.ts";

const AXE_SOURCE = readFileSync(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);

const INSTAGRAM = "https://www.instagram.com/accounts/edit/";
const INSTAGRAM_FEED = "https://www.instagram.com/";
const GOOGLE = "https://myactivity.google.com/personalization/settings/waa";

/** What each address serves; every other address of the web is refused. */
const PAGES: Record<string, string> = {
  "https://www.facebook.com/settings?tab=privacy": FACEBOOK_PAGE,
  "https://accountscenter.instagram.com/ad_preferences/": accountsCenterPage(true),
  [INSTAGRAM]: INSTAGRAM_PAGE,
  [INSTAGRAM_FEED]: INSTAGRAM_PAGE,
  "https://www.tiktok.com/setting": TIKTOK_PAGE,
  [GOOGLE]: googleActivityPage(true),
  "https://www.amazon.com/adprefs": AMAZON_PAGE,
};

let browser: ExtensionBrowser;
let context: BrowserContext;
/** Every request made while a test ran, but for the pages themselves. */
let otherRequests: string[] = [];

beforeAll(async () => {
  browser = await launchWithExtension();
  context = browser.context;
  await context.route(/^https?:/, (route) => {
    const address = route.request().url();
    const body = PAGES[address];
    if (body === undefined) {
      otherRequests.push(address);
      return route.abort();
    }
    return route.fulfill({ contentType: "text/html", body });
  });
});

afterAll(() => context.close());

afterEach(async () => {
  await context.serviceWorkers()[0]?.evaluate(() => chrome.storage.local.clear());
  for (const page of context.pages().slice(1)) {
    await page.close();
  }
  otherRequests = [];
});

/** Open an address in a new tab and give Settings Map time to read it. */
async function opened(address: string, html?: string): Promise<Page> {
  if (html !== undefined) {
    PAGES[address] = html;
  }
  const page = await context.newPage();
  await page.goto(address);
  await page.waitForTimeout(400);
  return page;
}

/** Where the drawn part of the page's one mark starts, in its closed shadow root. */
async function markBox(page: Page): Promise<{ left: number }> {
  const session = await context.newCDPSession(page);
  const { root } = await session.send("DOM.getDocument", { depth: -1, pierce: true });
  type Node = typeof root;
  const find = (node: Node): Node | undefined =>
    node.attributes?.some((words) => words.startsWith("mark "))
      ? node
      : [...(node.children ?? []), ...(node.shadowRoots ?? [])].map(find).find(Boolean);
  const { model } = await session.send("DOM.getBoxModel", { nodeId: find(root)?.nodeId ?? 0 });
  return { left: model.border[0] ?? Number.NaN };
}

/** Where a made-up row's name starts. */
async function nameLeft(page: Page): Promise<number> {
  return (await page.locator(".x3").boundingBox())?.x ?? Number.NaN;
}

/** What the toolbar icon says over a page. */
async function badgeOver(page: Page): Promise<string | undefined> {
  await page.bringToFront();
  return context.serviceWorkers()[0]?.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    return chrome.action.getBadgeText({ tabId: tab?.id ?? 0 });
  });
}

describe("on the sites", () => {
  it.each([
    [
      "https://www.facebook.com/settings?tab=privacy",
      [
        "Private choice: Friends of friends",
        "✓ Private choice",
        "Private choice: No one",
        "Private choice: No one",
        "Private choice: Off",
      ],
    ],
    ["https://accountscenter.instagram.com/ad_preferences/", ["Private choice"]],
    [INSTAGRAM, ["Private choice: On", "Private choice: Off", "✓ Private choice"]],
    ["https://www.tiktok.com/setting", ["✓ Private choice", "Private choice: Off"]],
    [GOOGLE, ["Private choice: Off", "Private choice: Off", "✓ Private choice"]],
    ["https://www.amazon.com/adprefs", ["Private choice"]],
  ])("marks %s", async (address, marks) => {
    const page = await opened(address);
    expect(await marksOn(page)).toEqual(marks);
    expect(otherRequests).toEqual([]);
  });

  it("changes nothing itself, and follows the person's own change", async () => {
    const page = await opened(INSTAGRAM);
    const states = () =>
      page
        .locator("input")
        .evaluateAll((all) => all.map((one) => (one as HTMLInputElement).checked));
    expect(await states()).toEqual([false, true, false, true]);
    expect(await badgeOver(page)).toBe("2");
    await page.locator("input").nth(1).click();
    await page.waitForTimeout(400);
    expect((await marksOn(page))[1]).toBe("✓ Private choice");
    expect(await badgeOver(page)).toBe("1");
  });

  it("lets a press on a mark through to what is under it", async () => {
    const page = await opened("https://www.amazon.com/adprefs");
    await page.locator("settings-map-mark").click({ force: true });
    await page.waitForTimeout(400);
    expect(await marksOn(page)).toEqual(["✓ Private choice"]);
  });

  it("reads nothing on the feed, then marks the settings opened from it, then clears", async () => {
    const page = await opened(INSTAGRAM_FEED);
    expect(await marksOn(page)).toEqual([]);
    await page.evaluate((address) => history.pushState({}, "", address), INSTAGRAM);
    await page.waitForTimeout(400);
    expect(await marksOn(page)).toHaveLength(3);
    await page.evaluate((address) => history.pushState({}, "", address), INSTAGRAM_FEED);
    await page.waitForTimeout(400);
    expect(await marksOn(page)).toEqual([]);
    expect(await badgeOver(page)).toBe("");
  });

  it("counts again on a page the back button brings back as it was", async () => {
    const page = await opened(INSTAGRAM);
    await page.evaluate(() => {
      (window as unknown as { wasKept: boolean }).wasKept = true;
    });
    await page.goto(GOOGLE);
    // The page comes back whole, so there is no loading to wait for.
    await page.goBack({ waitUntil: "commit" });
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => "wasKept" in window)).toBe(true);
    expect(await badgeOver(page)).toBe("2");
  });

  it("marks settings drawn late, and settings drawn again", async () => {
    const page = await opened("https://www.tiktok.com/setting?late", pageOf("<p>Loading</p>"));
    for (const isOn of [true, false]) {
      await page.locator("#root").evaluate(
        (root, html) => {
          root.innerHTML = html;
        },
        switchRow("Personalized ads", isOn),
      );
      await page.waitForTimeout(500);
      expect(await marksOn(page)).toEqual([isOn ? "Private choice: Off" : "✓ Private choice"]);
    }
  });
});

describe("on a hostile page", () => {
  it("gives up on a mark the page keeps taking away", async () => {
    const page = await opened(
      "https://www.tiktok.com/setting?hostile",
      pageOf(`${switchRow("Private account", false)}<script>
        window.removed = 0;
        new MutationObserver(() => document.querySelectorAll("settings-map-mark").forEach((mark) => {
          mark.remove(); window.removed += 1; })).observe(document, { subtree: true, childList: true });
      </script>`),
    );
    await page.waitForTimeout(7000);
    const removed = await page.evaluate(() => (window as unknown as { removed: number }).removed);
    expect(removed).toBeGreaterThan(5);
    expect(removed).toBeLessThan(25);
  });

  it("can't be read or restyled by the page", async () => {
    const page = await opened(
      "https://www.tiktok.com/setting?styled",
      pageOf(`<style>* { font-size: 0 !important; color: red !important; display: block; }</style>
        ${switchRow("Private account", false)}`),
    );
    const mark = page.locator("settings-map-mark");
    expect(await mark.evaluate((host) => [host.shadowRoot, host.textContent])).toEqual([null, ""]);
    expect((await mark.boundingBox())?.height).toBeGreaterThan(15);
  });

  it("draws its marks whole under a policy that refuses styles", async () => {
    const page = await opened(
      "https://www.tiktok.com/setting?policy",
      pageOf(switchRow("Private account", false)).replace(
        "<head>",
        `<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'">`,
      ),
    );
    const box = await page.locator("settings-map-mark").boundingBox();
    expect(box?.height).toBeGreaterThan(18);
    expect(box?.width).toBeGreaterThan(100);
  });

  it("lines a wrapped mark up with its setting's name, and follows the window", async () => {
    const page = await opened(
      "https://www.tiktok.com/setting?wrapped",
      pageOf(
        `<style>* { margin: 0; } .x2 { width: 30vw; }</style>${switchRow("Personalized ads", true)}`,
      ),
    );
    const inset = async (): Promise<number> => (await markBox(page)).left - (await nameLeft(page));
    await page.setViewportSize({ width: 500, height: 400 });
    await page.waitForTimeout(500);
    expect(await inset()).toBeCloseTo(0, 0);
    await page.setViewportSize({ width: 1200, height: 400 });
    await page.waitForTimeout(500);
    expect(await inset()).toBeGreaterThan(100);
  });

  it("draws a mark whole beside a name the page cuts short", async () => {
    const page = await opened(
      "https://www.tiktok.com/setting?short",
      pageOf(`<style>.x3 { display: block; width: 60px; height: 20px; overflow: hidden; white-space: nowrap; }</style>
        ${switchRow("Personalized ads", true)}`),
    );
    const name = await page.locator(".x3").boundingBox();
    const mark = await page.locator("settings-map-mark").boundingBox();
    expect(mark?.y).toBeGreaterThanOrEqual((name?.y ?? 0) + (name?.height ?? 0));
    expect(await marksOn(page)).toEqual(["Private choice: Off"]);
  });

  it("stays quick on a page with thousands of rows that never stops changing", async () => {
    const rows = Array.from({ length: 3000 }, (_unused, index) => switchRow(`Row ${index}`, true));
    const page = await opened(
      "https://www.tiktok.com/setting?long",
      pageOf(`${rows.join("")}${switchRow("Private account", false)}<p id="clock"></p><script>
        setInterval(() => { document.getElementById("clock").textContent = Date.now(); }, 50);
      </script>`),
    );
    const session = await context.newCDPSession(page);
    await session.send("Performance.enable");
    const scriptSeconds = async (): Promise<number> => {
      const { metrics } = await session.send("Performance.getMetrics");
      return metrics.find(({ name }) => name === "TaskDuration")?.value ?? 0;
    };
    const before = await scriptSeconds();
    await page.waitForTimeout(5000);
    const share = ((await scriptSeconds()) - before) / 5;
    console.log(`busy ${(share * 100).toFixed(1)}% of the time on 3,000 rows`);
    expect(share).toBeLessThan(0.25);
    expect(await marksOn(page)).toEqual(["Private choice: On"]);
  });
});

describe("the popup", () => {
  it("lists the page's settings, and turns this site off and on", async () => {
    const page = await opened(INSTAGRAM);
    const popup = await popupOver(browser, page);
    expect(await popup.locator("#summary").textContent()).toBe(
      "2 of 3 settings here aren’t on the private choice. Settings Map doesn’t know 1 other switch here.",
    );
    expect(await popup.locator("#setting-list .name").allTextContents()).toEqual([
      "Private account",
      "Show activity status",
    ]);
    expect(await popup.locator("details[open]").count()).toBe(0);
    await popup.locator("#site-switch").click();
    await popup.waitForTimeout(400);
    expect(await popup.locator("#summary").textContent()).toBe("Off on Instagram.");
    expect(await marksOn(page)).toEqual([]);
    await popup.locator("#site-switch").click();
    await popup.waitForTimeout(400);
    expect(await popup.locator("#setting-list li").count()).toBe(2);
    expect(await marksOn(page)).toHaveLength(3);
  });

  it("turns everything off and on", async () => {
    const page = await opened(GOOGLE);
    const popup = await popupOver(browser, page);
    await popup.locator("#switch").click();
    await popup.waitForTimeout(400);
    expect(await popup.locator("#summary").textContent()).toBe("Off. No page is read or marked.");
    expect(await popup.locator("#site-row").isVisible()).toBe(false);
    expect(await marksOn(page)).toEqual([]);
    expect(await badgeOver(page)).toBe("");
    await popup.locator("#switch").click();
    await popup.waitForTimeout(400);
    expect(await marksOn(page)).toHaveLength(3);
  });

  it("brings a setting into view", async () => {
    const page = await opened(
      "https://www.tiktok.com/setting?far",
      pageOf(`<div style="height:4000px"></div>${switchRow("Personalized ads", true)}`),
    );
    const popup = await popupOver(browser, page);
    await popup.locator("#setting-list button").click();
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(3000);
  });

  it("opens the site's part of the map when there is nothing to list", async () => {
    const popup = await popupOver(browser, await opened(INSTAGRAM_FEED));
    expect(await popup.locator("#summary").textContent()).toBe(
      "This isn’t a settings page. Instagram’s are below.",
    );
    expect(await popup.locator("details[open] summary").textContent()).toBe("Instagram");
  });

  it("says what to do on a page of no site's", async () => {
    const page = await context.newPage();
    const popup = await popupOver(browser, page);
    expect(await popup.locator("#summary").textContent()).toBe(
      "Open a page below. The private choices Settings Map knows will be marked.",
    );
    expect(await popup.locator("#site-row").isVisible()).toBe(false);
  });

  it("works by keyboard", async () => {
    const popup = await popupOver(browser, await opened(INSTAGRAM));
    await popup.locator("#map summary").first().focus();
    await popup.keyboard.press("Enter");
    expect(await popup.locator("details[open] summary").allTextContents()).toEqual(["Facebook"]);
    await popup.keyboard.press("Tab");
    expect(await popup.evaluate(() => document.activeElement?.textContent)).toBe(
      "What other businesses tell Meta",
    );
  });
});

describe("accessibility", () => {
  it.each(["light", "dark"] as const)("passes axe on its own pages, %s", async (colorScheme) => {
    const site = await opened(INSTAGRAM);
    const popup = await popupOver(browser, site);
    const pages = [popup, await context.newPage(), await context.newPage()];
    await pages[1]?.goto(`chrome-extension://${browser.extensionId}/welcome.html`);
    await pages[2]?.goto(`chrome-extension://${browser.extensionId}/privacy.html`);
    for (const page of pages) {
      await page.emulateMedia({ colorScheme });
      await page.waitForTimeout(200);
      await page.evaluate(AXE_SOURCE);
      const violations = await page.evaluate(async () => {
        const { axe } = globalThis as unknown as {
          axe: { run: () => Promise<{ violations: { id: string }[] }> };
        };
        return (await axe.run()).violations.map((violation) => violation.id);
      });
      expect(violations, page.url()).toEqual([]);
    }
  });

  it("tells a screen reader the private choice with the switch's name", async () => {
    const page = await opened("https://www.amazon.com/adprefs");
    const session = await context.newCDPSession(page);
    const { nodes } = await session.send("Accessibility.getFullAXTree");
    const names = nodes
      .filter(({ role }) => role?.value === "radio")
      .map(({ name }) => name?.value);
    expect(names[1]).toMatch(/^Do not show me .* Private choice$/);
  });
});
