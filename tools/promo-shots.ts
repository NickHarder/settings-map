/**
 * The pictures Settings Map's store images and promo videos are made of, taken from the real, built
 * extension in Chromium on a made-up settings page (`tools/demo-settings.ts`): the page without and
 * with the marks, wide and narrow, after its owner turned a switch off, and the popup.
 */
import { join } from "node:path";

import { launchWithExtension, marksOn, popupOver } from "../tests/chrome-extension.ts";
import { demoSettingsPage } from "./demo-settings.ts";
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

/** Every picture the store images and videos use, at two device pixels to a CSS pixel. */
export interface Shots {
  readonly pageBefore: Buffer;
  readonly pageAfter: Buffer;
  /** The marked page once the activity status was turned off by hand. */
  readonly pagePressed: Buffer;
  /** The page as wide as the marquee tile's card, with its marks and its switches. */
  readonly tileAfter: Buffer;
  /** The narrow page's first two settings. */
  readonly firstTwoBefore: Buffer;
  readonly firstTwoAfter: Buffer;
  readonly narrowBefore: Buffer;
  readonly narrowAfter: Buffer;
  /** The narrow page once the activity status was turned off by hand. */
  readonly narrowPressed: Buffer;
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
    const pageBefore = await picture(WIDE_WINDOW, false);
    const narrowBefore = await picture(NARROW_WINDOW, false);
    const firstTwoBefore = await page.screenshot({ clip: FIRST_TWO_CLIP });
    const narrowAfter = await picture(NARROW_WINDOW, true);
    const firstTwoAfter = await page.screenshot({ clip: FIRST_TWO_CLIP });
    const tileAfter = await picture(TILE_WINDOW, true);
    const pageAfter = await picture(WIDE_WINDOW, true);
    const listPopup = await popupOver(browser, page);
    const popupList = await listPopup.locator("body").screenshot();
    await listPopup.close();
    await page.getByLabel("Show activity status").click();
    await page.mouse.move(0, 0);
    const pagePressed = await picture(WIDE_WINDOW, true);
    const narrowPressed = await picture(NARROW_WINDOW, true);

    const mapPopup = await popupOver(browser, await context.newPage());
    await mapPopup.locator("#map summary").first().click();
    await mapPopup.mouse.move(0, 0);
    const popupMap = await mapPopup.locator("body").screenshot();
    return {
      pageBefore,
      pageAfter,
      pagePressed,
      tileAfter,
      firstTwoBefore,
      firstTwoAfter,
      narrowBefore,
      narrowAfter,
      narrowPressed,
      popupList,
      popupMap,
    };
  } finally {
    await context.close();
  }
}
