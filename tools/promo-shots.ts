/**
 * The pictures Settings Map's store images and promo videos are made of, taken from the real, built
 * extension in Chromium on made-up settings pages (`tools/demo-settings.ts`): for the images, the
 * page without and with the marks, and the popup; for the videos, one marked switch before and
 * after its owner turns it off.
 */
import { join } from "node:path";

import { launchWithExtension, marksOn, popupOver } from "../tests/chrome-extension.ts";
import { demoSettingsPage, oneSwitchPage, VIDEO_SETTING } from "./demo-settings.ts";
import { familyFontFaceCss } from "./store-frames.ts";

/** The repository's root, one folder above this tool. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");

/** Where the made-up page is served. */
const DEMO_ADDRESS = "https://www.instagram.com/accounts/edit/";

/** The windows the page is taken in, wide and narrow, and the parts of them used alone. */
const WIDE_WINDOW = { width: 640, height: 328 } as const;
const TILE_WINDOW = { width: 520, height: 318 } as const;
const NARROW_WINDOW = { width: 340, height: 425 } as const;
const FIRST_TWO_CLIP = { x: 0, y: 0, width: 340, height: 292 } as const;

/** How long the extension is given to read a page again. */
const READING_MILLISECONDS = 500;

/** Every picture the store images use, at two device pixels to a CSS pixel. */
export interface Shots {
  readonly pageAfter: Buffer;
  /** The page as wide as the marquee tile's card, with its marks and its switches. */
  readonly tileAfter: Buffer;
  /** The narrow page's first two settings. */
  readonly firstTwoBefore: Buffer;
  readonly firstTwoAfter: Buffer;
  /** The popup over the made-up page, and over no site's page with Facebook's part open. */
  readonly popupList: Buffer;
  readonly popupMap: Buffer;
}

/** Take the pictures from the built extension in `dist/`. */
export async function takeShots(): Promise<Shots> {
  const browser = await launchWithExtension({ deviceScaleFactor: 2 });
  const { context } = browser;
  try {
    const body = demoSettingsPage(familyFontFaceCss(REPOSITORY_ROOT));
    await context.route("https://www.instagram.com/**", (route) =>
      route.fulfill({ contentType: "text/html", body }),
    );
    const switchTo = (isOn: boolean) =>
      context
        .serviceWorkers()[0]
        ?.evaluate((value) => chrome.storage.local.set({ settingsMapIsOn: value }), isOn);
    const page = await context.newPage();
    const picture = async (
      window: { readonly width: number; readonly height: number },
      isMarked: boolean,
    ): Promise<Buffer> => {
      await switchTo(isMarked);
      await page.setViewportSize(window);
      await page.waitForTimeout(READING_MILLISECONDS);
      const marks = await marksOn(page);
      if (marks.length !== (isMarked ? 3 : 0)) {
        throw new Error(`the made-up page has these marks: ${marks.join(", ")}`);
      }
      return page.screenshot();
    };
    await page.goto(DEMO_ADDRESS);
    await picture(NARROW_WINDOW, false);
    const firstTwoBefore = await page.screenshot({ clip: FIRST_TWO_CLIP });
    await picture(NARROW_WINDOW, true);
    const firstTwoAfter = await page.screenshot({ clip: FIRST_TWO_CLIP });
    const tileAfter = await picture(TILE_WINDOW, true);
    const pageAfter = await picture(WIDE_WINDOW, true);
    const listPopup = await popupOver(browser, page);
    const popupList = await listPopup.locator("body").screenshot();
    await listPopup.close();

    const mapPopup = await popupOver(browser, await context.newPage());
    await mapPopup.locator("#map summary").first().click();
    await mapPopup.mouse.move(0, 0);
    const popupMap = await mapPopup.locator("body").screenshot();
    return {
      pageAfter,
      tileAfter,
      firstTwoBefore,
      firstTwoAfter,
      popupList,
      popupMap,
    };
  } finally {
    await context.close();
  }
}

/** The row of the videos' switch, in CSS pixels: wide, and narrow enough to wrap its mark. */
export const SWITCH_ROW = { wideWidth: 400, narrowWidth: 300, height: 96 } as const;

/** The videos' one switch, marked by the extension, before and after its owner turns it off. */
export interface SwitchShots {
  readonly on: Buffer;
  readonly off: Buffer;
}

/** Take the pictures of the videos' switch, wide and narrow, at four device pixels to one. */
export async function takeSwitchShots(): Promise<{ wide: SwitchShots; narrow: SwitchShots }> {
  const browser = await launchWithExtension({ deviceScaleFactor: 4 });
  const { context } = browser;
  try {
    const body = oneSwitchPage(familyFontFaceCss(REPOSITORY_ROOT));
    await context.route("https://accountscenter.facebook.com/**", (route) =>
      route.fulfill({ contentType: "text/html", body }),
    );
    const take = async (width: number): Promise<SwitchShots> => {
      const page = await context.newPage();
      await page.setViewportSize({ width, height: 400 });
      await page.goto("https://accountscenter.facebook.com/ad_preferences/");
      const picture = async (mark: string): Promise<Buffer> => {
        await page.waitForTimeout(READING_MILLISECONDS);
        const marks = await marksOn(page);
        if (marks.join() !== mark) {
          throw new Error(`the made-up switch has these marks: ${marks.join(", ")}`);
        }
        return page.locator("#row").screenshot();
      };
      const on = await picture("Private choice: Off");
      await page.getByLabel(VIDEO_SETTING).click();
      await page.mouse.move(0, 399);
      return { on, off: await picture("✓ Private choice") };
    };
    return { wide: await take(SWITCH_ROW.wideWidth), narrow: await take(SWITCH_ROW.narrowWidth) };
  } finally {
    await context.close();
  }
}
