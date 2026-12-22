// @vitest-environment happy-dom
/** Reads made-up settings pages: which settings are found, how each is set, and what is left out. */
import { beforeAll, describe, expect, it } from "vitest";

import { SETTINGS, settingsOf } from "../src/catalogue.ts";
import { countUnknownSwitches, readSettings } from "../src/settings-reader.ts";
import type { Site } from "../src/sites.ts";
import {
  AMAZON_PAGE,
  accountsCenterPage,
  answerRow,
  FACEBOOK_PAGE,
  googleActivityPage,
  INSTAGRAM_PAGE,
  pageOf,
  radioRow,
  switchRow,
  TIKTOK_PAGE,
} from "./site-pages.ts";

beforeAll(() => {
  // happy-dom has no layout to ask; a hidden attribute or style is enough for these pages.
  Element.prototype.checkVisibility = function checkVisibility(): boolean {
    return this.closest('[hidden], [style*="display:none"]') === null;
  };
});

/** Read a page: each setting as "name | private choice | how it is set", and where its mark goes. */
function read(page: string, site: Site): string[] {
  document.documentElement.innerHTML = /<head>.*<\/body>/s.exec(page)?.[0] ?? "";
  return readSettings(document.body, settingsOf(site)).map(
    ({ label, choiceWords, state, anchor, placement }) =>
      `${label} | ${choiceWords} | ${state} | ${placement === "inside" ? anchor.textContent?.trim() : placement}`,
  );
}

/** What a setting named by its own words reads as. */
function line(label: string, choiceWords: string, state: string): string {
  return `${label} | ${choiceWords} | ${state} | ${label}`;
}

