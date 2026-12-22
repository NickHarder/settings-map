/**
 * The built extension in Chromium, for the end-to-end test and the store images: launching it,
 * and reading its marks, whose closed shadow roots the page (and Playwright) can't reach.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type BrowserContext, chromium, type Page } from "playwright";

/** The built extension. */
const BUILT_EXTENSION_FOLDER = join(import.meta.dirname, "..", "dist");

/** A browser with the extension in it. */
export interface ExtensionBrowser {
  readonly context: BrowserContext;
  readonly extensionId: string;
}

/** Launch Chromium with the built extension and a new, empty profile. */
export async function launchWithExtension(
  options: { readonly deviceScaleFactor?: number } = {},
): Promise<ExtensionBrowser> {
  const context = await chromium.launchPersistentContext(
    mkdtempSync(join(tmpdir(), "settings-map-profile-")),
    {
      channel: "chromium",
      locale: "en-US",
      colorScheme: "light",
      // Playwright turns this off; people's Chrome brings pages back from it.
      ignoreDefaultArgs: ["--disable-back-forward-cache"],
      ...options,
      args: [
        `--disable-extensions-except=${BUILT_EXTENSION_FOLDER}`,
        `--load-extension=${BUILT_EXTENSION_FOLDER}`,
      ],
    },
  );
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  return { context, extensionId: new URL(worker.url()).host };
}

/** A node of the DevTools protocol's document. */
interface DomNode {
  readonly nodeName: string;
  readonly nodeValue?: string;
  readonly attributes?: readonly string[];
  readonly children?: readonly DomNode[];
  readonly shadowRoots?: readonly DomNode[];
}

/** Every node under a node, shadow roots included. */
function nodesUnder(node: DomNode): DomNode[] {
  return [node, ...[...(node.children ?? []), ...(node.shadowRoots ?? [])].flatMap(nodesUnder)];
}

/** The words of a node, a space between its parts, a stylesheet's left out. */
function wordsUnder(node: DomNode): string {
  if (node.nodeName === "STYLE") {
    return "";
  }
  return node.nodeName === "#text"
    ? (node.nodeValue ?? "")
    : [...(node.children ?? []), ...(node.shadowRoots ?? [])].map(wordsUnder).join(" ");
}

/** Read every mark on a page, in its order. */
export async function marksOn(page: Page): Promise<string[]> {
  const session = await page.context().newCDPSession(page);
  try {
    const { root } = (await session.send("DOM.getDocument", { depth: -1, pierce: true })) as {
      root: DomNode;
    };
    return nodesUnder(root)
      .filter((node) => node.nodeName === "SETTINGS-MAP-MARK")
      .map((host) => wordsUnder(host).replace(/\s+/g, " ").trim());
  } finally {
    await session.detach();
  }
}

/**
 * Open the popup in a tab of its own, told that another tab is the one in front.
 *
 * @param browser - The browser with the extension.
 * @param frontPage - The page the popup is opened over.
 */
export async function popupOver(browser: ExtensionBrowser, frontPage: Page): Promise<Page> {
  const worker = browser.context.serviceWorkers()[0];
  await frontPage.bringToFront();
  const frontTab = await worker?.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    return tab?.id;
  });
  const popup = await browser.context.newPage();
  await popup.addInitScript((id) => {
    if (globalThis.chrome?.tabs !== undefined) {
      chrome.tabs.query = (async () => [{ id }]) as unknown as typeof chrome.tabs.query;
    }
  }, frontTab);
  await popup.setViewportSize({ width: 320, height: 600 });
  await popup.goto(`chrome-extension://${browser.extensionId}/popup.html`);
  await popup.locator("#map details").first().waitFor();
  await popup.waitForTimeout(150);
  return popup;
}
