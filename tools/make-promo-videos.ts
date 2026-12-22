/**
 * Make Settings Map's promo videos into `store/`, to the family's promo plan: one idea, *They buried
 * the switch. Here's the map.*, opened on the viewer's own problem rather than the logo, with the
 * family's brand codes (the icon in the corner from the first frame, the subtract blade that cuts
 * the old thing in two, the shared end card):
 *
 * - `promo-trailer.mp4`: 30 seconds, 1920x1080, with music (`tools/promo-music.ts`, in F major),
 *   for the listing's YouTube video: five menus open on top of one another on the way to one
 *   switch, as many as a study counted to Facebook's ad setting; the blade cuts a bare settings
 *   page and the marked one flies in; the popup's map; a person turns a switch off; the end card.
 * - `promo-video.mp4`: 15 seconds, 1280x720, with music, for X and LinkedIn: the menus, the
 *   subtract, a person's own press, the end card.
 * - `promo-short.mp4`: the same 15 seconds upright, 1080x1920, for Shorts, Reels and TikTok.
 *
 * The settings page and the popup are pictures of the real, built extension on a made-up page
 * (`tools/promo-shots.ts`); the menus are drawn. Run after `npm run build`:
 *
 *     node tools/make-promo-videos.ts [--stills <directory>]
 *
 * --stills saves two stills of every scene of every cut and encodes nothing, to check the framing.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { beatSeconds, type MusicPlan, promoMusicWav } from "./promo-music.ts";
import { takeShots } from "./promo-shots.ts";
import {
  cornerIconHtml,
  cornerIconShown,
  easings,
  endCardAnimations,
  endCardHtml,
  type FamilyBrand,
  type Filming,
  familyStageCss,
  film,
  flownIn,
  pointerPath,
  pointerPresses,
  pointerSvg,
  poppedIn,
  type StageAnimation,
  sceneShown,
  shownOnCut,
  slammedIn,
  stageSize,
  stills,
  subtractAnimations,
  subtractStrokeHtml,
  uprightStageSize,
} from "./promo-stage.ts";
import { familyFontFaceCss } from "./store-frames.ts";

/** The repository's root, one folder above this tool, and where the videos go. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");
const STORE_FOLDER = join(REPOSITORY_ROOT, "store");

/** Where `--stills` asks the stills to go, if it does. */
const STILLS_ARGUMENT_INDEX = process.argv.indexOf("--stills");
const STILLS_FOLDER =
  STILLS_ARGUMENT_INDEX >= 0 ? process.argv[STILLS_ARGUMENT_INDEX + 1] : undefined;

/** Settings Map's cocoa and sand (`src/icons/icon.svg`). */
const ACCENT_COLOR = "#5f3a2b";
const BRIGHT_ACCENT_COLOR = "#eec3a2";

/** A PNG or SVG as a data address, for an `<img>`. */
function dataAddressOf(bytes: Buffer, mimeType: string): string {
  return `data:${mimeType};base64,${bytes.toString("base64")}`;
}

const BRAND: FamilyBrand = {
  name: "Settings Map",
  iconAddress: dataAddressOf(
    readFileSync(join(REPOSITORY_ROOT, "src/icons/icon.svg")),
    "image/svg+xml",
  ),
  deepAccent: ACCENT_COLOR,
  brightAccent: BRIGHT_ACCENT_COLOR,
  tagline: "They buried the switch. Here\u2019s the map.",
  detail: "On Facebook, Instagram, TikTok, Google and Amazon.",
};

/**
 * What a person presses to reach Facebook's ad setting, in order, as "Navigating Social Media
 * Privacy" (PoPETs 2025, table 1) counted it: five clicks.
 */
const MENUS = [
  "Menu",
  "Settings & privacy",
  "Accounts Center",
  "Ad preferences",
  "Manage info",
] as const;

/** Where the count comes from, on screen beside it. */
const MENUS_SOURCE = "Clicks to Facebook\u2019s ad setting. Source: PoPETs 2025.";