describe("the sites' pages", () => {
  it("reads Facebook's questions and switch, and not its menu", () => {
    expect(read(FACEBOOK_PAGE, "facebook").sort()).toEqual(
      [
        line("Who can send you friend requests?", "Friends of friends", "less-private"),
        line("Who can see your friends list?", "Only me", "private"),
        line("Who can look you up using the email address you provided?", "No one", "less-private"),
        line("Who can look you up using the phone number you provided?", "No one", "unknown"),
        line(
          "Do you want search engines outside of Facebook to link to your profile?",
          "Off",
          "less-private",
        ),
      ].sort(),
    );
  });

  it.each([
    [true, "less-private"],
    [false, "private"],
  ])("marks the private answer of an open question, chosen or not", (isYes, state) => {
    expect(read(accountsCenterPage(isYes), "instagram")).toEqual([
      `Activity from other businesses | the answer that says “don’t” | ${state} | No, don’t make my ads more relevant by using this information`,
    ]);
  });

  it("finds an open question by its heading when Meta rewords the answer", () => {
    const page = pageOf(`<div role="dialog"><h2>Activity from other businesses</h2>
      ${radioRow("Yes, personalize my experience", true)}${radioRow("No, don’t personalize", false)}</div>`);
    expect(read(page, "facebook")).toHaveLength(1);
  });

  it.each([
    "Don’t allow us to use this activity to show you relevant content",
    "Don’t allow us to use this activity to show you relevant ads",
    "Don’t allow Meta to use this activity to show your relevant content",
  ])("marks Meta's answer since July 2026: %s", (answer) => {
    const page = pageOf(`<div role="dialog"><h2>Activity from other businesses</h2>
      ${radioRow("Allow us to use this activity to show you relevant content", true)}${radioRow(answer, false)}</div>`);
    expect(read(page, "instagram")).toEqual([
      `Activity from other businesses | the answer that says “don’t” | less-private | ${answer}`,
    ]);
  });

  it("doesn't guess what a switch would mean where Meta gives answers", () => {
    const page = pageOf(switchRow("Activity from other businesses", true));
    expect(read(page, "facebook")).toEqual([]);
  });

  it("reads who Facebook suggests your profile to, by its names since 2025", () => {
    const page = pageOf(`<h2>Who can Facebook suggest your profile to?</h2>
      ${answerRow("People with your email address", "Possible connections")}
      ${answerRow("People with your phone number", "No one")}`);
    expect(read(page, "facebook")).toEqual([
      line("People with your email address", "No one", "less-private"),
      line("People with your phone number", "No one", "private"),
    ]);
  });

  it("knows Instagram's tags and mentions by their answers", () => {
    const page = pageOf(
      ["tags", "mentions"]
        .map(
          (kind) => `<div>${radioRow(`Allow ${kind} from everyone`, kind === "tags", kind)}
        ${radioRow(`Allow ${kind} from people you follow`, kind === "mentions", kind)}
        ${radioRow(`Don't allow ${kind}`, false, kind)}</div>`,
        )
        .join(""),
    );
    expect(read(page, "instagram").map((one) => one.split(" | ").slice(0, 3))).toEqual([
      ["Tags", "People you follow, or no one", "less-private"],
      ["Tags", "People you follow, or no one", "less-private"],
      ["Mentions", "People you follow, or no one", "private"],
      ["Mentions", "People you follow, or no one", "private"],
    ]);
  });

  it("reads Google's boxes for AI training", () => {
    const boxes = [
      "Save media",
      "Allow model training with your Search Services History",
      "Allow review of saved media",
    ];
    const page = pageOf(
      boxes
        .map(
          (name, index) => `<div><input type="checkbox" id="b${index}" checked>
          <label for="b${index}">${name}</label></div>`,
        )
        .join(""),
    );
    expect(read(page, "google")).toEqual(boxes.map((name) => line(name, "Off", "less-private")));
  });

  it("reads British spelling, and names with characters that show nothing", () => {
    expect(read(pageOf(switchRow("Personalised ads", true)), "tiktok")).toHaveLength(1);
    expect(read(pageOf(switchRow("Private\u200b account", true)), "tiktok")).toHaveLength(1);
  });

  it("reads Instagram's switches", () => {
    expect(read(INSTAGRAM_PAGE, "instagram")).toEqual([
      line("Private account", "On", "less-private"),
      line("Show activity status", "Off", "less-private"),
      line("Show account suggestions on profiles", "Off", "private"),
    ]);
  });

  it("reads TikTok's drawn switches", () => {
    expect(read(TIKTOK_PAGE, "tiktok")).toEqual([
      line("Private account", "On", "private"),
      line("Personalized ads", "Off", "less-private"),
    ]);
  });

  it.each([
    [true, "less-private"],
    [false, "private"],
  ])("reads Google's button and tick boxes", (isOn, state) => {
    expect(read(googleActivityPage(isOn), "google").sort()).toEqual(
      [
        line("Web & App Activity", "Off", state),
        line(
          "Include Chrome history and activity from sites, apps, and devices that use Google services",
          "Off",
          "less-private",
        ),
        line("Include voice and audio activity", "Off", "private"),
      ].sort(),
    );
  });

  it("reads Amazon's two answers", () => {
    expect(read(AMAZON_PAGE, "amazon")).toEqual([
      "Interest-based ads | Do not show me interest-based ads | less-private | Do not show me interest-based ads provided by Amazon",
    ]);
  });
});

