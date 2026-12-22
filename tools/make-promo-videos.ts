/**
 * Make Settings Map's promo videos into `store/`, to the family's slower, plainer plan (the brand
 * kit's "Fourth update"): one story about one setting, one thing moving at a time, and time to read
 * every word. The family's brand codes stay: the icon in the corner, the subtract blade, the end card.
 *
 * - `promo-trailer.mp4`: 30 seconds, 1920x1080, with music (`tools/promo-music.ts`, in F major):
 *   an ad that knows you're engaged; the switch for it, five menus down; the blade cuts the menus
 *   away and leaves the switch with its mark; a person turns it off and the mark becomes a tick.
 * - `promo-video.mp4`: 15 seconds, 1280x720, for X and LinkedIn: the menus, the mark, the press.
 * - `promo-short.mp4`: the same 15 seconds upright, 1080x1920, for Shorts, Reels and TikTok.
 *
 * The switch and its marks are pictures of the real, built extension on a made-up page
 * (`tools/promo-shots.ts`); the profile, the ad and the menus are drawn. Run after `npm run build`:
 *
 *     node tools/make-promo-videos.ts [--stills <directory>]
 *
 * --stills saves two stills of every scene of every cut and encodes nothing, to check the framing.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { beatSeconds, type MusicPlan, promoMusicWav } from "./promo-music.ts";
import { SWITCH_ROW, type SwitchShots, takeSwitchShots } from "./promo-shots.ts";
import {
  cornerIconHtml,
  cornerIconShown,
  endCardAnimations,
  endCardHtml,
  type FamilyBrand,
  type Filming,
  familyStageCss,
  film,
  formatProblems,
  pointerPath,
  pointerPresses,
  pointerSvg,
  poppedIn,
  type StageAnimation,
  shownOnCut,
  shownPlainly,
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
  detail: "Shows the private choice in settings.",
};

/**
 * What a person presses to reach Facebook's ad settings, in order, as "Navigating Social Media
 * Privacy" (PoPETs 2025, table 1) counted it. The switch the videos show is on the last one.
 */
const MENUS = [
  "Menu",
  "Settings & privacy",
  "Accounts Center",
  "Ad preferences",
  "Manage info",
] as const;

/** The scenes, in order; the 15-second cuts leave the first out. */
const SCENE_NAMES = ["ad", "menus", "mark", "press", "close"] as const;
type SceneName = (typeof SCENE_NAMES)[number];

/** A cut of the video: its captions, when each scene starts, its stage, its size and its file. */
interface Cut {
  readonly fileName: string;
  readonly totalSeconds: number;
  readonly upright: boolean;
  readonly scale: number;
  /** Each scene's start, in seconds; a scene a cut leaves out is absent. */
  readonly startSeconds: Partial<Record<SceneName, number>>;
  readonly captions: { readonly menus: string; readonly mark: string; readonly press: string };
  /** Whether the menus carry their names, which take time to read, or only their numbers. */
  readonly hasMenuNames: boolean;
  /** How long after its scene's start the first menu opens, and each next one after that. */
  readonly menuSeconds: { readonly first: number; readonly each: number };
}

const TRAILER_CUT: Cut = {
  fileName: "promo-trailer.mp4",
  totalSeconds: 30,
  upright: false,
  scale: 1.5,
  startSeconds: { ad: 0, menus: 7.4, mark: 15, press: 21, close: 25 },
  captions: {
    menus: "The off switch is five menus down.",
    mark: "Settings Map marks the private choice.",
    press: "You press it. Done.",
  },
  hasMenuNames: true,
  menuSeconds: { first: 0.8, each: 1 },
};
const SHORT_CUT: Cut = {
  fileName: "promo-video.mp4",
  totalSeconds: 15,
  upright: false,
  scale: 1,
  startSeconds: { menus: 0, mark: 3.2, press: 7.8, close: 10 },
  captions: {
    menus: "Facebook buries its ad settings.",
    mark: "Settings Map marks them.",
    press: "You press. Done.",
  },
  hasMenuNames: false,
  menuSeconds: { first: 0.4, each: 0.45 },
};
const UPRIGHT_CUT: Cut = {
  ...SHORT_CUT,
  fileName: "promo-short.mp4",
  upright: true,
  scale: 1.5,
};