/** The scenes, in order; a cut plays some of them. */
const SCENE_NAMES = ["bury", "swap", "map", "press", "close"] as const;
type SceneName = (typeof SCENE_NAMES)[number];

/** A cut of the video: when each scene starts and ends, its stage, its size and its file. */
interface Cut {
  readonly fileName: string;
  readonly totalSeconds: number;
  readonly upright: boolean;
  readonly scale: number;
  /** Each scene's start and end, in seconds; a scene a cut leaves out is absent. */
  readonly sceneSeconds: Partial<Record<SceneName, readonly [number, number]>>;
}

/** The trailer: the plan's beat sheet. */
const TRAILER_CUT: Cut = {
  fileName: "promo-trailer.mp4",
  totalSeconds: 30,
  upright: false,
  scale: 1.5,
  sceneSeconds: {
    bury: [0, 5],
    swap: [5, 12.5],
    map: [12.5, 18.5],
    press: [18.5, 25],
    close: [25, 30],
  },
};

/** The 15-second cuts: the menus, the swap, the end card. */
const SHORT_SCENES = { bury: [0, 4], swap: [4, 10], close: [10, 15] } as const;
const SHORT_CUT: Cut = {
  fileName: "promo-video.mp4",
  totalSeconds: 15,
  upright: false,
  scale: 1,
  sceneSeconds: SHORT_SCENES,
};
const UPRIGHT_CUT: Cut = {
  fileName: "promo-short.mp4",
  totalSeconds: 15,
  upright: true,
  scale: 1.5,
  sceneSeconds: SHORT_SCENES,
};

/** The swap scene's moments, in seconds from its start in the trailer. */
const SWAP_MOMENTS = { subtract: 0.6, after: 1.2, sub: 2.6, camera: 3.2, press: 4.8 } as const;

/** How long `flownIn` and `slammedIn` take to land, in seconds (`tools/promo-stage.ts`). */
const FLY_IN_SECONDS = 0.5;
const SLAM_SECONDS = 0.15;

/** The music: F major, its parts on the trailer's cuts; D minor under the menus. */
function musicPlanOf(cut: Cut): MusicPlan {
  const swap = cut.sceneSeconds.swap ?? [0, 0];
  const close = cut.sceneSeconds.close ?? [cut.totalSeconds, cut.totalSeconds];
  const trailerSwap = TRAILER_CUT.sceneSeconds.swap ?? [0, 7.5];
  const pace = (swap[1] - swap[0]) / (trailerSwap[1] - trailerSwap[0]);
  const subtractAt = swap[0] + SWAP_MOMENTS.subtract * pace;
  return {
    totalSeconds: cut.totalSeconds,
    problemSeconds: 0,
    fixSeconds: Math.ceil((subtractAt + 0.6) / beatSeconds) * beatSeconds,
    closeSeconds: close[0],
    subtractSeconds: subtractAt,
    problemChords: [
      [50, 53, 57],
      [46, 50, 53],
      [50, 53, 57],
      [45, 49, 52],
    ],
    grooveChords: [
      [53, 57, 60],
      [48, 52, 55],
      [50, 53, 57],
      [46, 50, 53],
    ],
    closingChord: [53, 57, 60],
  };
}

const shots = await takeShots();

/** Where the wide page's second switch is on the stage. */
const PRESSED_SWITCH = { x: 1020, y: 398 } as const;

/** Where things sit on a stage, wide or upright. */
interface Layout {
  readonly width: number;
  readonly height: number;
  readonly captionTop: number;
  /** The first menu; each next one is a step down and to the right. */
  readonly menus: { left: number; top: number; width: number; stepX: number; stepY: number };
  /** The count of clicks beside the menus, or under them. */
  readonly count: { left: number; top: number; width: number };
  /** The settings page in the swap: its pictures, and the top, width and height of its window. */
  readonly page: {
    before: Buffer;
    after: Buffer;
    pressed: Buffer;
    top: number;
    width: number;
    height: number;
  };
  /** The page's second switch, where the pointer presses it in the 15-second cuts. */
  readonly pressedSwitch: { x: number; y: number };
  /** Where the line under the picture goes. */
  readonly subTop: number;
}