describe("what it leaves alone", () => {
  it("doesn't give a row's switch to the heading above it", () => {
    const page = pageOf(`<h2>Private account</h2>${switchRow("Show sensitive content", true)}`);
    expect(read(page, "instagram")).toEqual([]);
  });

  it("doesn't guess when two switches share a row", () => {
    const page = pageOf(`<div><span>Personalized ads</span>
      <div role="switch" aria-checked="true"></div><div role="switch" aria-checked="false"></div></div>`);
    expect(read(page, "tiktok")).toEqual([]);
  });

  it("doesn't mark a setting another site has", () => {
    expect(read(INSTAGRAM_PAGE, "amazon")).toEqual([]);
  });

  it("doesn't mark a common name away from its own page", () => {
    const row = switchRow("Education", true);
    expect(read(pageOf(row), "facebook")).toEqual([]);
    expect(read(pageOf(`<h2>Categories used to reach you</h2>${row}`), "facebook")).toHaveLength(1);
  });

  it("doesn't mark a passing mention of a Google setting", () => {
    const page = pageOf(`<h1>Search Services History</h1><button>Turn off</button>
      <p>This was part of <b>Web &amp; App Activity</b> before.</p>`);
    expect(read(page, "google")).toEqual([line("Search Services History", "Off", "less-private")]);
  });

  it("doesn't take the next question's answer for this one's", () => {
    const page = pageOf(`<div>${answerRow("Who can see your friends list?", "")}
      ${answerRow("Who can send you friend requests?", "Everyone")}</div>`);
    expect(read(page, "facebook")[0]).toContain("friends list? | Only me | unknown");
  });

  it("doesn't mark a name alone that shows no answer", () => {
    expect(read(pageOf("<a><span>Following list</span></a>"), "tiktok")).toEqual([]);
  });

  it("doesn't mark what the page hides", () => {
    expect(
      read(pageOf(`<div hidden>${switchRow("Private account", true)}</div>`), "tiktok"),
    ).toEqual([]);
  });

  it("doesn't mark words someone is typing", () => {
    const page = pageOf('<div contenteditable="true">Who can see your friends list?</div>');
    expect(read(page, "facebook")).toEqual([]);
  });
});

describe("countUnknownSwitches", () => {
  it("counts the shown switches it has no choice for, each once", () => {
    read(
      pageOf(`${switchRow("Private account", true)}${switchRow("Show like counts", true)}
        <div hidden>${switchRow("Hidden", true)}</div>
        <div><p>Drawn</p><div role="switch" aria-checked="true"><input type="checkbox"></div></div>`),
      "instagram",
    );
    expect(countUnknownSwitches(document.body, settingsOf("instagram"))).toBe(2);
  });
});

describe("a control's name", () => {
  it("is taken from aria-label, with the mark in the words that repeat it", () => {
    const page = pageOf(`<div><span>Private account</span>
      <button role="switch" aria-checked="false" aria-label="Private account"></button></div>`);
    expect(read(page, "tiktok")).toEqual([line("Private account", "On", "less-private")]);
  });

  it("puts the mark before a control only a screen reader can name", () => {
    const page = pageOf(
      '<button role="switch" aria-checked="true" aria-label="Activity status"></button>',
    );
    expect(read(page, "tiktok")).toEqual(["Activity status | Off | less-private | before"]);
  });

  it("is taken from aria-labelledby", () => {
    const page = pageOf(`<span id="n">Personalized ads</span><hr>
      <div><button role="switch" aria-checked="true" aria-labelledby="n"></button></div>`);
    expect(read(page, "tiktok")).toEqual([line("Personalized ads", "Off", "less-private")]);
  });

  it("isn't the On or Off beside it", () => {
    const page = pageOf(`<div><p>Personalized ads</p><div><span>On</span>
      <div role="switch" aria-checked="true"></div></div></div>`);
    expect(read(page, "tiktok")).toHaveLength(1);
  });

  it("reads a drop-down list's chosen answer", () => {
    const page = pageOf(`<div><p>Following list</p><select><option>Everyone</option>
      <option selected>Only me</option></select></div>`);
    expect(read(page, "tiktok")).toEqual([line("Following list", "Only me", "private")]);
  });

  it("says it can't tell when a switch is neither on nor off", () => {
    const page = pageOf('<p>Private account</p><div role="switch" aria-checked="mixed"></div>');
    expect(read(page, "tiktok")[0]).toContain("unknown");
  });
});

describe("the catalogue", () => {
  it("names each setting of a site once for each kind of control", () => {
    for (const site of ["facebook", "instagram", "tiktok", "google", "amazon"] as const) {
      const labels = settingsOf(site).flatMap(({ labels: names, choice }) =>
        names.map((name) => `${choice.kind} ${name}`),
      );
      expect(new Set(labels).size).toBe(labels.length);
    }
    expect(SETTINGS.length).toBeGreaterThan(30);
  });
});
