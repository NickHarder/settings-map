/**
 * Draw the Chrome Web Store images into `store/images/` from the real, built extension, in the
 * family's shared frames (`tools/store-frames.ts`) and in the brand guide's order: (1) the effect,
 * the marks on a settings page; (2) the page without and with them; (3) the popup's map; (4) the
 * popup's list of what is left and this site's switch; (5) privacy. Then the 440x280 small promo
 * tile and the 1400x560 marquee tile. The settings page is made up (`tools/demo-settings.ts`).
 *
 * Run after `npm run build`: `node tools/make-store-images.ts` (needs Playwright's Chromium).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium, type Page } from "playwright";

import { takeShots } from "./promo-shots.ts";
import {
  beforeAfterPictures,
  cardPicture,
  croppedPicture,
  type FamilyMember,
  familyClosingLine,
  familyFontFaceCss,
  marqueeTilePage,
  marqueeTileSizeInPixels,
  pictureAreaHeightInPixels,
  privacyFactsPicture,
  screenshotPage,
  screenshotSizeInPixels,
  smallTilePage,
  smallTileSizeInPixels,
} from "./store-frames.ts";

/** The repository's root, one folder above this tool. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");

/** Where the images go. */
const STORE_IMAGES_FOLDER = join(REPOSITORY_ROOT, "store", "images");

/** Settings Map's deep accent, as in `src/icons/icon.svg`. */
const ACCENT_COLOR = "#5f3a2b";

/** A PNG as a data address. */
function dataAddressOf(png: Buffer): string {
  return `data:image/png;base64,${png.toString("base64")}`;
}

/** Draw one page of HTML at a size and return it as a PNG, once its pinned font has loaded. */
async function drawImage(
  page: Page,
  size: { width: number; height: number },
  pageHtml: string,
): Promise<Buffer> {
  await page.setViewportSize(size);
  await page.setContent(pageHtml);
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot();
}

/** Write one image into `store/images/`. */
function writeStoreImage(fileName: string, image: Buffer): void {
  writeFileSync(join(STORE_IMAGES_FOLDER, fileName), image);
  console.log(`store/images/${fileName}`);
}

/** The made-up page's size in the wide window, in CSS pixels (`tools/demo-settings.ts`). */
const PAGE_WIDTH = 640;
const PAGE_HEIGHT = 296;

/** The popup's width in CSS pixels, its first places on the map, and its list with the switches. */
const POPUP_WIDTH = 320;
const POPUP_MAP = { x: 0, y: 150, width: POPUP_WIDTH, height: 214 } as const;
const POPUP_LIST = { x: 0, y: 44, width: POPUP_WIDTH, height: 262 } as const;

/** Draw every store image. */
async function main(): Promise<void> {
  mkdirSync(STORE_IMAGES_FOLDER, { recursive: true });
  const shots = await takeShots();
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const iconSvg = readFileSync(join(REPOSITORY_ROOT, "src/icons/icon.svg"), "utf8");
  const settingsMap: FamilyMember = {
    name: "Settings Map",
    deepAccent: ACCENT_COLOR,
    iconDataUrl: `data:image/svg+xml;base64,${Buffer.from(iconSvg).toString("base64")}`,
  };
  const fontFaceCss = familyFontFaceCss(REPOSITORY_ROOT);
  const screenshot = (
    headline: string,
    subline: string | null,
    pictureHtml: string,
  ): Promise<Buffer> =>
    drawImage(
      page,
      screenshotSizeInPixels,
      screenshotPage(fontFaceCss, headline, subline, pictureHtml),
    );
  try {
    writeStoreImage(
      "screenshot-1-effect.png",
      await screenshot(
        "See the private choice beside the switch.",
        "On Facebook, Instagram, TikTok, Google and Amazon.",
        croppedPicture(
          dataAddressOf(shots.pageAfter),
          PAGE_WIDTH,
          { x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT },
          1.75,
        ),
      ),
    );
    writeStoreImage(
      "screenshot-2-before-after.png",
      await screenshot(
        "Know which way is private.",
        "A tick when it\u2019s already set that way.",
        beforeAfterPictures(
          settingsMap,
          dataAddressOf(shots.firstTwoBefore),
          dataAddressOf(shots.firstTwoAfter),
          pictureAreaHeightInPixels.withSubline,
        ),
      ),
    );
    writeStoreImage(
      "screenshot-3-popup.png",
      await screenshot(
        "Find the settings they buried.",
        "Where to go on each site, and what to choose.",
        croppedPicture(dataAddressOf(shots.popupMap), POPUP_WIDTH, POPUP_MAP, 2.35),
      ),
    );
    writeStoreImage(
      "screenshot-4-control.png",
      await screenshot(
        "You make every change.",
        "See what\u2019s left, or turn it off on any site.",
        croppedPicture(dataAddressOf(shots.popupList), POPUP_WIDTH, POPUP_LIST, 1.95),
      ),
    );
    writeStoreImage(
      "screenshot-5-privacy.png",
      await screenshot(
        familyClosingLine,
        null,
        privacyFactsPicture(settingsMap, [
          "No account.",
          "No server and no analytics.",
          "Your settings are read, never saved.",
          "It never presses a switch.",
        ]),
      ),
    );
    writeStoreImage(
      "promo-tile-440x280.png",
      await drawImage(page, smallTileSizeInPixels, smallTilePage(fontFaceCss, settingsMap)),
    );
    writeStoreImage(
      "marquee-tile-1400x560.png",
      await drawImage(
        page,
        marqueeTileSizeInPixels,
        marqueeTilePage(
          fontFaceCss,
          settingsMap,
          cardPicture(dataAddressOf(shots.namesAfter), 720, 440),
        ),
      ),
    );
  } finally {
    await browser.close();
  }
}

await main();