const WIDE_LAYOUT: Layout = {
  width: stageSize.width,
  height: stageSize.height,
  captionTop: 60,
  menus: { left: 110, top: 176, width: 480, stepX: 46, stepY: 74 },
  count: { left: 830, top: 220, width: 390 },
  page: {
    before: shots.pageBefore,
    after: shots.pageAfter,
    pressed: shots.pagePressed,
    top: 160,
    width: 900,
    height: 461,
  },
  pressedSwitch: PRESSED_SWITCH,
  subTop: 645,
};
const UPRIGHT_LAYOUT: Layout = {
  width: uprightStageSize.width,
  height: uprightStageSize.height,
  captionTop: 150,
  menus: { left: 50, top: 290, width: 480, stepX: 34, stepY: 88 },
  count: { left: 60, top: 860, width: 600 },
  page: {
    before: shots.narrowBefore,
    after: shots.narrowAfter,
    pressed: shots.narrowPressed,
    top: 270,
    width: 640,
    height: 800,
  },
  pressedSwitch: { x: 602, y: 667 },
  subTop: 1110,
};

/** Where a window onto a picture is, and how much of it shows. */
interface WindowBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** A picture in a window that hides what the camera leaves out; the picture is `<id>-page`. */
function windowHtml(id: string, picture: Buffer, box: WindowBox): string {
  const { left, top, width, height } = box;
  return `<div class="at window" id="${id}" style="left:${left}px;top:${top}px;width:${width}px;height:${height}px"><img
    id="${id}-page" src="${dataAddressOf(picture, "image/png")}" alt="" style="display:block;width:100%"></div>`;
}

/** The pictures beside the captions in the wide-only scenes. */
const SIDE_PICTURE_WIDTH = 660;
const SIDE_PICTURE_LEFT = 1280 - 60 - SIDE_PICTURE_WIDTH;

/** How far the camera goes in on the marked page: no closer, or the switches leave the frame. */
const SWAP_CAMERA = "translateY(0%) scale(1.06)";

/** The popup, larger than its window: the camera goes down it to the map. */
const MAP_WINDOW: WindowBox = {
  left: SIDE_PICTURE_LEFT,
  top: 80,
  width: SIDE_PICTURE_WIDTH,
  height: 560,
};
const MAP_PAN = "translateY(-17%)";

/** The settings page in the press scene. */
const PRESS_WINDOW: WindowBox = { left: 190, top: 160, width: 900, height: 461 };

/** Moves a picture in its window, from its top to the part that matters. */
function pannedTo(
  selector: string,
  startSeconds: number,
  endSeconds: number,
  transform: string,
): StageAnimation {
  return {
    selector,
    keyframes: [
      { at: startSeconds, transform: "translateY(0%) scale(1)", easing: easings.glide },
      { at: endSeconds, transform },
    ],
  };
}

