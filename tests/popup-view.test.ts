/** What the popup says of each kind of page. */
import { describe, expect, it } from "vitest";

import { MAP } from "../src/map.ts";
import type { PageReport, ReportedSetting } from "../src/messages.ts";
import { pageView } from "../src/popup-view.ts";
import { switchesFrom } from "../src/settings.ts";
import { isSettingsAddress, SITES, siteOf } from "../src/sites.ts";

const EVERYTHING_ON = switchesFrom({});

/** A report of a page on Instagram with settings in these states. */
function reportOf(
  states: readonly ReportedSetting["state"][],
  changes: Partial<PageReport> = {},
): PageReport {
  const settings = states.map((state, index) => ({
    label: `S${index}`,
    choiceWords: "Off",
    state,
  }));
  return {
    site: "instagram",
    isSettingsPage: true,
    isEnglish: true,
    settings,
    unknownSwitches: 0,
    ...changes,
  };
}

describe("pageView", () => {
  it.each([
    [
      "no page of a site's",
      null,
      "Open a page below. The private choices Settings Map knows will be marked.",
    ],
    [
      "another page of a site's",
      reportOf([], { isSettingsPage: false }),
      "This isn’t a settings page. Instagram’s are below.",
    ],
    ["nothing known", reportOf([]), "Nothing to mark here yet. Open a setting, or a page below."],
    [
      "only switches it doesn't know",
      reportOf([], { unknownSwitches: 3 }),
      "Settings Map doesn’t know the settings here, so nothing is marked. Try a page below.",
    ],
    [
      "all it knows private, with others beside them",
      reportOf(["private"], { unknownSwitches: 4 }),
      "The setting here is on the private choice. Settings Map doesn’t know 4 other switches here.",
    ],
    [
      "another language",
      reportOf([], { isEnglish: false }),
      "Settings Map only reads pages in English.",
    ],
    [
      "one of two",
      reportOf(["less-private", "private"]),
      "1 of 2 settings here isn’t on the private choice.",
    ],
    [
      "two of two, one not shown",
      reportOf(["less-private", "less-private", "unknown"]),
      "2 of 2 settings here aren’t on the private choice.",
    ],
    ["one alone", reportOf(["less-private"]), "The setting here isn’t on the private choice."],
    ["one alone, private", reportOf(["private"]), "The setting here is on the private choice."],
    [
      "all private",
      reportOf(["private", "private"]),
      "All 2 settings read here are on the private choice.",
    ],
    [
      "none shown",
      reportOf(["unknown"]),
      "The private choices are marked. Open a setting to see how it’s set.",
    ],
  ])("says so for %s", (_name, report, summary) => {
    expect(pageView(EVERYTHING_ON, report).summary).toBe(summary);
  });

  it("lists what may need a change, each by its place on the page", () => {
    const { lines } = pageView(EVERYTHING_ON, reportOf(["private", "less-private", "unknown"]));
    expect(lines.map(({ index }) => index)).toEqual([1, 2]);
    expect(lines.map(({ detail }) => detail)).toEqual([
      "Private choice: Off",
      "Private choice: Off. Open it to see how it’s set.",
    ]);
  });

  it("says when it is off, everywhere or here", () => {
    const report = reportOf(["less-private"]);
    expect(pageView(switchesFrom({ settingsMapIsOn: false }), report).summary).toContain("Off.");
    expect(pageView(switchesFrom({ settingsMapSitesOff: ["instagram"] }), report)).toEqual({
      summary: "Off on Instagram.",
      lines: [],
    });
  });
});

describe("switchesFrom", () => {
  it("is on when storage holds nothing, or nonsense", () => {
    expect(switchesFrom({ settingsMapIsOn: "x", settingsMapSitesOff: "facebook" })).toEqual({
      isOn: true,
      sitesOff: [],
    });
    expect(switchesFrom({ settingsMapSitesOff: ["tiktok", "myspace"] }).sitesOff).toEqual([
      "tiktok",
    ]);
  });
});

describe("the sites", () => {
  it.each([
    ["https://www.facebook.com/settings?tab=privacy", true],
    ["https://www.facebook.com/settings/?tab=posts", true],
    ["https://www.facebook.com/", false],
    ["https://www.facebook.com/settingsfans", false],
    ["https://www.instagram.com/accounts/edit/", true],
    ["https://www.instagram.com/direct/inbox/", false],
    ["https://www.tiktok.com/setting?lang=en", true],
    ["https://www.tiktok.com/@settings", false],
    ["https://www.amazon.com/adprefs", true],
  ])("%s", (address, isSettings) => {
    expect(isSettingsAddress(address)).toBe(isSettings);
    expect(siteOf(address)).not.toBeNull();
  });

  it("works on no look-alike", () => {
    expect(siteOf("https://www.facebook.com.example.org/settings")).toBeNull();
  });
});

describe("the map", () => {
  it("opens only secure addresses of the sites, and says how to delete every account", () => {
    for (const site of SITES) {
      for (const { address } of MAP[site]) {
        expect(address).toMatch(new RegExp(`^https://([a-z]+\\.)?${site}\\.com/`));
      }
      expect(MAP[site].at(-1)?.name).toBe("Delete your account");
    }
  });
});