/** When the blade cuts the menus away, and when the switch is there, from the mark scene's start. */
const BLADE_AT = 0.5;
const SWITCH_AT = 1.3;

/** When the person presses, from the press scene's start. */
const PRESS_AT = 0.9;

/** The music: F major, its parts on the trailer's cuts; D minor under the menus. */
function musicPlanOf(cut: Cut): MusicPlan {
  const subtractAt = (cut.startSeconds.mark ?? 0) + BLADE_AT;
  return {
    totalSeconds: cut.totalSeconds,
    problemSeconds: 0,
    fixSeconds: Math.ceil((subtractAt + 0.6) / beatSeconds) * beatSeconds,
    closeSeconds: cut.startSeconds.close ?? cut.totalSeconds,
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

const switchShots = await takeSwitchShots();

/** Where things sit on a stage, wide or upright. */
interface Layout {
  readonly width: number;
  readonly height: number;
  readonly captionTop: number;
  /** The first menu; each next one is a step down and to the right. */
  readonly menus: { left: number; top: number; width: number; stepX: number; stepY: number };
  /** The switch's pictures, their width in CSS pixels, and where they go. */
  readonly row: { shots: SwitchShots; ownWidth: number; left: number; top: number; width: number };
}

const WIDE_LAYOUT: Layout = {
  width: stageSize.width,
  height: stageSize.height,
  captionTop: 64,
  menus: { left: 288, top: 196, width: 520, stepX: 46, stepY: 80 },
  row: {
    shots: switchShots.wide,
    ownWidth: SWITCH_ROW.wideWidth,
    left: 110,
    top: 256,
    width: 1060,
  },
};
const UPRIGHT_LAYOUT: Layout = {
  width: uprightStageSize.width,
  height: uprightStageSize.height,
  captionTop: 190,
  menus: { left: 60, top: 440, width: 480, stepX: 30, stepY: 100 },
  row: {
    shots: switchShots.narrow,
    ownWidth: SWITCH_ROW.narrowWidth,
    left: 35,
    top: 520,
    width: 650,
  },
};

/** The height of a menu, in pixels. */
const MENU_HEIGHT = 76;

/** How far a menu's shadow reaches past it, in pixels. */
const SHADOW_ROOM = 50;

/** The middle of the switch, from the right end of its row, in CSS pixels. */
const SWITCH_FROM_RIGHT = 45;

/** Draw the menus one over the other; `prefix` names each when they are to open one at a time. */
function menusHtml(cut: Cut, { menus }: Layout, prefix: string | null): string {
  return MENUS.map((name, index) => {
    const words = cut.hasMenuNames
      ? `<span>${name.replace("&", "&amp;")}</span>`
      : `<span>${index + 1}</span><i></i>`;
    const id = prefix === null ? "" : ` id="${prefix}-${index}"`;
    return `<div class="menu${prefix === null ? "" : " pop"}"${id} style="left:${index * menus.stepX}px;top:${index * menus.stepY}px;width:${menus.width}px">${words}<b>\u203a</b></div>`;
  }).join("");
}

/** The stage of a cut: every scene, the corner icon, the end card. */
function stageHtmlOf(cut: Cut, layout: Layout): string {
  const { menus, row } = layout;
  const caption = (words: string): string =>
    `<div class="at centered caption" style="top:${layout.captionTop}px">${words}</div>`;
  const box = {
    left: menus.left,
    top: menus.top,
    width: menus.width + menus.stepX * (MENUS.length - 1),
    height: MENU_HEIGHT + menus.stepY * (MENUS.length - 1),
  };
  const boxStyle = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
  // The blade clips what it cuts to its box, so the box leaves room for the menus' shadows.
  const cutStyle = `left:${box.left - SHADOW_ROOM}px;top:${box.top - SHADOW_ROOM}px;width:${box.width + 2 * SHADOW_ROOM}px;height:${box.height + 2 * SHADOW_ROOM}px`;
  const rowHtml = (id: string, picture: Buffer): string =>
    `<div class="at window" id="${id}" style="left:${row.left}px;top:${row.top}px;width:${row.width}px"><img
      src="${dataAddressOf(picture, "image/png")}" alt="" style="display:block;width:100%"></div>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
  ${familyFontFaceCss(REPOSITORY_ROOT)}
  ${familyStageCss(layout.width, layout.height)}
  .menu { position: absolute; height: ${MENU_HEIGHT}px; padding: 0 28px; border-radius: 16px; background: #fff; font-size: 32px; font-weight: 700; display: flex; align-items: center; gap: 24px; box-shadow: 0 12px 34px rgba(40, 36, 28, .2); }
  .menu b { margin-left: auto; color: #666a76; }
  .menu i { width: 46%; height: 16px; border-radius: 8px; background: #d9dce2; }
  .card { background: #fff; border-radius: 22px; box-shadow: 0 16px 44px rgba(40, 36, 28, .16); text-align: center; }
  .card small { display: block; font-size: 26px; font-weight: 500; color: #666a76; }
  .card strong { display: block; font-size: 40px; line-height: 1.2; font-weight: 800; letter-spacing: -0.02em; }
</style></head><body>
  ${cornerIconHtml(BRAND)}
  ${
    cut.startSeconds.ad === undefined
      ? ""
      : `<div class="scene" id="ad">
    ${caption("Facebook can use your<br>relationship status for ads.")}
    <div class="at card" style="left:140px;top:270px;width:440px;height:340px;padding-top:36px">
      <svg width="110" height="110" viewBox="0 0 110 110" style="display:block;margin:0 auto 20px"><circle cx="55" cy="55" r="55" fill="#8fb3c2"/><circle cx="55" cy="43" r="19" fill="#fff"/><path d="M19 93a37 37 0 0 1 72 0a55 55 0 0 1-72 0Z" fill="#fff"/></svg>
      <small>Relationship status</small><strong class="pop" id="ad-status">Engaged</strong></div>
    <div class="at card pop" id="ad-card" style="left:700px;top:270px;width:440px;height:340px;overflow:hidden">
      <svg width="440" height="180" viewBox="0 0 440 180" style="display:block;background:${BRIGHT_ACCENT_COLOR}"><g fill="none" stroke="${ACCENT_COLOR}" stroke-width="11"><circle cx="194" cy="100" r="42"/><circle cx="246" cy="100" r="42"/></g><path d="M182 46l12-18 12 18-12 12Z" fill="#fff"/></svg>
      <small style="margin-top:16px">Ad</small><strong>Wedding venues<br>near you</strong></div>
  </div>`
  }

  <div class="scene" id="menus">${caption(cut.captions.menus)}
    <div class="at" style="${boxStyle}">${menusHtml(cut, layout, "menu")}</div>
  </div>

  <div class="scene" id="mark">${caption(cut.captions.mark)}
    ${rowHtml("mark-row", row.shots.on)}
    <div class="at" id="mark-menus" style="${cutStyle}"><div class="at" style="left:${SHADOW_ROOM}px;top:${SHADOW_ROOM}px">${menusHtml(cut, layout, null)}</div></div>
    ${subtractStrokeHtml("mark-stroke", BRAND, box)}
  </div>

  <div class="scene" id="press">${caption(cut.captions.press)}
    ${rowHtml("press-on", row.shots.on)}
    ${rowHtml("press-off", row.shots.off)}
    <div class="at" id="pointer" style="left:0;top:0;opacity:0"><div id="pointer-hand" style="transform-origin:0 0;zoom:1.7">${pointerSvg}</div></div>
  </div>

  ${endCardHtml(BRAND, cut.upright)}

  <div class="at" style="left:0;right:0;bottom:0;height:10px;background:${ACCENT_COLOR};z-index:20"></div>
</body></html>`;
}

/** Every animation of a cut: one thing at a time, then a rest to read in. */
function animationsOf(cut: Cut, { row }: Layout): StageAnimation[] {
  const { menus = 0, mark = 0, press = 0, close = cut.totalSeconds } = cut.startSeconds;
  const played = SCENE_NAMES.filter((name) => cut.startSeconds[name] !== undefined);
  const scenes = played.map((name, index) => {
    const next = played[index + 1];
    const endSeconds =
      (next === undefined ? undefined : cut.startSeconds[next]) ?? cut.totalSeconds;
    return shownPlainly(`#${name}`, cut.startSeconds[name] ?? 0, endSeconds, cut.totalSeconds);
  });
  const pixelsToOne = row.width / row.ownWidth;
  const switchAt = {
    x: row.left + row.width - SWITCH_FROM_RIGHT * pixelsToOne,
    y: row.top + (SWITCH_ROW.height / 2) * pixelsToOne,
  };
  const pressAt = press + PRESS_AT;
  return [
    cornerIconShown(close),
    ...scenes,
    ...(cut.startSeconds.ad === undefined
      ? []
      : [poppedIn("#ad-status", 0.8), poppedIn("#ad-card", 3)]),
    ...MENUS.map((_name, index) =>
      poppedIn(
        `#menu-${index}`,
        menus + cut.menuSeconds.first + index * cut.menuSeconds.each,
        "translate(-40px, -30px)",
      ),
    ),
    ...subtractAnimations("mark-stroke", mark + BLADE_AT, ["#mark-menus"]),
    poppedIn("#mark-row", mark + SWITCH_AT),
    pointerPath("#pointer", [
      { at: press, x: switchAt.x + 40, y: switchAt.y + 260, shown: true },
      { at: pressAt - 0.2, ...switchAt, shown: true },
      { at: close, ...switchAt, shown: true },
    ]),
    pointerPresses("#pointer-hand", [pressAt]),
    shownPlainly("#press-on", press, pressAt, cut.totalSeconds),
    shownOnCut("#press-off", pressAt),
    ...endCardAnimations(close, BRAND.detail !== null),
  ];
}

/** Save two stills of every scene of a cut. */
async function saveStills(cut: Cut, filming: Filming, stillsFolder: string): Promise<void> {
  mkdirSync(stillsFolder, { recursive: true });
  const starts = Object.entries(cut.startSeconds);
  const moments = starts.flatMap(([name, start], index) => {
    const end = starts[index + 1]?.[1] ?? cut.totalSeconds;
    return [
      { name: `${index}-${name}-a`, seconds: start + 0.6 },
      { name: `${index}-${name}-b`, seconds: end - 0.1 },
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
    stageHtml: stageHtmlOf(cut, layout),
    animations: animationsOf(cut, layout),
    totalSeconds: cut.totalSeconds,
    framesPerSecond: 30,
    scale: cut.scale,
    outputPath: join(STORE_FOLDER, cut.fileName),
    ...(cut.upright ? { stage: uprightStageSize } : {}),
    ...(STILLS_FOLDER === undefined ? { musicWav: promoMusicWav(musicPlanOf(cut)) } : {}),
  };
  const problems = formatProblems(filming);
  if (problems.length > 0) {
    throw new Error(`${cut.fileName}: ${problems.join("; ")}`);
  }
  if (STILLS_FOLDER !== undefined) {
    await saveStills(cut, filming, STILLS_FOLDER);
    continue;
  }
  await film(filming);
  console.log(`store/${cut.fileName}`);
}