/** The stage for a layout: every scene, the corner icon. */
function stageHtmlOf(layout: Layout, upright: boolean): string {
  const caption = (id: string, text: string): string =>
    `<div class="at centered caption pop" id="${id}" style="top:${layout.captionTop}px">${text}</div>`;
  const sideWords = (id: string, captionText: string, subText: string): string =>
    `<div class="at" style="left:80px;top:220px;width:${SIDE_PICTURE_LEFT - 130}px">
      <div class="caption pop" id="${id}-caption" style="padding:0">${captionText}</div>
      <div class="sub pop" id="${id}-sub" style="padding:0;margin-top:28px">${subText}</div></div>`;
  const { before, after, pressed } = layout.page;
  const strokeBox = {
    left: (layout.width - layout.page.width) / 2,
    top: layout.page.top,
    width: layout.page.width,
    height: layout.page.height,
  };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
  ${familyFontFaceCss(REPOSITORY_ROOT)}
  ${familyStageCss(layout.width, layout.height)}
  .menu { position: absolute; padding: 20px 26px; border-radius: 16px; background: #fff; font-size: 30px; font-weight: 700; display: flex; justify-content: space-between; box-shadow: 0 16px 40px rgba(40, 36, 28, .2); }
  .menu span:last-child { color: #666a76; }
  .count { ${upright ? "text-align: center;" : ""} }
  .count-numbers { position: relative; height: 150px; font-size: 150px; font-weight: 800; letter-spacing: -0.04em; line-height: 150px; color: ${ACCENT_COLOR}; }
  .count-numbers span { position: absolute; left: 0; ${upright ? "right: 0;" : ""} }
  .count-word { font-size: 52px; font-weight: 800; letter-spacing: -0.02em; }
  .count-source { margin-top: 14px; font-size: 22px; font-weight: 500; line-height: 1.35; color: #666a76; }
</style></head><body>
  ${cornerIconHtml(BRAND)}

  <div class="scene" id="bury">
    ${caption("bury-question", "Where\u2019s the switch?")}
    ${caption("bury-answer", "Five clicks down.")}
    ${MENUS.map(
      (name, menuIndex) =>
        `<div class="menu${menuIndex === 0 ? "" : " pop"}" id="menu-${menuIndex}" style="left:${layout.menus.left + menuIndex * layout.menus.stepX}px;top:${layout.menus.top + menuIndex * layout.menus.stepY}px;width:${layout.menus.width}px"><span>${name.replace("&", "&amp;")}</span><span>\u203a</span></div>`,
    ).join("")}
    <div class="at count" style="left:${layout.count.left}px;top:${layout.count.top}px;width:${layout.count.width}px">
      <div class="count-numbers" id="count-numbers">${MENUS.map((_name, menuIndex) => `<span id="tick-${menuIndex}">${menuIndex + 1}</span>`).join("")}</div>
      <div class="count-word">${upright ? "clicks" : "clicks to one switch"}</div>
      <div class="count-source">${MENUS_SOURCE}</div>
    </div>
  </div>

  <div class="scene" id="swap">
    ${windowHtml("swap-before", before, strokeBox)}
    ${windowHtml("swap-after", after, strokeBox)}
    ${windowHtml("swap-pressed", pressed, strokeBox)}
    <div class="at" id="swap-pointer" style="left:0;top:0;opacity:0"><div id="swap-pointer-hand" style="transform-origin:0 0">${pointerSvg}</div></div>
    ${subtractStrokeHtml("swap-stroke", BRAND, strokeBox)}
    ${caption("swap-caption", "Here\u2019s the map.")}
    <div class="at centered sub pop" id="swap-sub" style="top:${layout.subTop}px">The private choice, beside the switch.</div>
  </div>

  ${
    upright
      ? ""
      : `<div class="scene" id="map">
    ${sideWords("map", "The buried pages, in one list.", "Where to go, and what to choose.")}
    ${windowHtml("map-picture", shots.popupMap, MAP_WINDOW)}
  </div>

  <div class="scene" id="press">
    ${caption("press-caption", "It points. You press.")}
    ${windowHtml("press-before", shots.pageAfter, PRESS_WINDOW)}
    ${windowHtml("press-after", shots.pagePressed, PRESS_WINDOW)}
    <div class="at" id="pointer" style="left:0;top:0;opacity:0"><div id="pointer-hand" style="transform-origin:0 0">${pointerSvg}</div></div>
    <div class="at centered sub pop" id="press-sub" style="top:${layout.subTop}px">It never changes a setting for you.</div>
  </div>`
  }

  ${endCardHtml(BRAND, upright)}

  <div class="at" style="left:0;right:0;bottom:0;height:10px;background:${ACCENT_COLOR};z-index:20"></div>
</body></html>`;
}

/** Shows an element at once from one time and hides it at once at another. */
function shownUntil(selector: string, startSeconds: number, endSeconds: number): StageAnimation {
  return {
    selector,
    keyframes: [
      ...(startSeconds > 0 ? [{ at: startSeconds - 0.001, opacity: 0 }] : []),
      { at: startSeconds, opacity: 1 },
      { at: endSeconds - 0.001, opacity: 1 },
      { at: endSeconds, opacity: 0 },
    ],
  };
}

/** Every animation of a cut. A scene's moments are seconds from its start in the trailer. */
function animationsOf(cut: Cut): StageAnimation[] {
  const animations: StageAnimation[] = [];
  const closeStart = cut.sceneSeconds.close?.[0] ?? cut.totalSeconds;
  animations.push(cornerIconShown(closeStart));
  for (const sceneName of SCENE_NAMES) {
    const sceneTimes = cut.sceneSeconds[sceneName];
    if (sceneTimes === undefined) continue;
    const [startSeconds, endSeconds] = sceneTimes;
    const trailerTimes = TRAILER_CUT.sceneSeconds[sceneName] ?? sceneTimes;
    // A shorter cut plays a scene's moments closer together, in the same proportions.
    const pace = (endSeconds - startSeconds) / (trailerTimes[1] - trailerTimes[0]);
    const at = (trailerOffsetSeconds: number): number => startSeconds + trailerOffsetSeconds * pace;
    animations.push(sceneShown(`#${sceneName}`, startSeconds, endSeconds, cut.totalSeconds));
    if (sceneName === "bury") {
      const menuAt = (menuIndex: number): number => at(0.1 + menuIndex * 0.55);
      const answerAt = menuAt(MENUS.length - 1) + 0.5 * pace;
      animations.push(shownUntil("#bury-question", startSeconds, answerAt));
      MENUS.forEach((_name, menuIndex) => {
        if (menuIndex > 0) {
          animations.push(
            poppedIn(`#menu-${menuIndex}`, menuAt(menuIndex), "translate(-70px, -40px)"),
          );
        }
        const from = menuIndex === 0 ? startSeconds : menuAt(menuIndex);
        const until = menuIndex === MENUS.length - 1 ? endSeconds : menuAt(menuIndex + 1);
        animations.push(shownUntil(`#tick-${menuIndex}`, from, until));
      });
      animations.push(slammedIn("#bury-answer", answerAt));
      animations.push({
        selector: "#count-numbers",
        keyframes: [
          { at: answerAt, transform: "scale(1)" },
          { at: answerAt + 0.15, transform: "scale(1.16)" },
          { at: answerAt + 0.4, transform: "scale(1)" },
        ],
      });
    }
    if (sceneName === "swap") {
      animations.push(
        ...subtractAnimations("swap-stroke", at(SWAP_MOMENTS.subtract), ["#swap-before"]),
      );
      animations.push(flownIn("#swap-after", at(SWAP_MOMENTS.after)));
      // The caption slams down in the frame the marked page lands.
      const landsAt = at(SWAP_MOMENTS.after) + FLY_IN_SECONDS;
      animations.push(slammedIn("#swap-caption", landsAt - SLAM_SECONDS));
      animations.push(poppedIn("#swap-sub", at(SWAP_MOMENTS.sub)));
      if (cut.sceneSeconds.press === undefined) {
        // A cut without the press scene shows the press here: the mark turns into a tick.
        const { pressedSwitch } = cut.upright ? UPRIGHT_LAYOUT : WIDE_LAYOUT;
        const { x, y } = pressedSwitch;
        const pressAt = at(SWAP_MOMENTS.press);
        animations.push(
          pointerPath("#swap-pointer", [
            { at: pressAt - 1.3, x: x + 60, y: y + 300, shown: false },
            { at: pressAt - 1.1, x: x + 50, y: y + 270, shown: true },
            { at: pressAt - 0.3, x, y, shown: true },
            { at: pressAt + 0.7, x, y, shown: true },
            { at: pressAt + 1.5, x: x + 40, y: y + 190, shown: true },
          ]),
          pointerPresses("#swap-pointer-hand", [pressAt]),
          shownOnCut("#swap-pressed", pressAt),
        );
      } else {
        // The trailer presses later; here the camera moves in slowly, the switches still in view.
        animations.push(
          { selector: "#swap-pressed", keyframes: [{ at: 0, opacity: 0 }] },
          pannedTo("#swap-after-page", at(SWAP_MOMENTS.camera), endSeconds, SWAP_CAMERA),
        );
      }
    }
    if (sceneName === "map") {
      animations.push(shownOnCut("#map-caption", startSeconds));
      animations.push(poppedIn("#map-picture", at(0.4), "translateY(60px) scale(.94)"));
      animations.push(poppedIn("#map-sub", at(1.4)));
      animations.push(pannedTo("#map-picture-page", at(1.6), at(3.6), MAP_PAN));
    }
    if (sceneName === "press") {
      const pressAt = at(2.4);
      animations.push(shownOnCut("#press-caption", startSeconds));
      animations.push(shownOnCut("#press-before", startSeconds));
      animations.push(
        pointerPath("#pointer", [
          { at: at(0.6), x: 1180, y: 700, shown: false },
          { at: at(0.8), x: 1160, y: 670, shown: true },
          { at: at(2), ...PRESSED_SWITCH, shown: true },
          { at: at(3.2), ...PRESSED_SWITCH, shown: true },
          { at: at(4.6), x: 1130, y: 560, shown: true },
        ]),
      );
      animations.push(pointerPresses("#pointer-hand", [pressAt]));
      animations.push(shownOnCut("#press-after", pressAt));
      animations.push(poppedIn("#press-sub", at(3.2)));
    }
    if (sceneName === "close") {
      animations.push(...endCardAnimations(startSeconds, BRAND.detail !== null));
    }
  }
  return animations;
}

/** Save two stills of every scene of a cut. */
async function saveStills(cut: Cut, filming: Filming, stillsFolder: string): Promise<void> {
  mkdirSync(stillsFolder, { recursive: true });
  const moments = SCENE_NAMES.flatMap((sceneName) => {
    const sceneTimes = cut.sceneSeconds[sceneName];
    if (sceneTimes === undefined) return [];
    const [startSeconds, endSeconds] = sceneTimes;
    return [
      { name: `${sceneName}-a`, seconds: startSeconds + (endSeconds - startSeconds) * 0.3 },
      { name: `${sceneName}-b`, seconds: endSeconds - 0.3 },
    ];
  });
  const pictures = await stills(
    filming,
    moments.map((moment) => moment.seconds),
  );
  pictures.forEach((picture, pictureIndex) => {
    const moment = moments[pictureIndex];
    if (moment !== undefined) {
      writeFileSync(join(stillsFolder, `${cut.fileName}-${moment.name}.png`), picture);
    }
  });
}

for (const cut of [TRAILER_CUT, SHORT_CUT, UPRIGHT_CUT]) {
  const layout = cut.upright ? UPRIGHT_LAYOUT : WIDE_LAYOUT;
  const filming: Filming = {
    stageHtml: stageHtmlOf(layout, cut.upright),
    animations: animationsOf(cut),
    totalSeconds: cut.totalSeconds,
    framesPerSecond: 30,
    scale: cut.scale,
    outputPath: join(STORE_FOLDER, cut.fileName),
    ...(cut.upright ? { stage: uprightStageSize } : {}),
    ...(STILLS_FOLDER === undefined ? { musicWav: promoMusicWav(musicPlanOf(cut)) } : {}),
  };
  if (STILLS_FOLDER !== undefined) {
    await saveStills(cut, filming, STILLS_FOLDER);
    continue;
  }
  await film(filming);
  console.log(`store/${cut.fileName}`);
}
