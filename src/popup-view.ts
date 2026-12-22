/** What the popup says of the page in front, from the switches and the page's own report. */
import type { PageReport, ReportedSetting } from "./messages.ts";
import { isOnAt, type Switches } from "./settings.ts";
import { SITE_NAMES } from "./sites.ts";

/** One setting in the popup's list. */
export interface SettingLine {
  readonly label: string;
  readonly detail: string;
  /** Its place in the page's report, to bring it into view by. */
  readonly index: number;
}

/** The popup's part about this page. */
export interface PageView {
  readonly summary: string;
  /** The settings that may still need a change, in the page's order. */
  readonly lines: readonly SettingLine[];
}

/** Say that some of a page's switches have no mark because Settings Map doesn't know them. */
function unknownWords(count: number): string {
  if (count === 0) {
    return "";
  }
  return count === 1
    ? " Settings Map doesn’t know 1 other switch here."
    : ` Settings Map doesn’t know ${count} other switches here.`;
}

/** What a setting's line says under its name: the private choice, and when its state isn't shown. */
function detailOf({ choiceWords, state }: ReportedSetting): string {
  const choice = `Private choice: ${choiceWords}`;
  return state === "unknown" ? `${choice}. Open it to see how it’s set.` : choice;
}

/** Say how a page's settings are set, in one line. */
function summaryOf(settings: readonly ReportedSetting[]): string {
  const known = settings.filter(({ state }) => state !== "unknown").length;
  const lessPrivate = settings.filter(({ state }) => state === "less-private").length;
  if (known === 0) {
    return "The private choices are marked. Open a setting to see how it’s set.";
  }
  if (lessPrivate === 0) {
    return known === 1
      ? "The setting here is on the private choice."
      : `All ${known} settings read here are on the private choice.`;
  }
  return known === 1
    ? "The setting here isn’t on the private choice."
    : `${lessPrivate} of ${known} settings here ${lessPrivate === 1 ? "isn’t" : "aren’t"} on the private choice.`;
}

/**
 * Say what the popup shows of the page in front.
 *
 * @param switches - The switches.
 * @param report - What the page's content script said, or null when there is none on it.
 * @returns The summary and the list under it.
 */
export function pageView(switches: Switches, report: PageReport | null): PageView {
  const only = (summary: string): PageView => ({ summary, lines: [] });
  if (!switches.isOn) {
    return only("Off. No page is read or marked.");
  }
  if (report === null) {
    return only("Open a page below. The private choices Settings Map knows will be marked.");
  }
  const siteName = SITE_NAMES[report.site];
  if (!isOnAt(switches, report.site)) {
    return only(`Off on ${siteName}.`);
  }
  if (!report.isSettingsPage) {
    return only(`This isn’t a settings page. ${siteName}’s are below.`);
  }
  if (report.settings.length === 0) {
    if (!report.isEnglish) {
      return only("Settings Map only reads pages in English.");
    }
    return only(
      report.unknownSwitches === 0
        ? "Nothing to mark here yet. Open a setting, or a page below."
        : "Settings Map doesn’t know the settings here, so nothing is marked. Try a page below.",
    );
  }
  return {
    summary: summaryOf(report.settings) + unknownWords(report.unknownSwitches),
    lines: report.settings.flatMap((setting, index) =>
      setting.state === "private"
        ? []
        : [{ label: setting.label, detail: detailOf(setting), index }],
    ),
  };
}
