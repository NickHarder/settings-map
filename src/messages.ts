/**
 * What the content script, the popup and the service worker say to one another. All of it stays
 * inside the extension.
 */
import type { SettingState } from "./settings-reader.ts";
import type { Site } from "./sites.ts";

/** One setting on the page, as the popup lists it. */
export interface ReportedSetting {
  readonly label: string;
  readonly choiceWords: string;
  readonly state: SettingState;
}

/** What the content script tells the popup of its page. */
export interface PageReport {
  readonly site: Site;
  readonly isSettingsPage: boolean;
  /** Whether the page is in English, the one language Settings Map reads. */
  readonly isEnglish: boolean;
  /** Every setting marked, in the page's order; empty while Settings Map is off here. */
  readonly settings: readonly ReportedSetting[];
  /** How many switches the page shows that Settings Map doesn't know, and so left without a mark. */
  readonly unknownSwitches: number;
}

/** The popup asks a page what is on it. */
export interface ReportRequest {
  readonly kind: "report";
}

/** The popup asks a page to bring a setting into view, by its place in the last report. */
export interface ShowRequest {
  readonly kind: "show";
  readonly index: number;
}

/** The content script tells the service worker how many settings are on the less private choice. */
export interface CountNotice {
  readonly kind: "count";
  readonly lessPrivate: number;
}

/** The largest count shown on the toolbar icon badge before clamping with a plus sign. */
export const MAX_BADGE_COUNT = 999;

/** The largest plausible setting count accepted from a page's count notice. */
export const MAX_REPORTED_SETTINGS = 10_000;

/** Say whether an incoming runtime message is a well-formed, bounded count notice. */
export function isCountNotice(value: unknown): value is CountNotice {
  if (
    typeof value !== "object" ||
    value === null ||
    !("kind" in value) ||
    !("lessPrivate" in value)
  ) {
    return false;
  }
  return (
    value.kind === "count" &&
    typeof value.lessPrivate === "number" &&
    Number.isInteger(value.lessPrivate) &&
    value.lessPrivate >= 0 &&
    value.lessPrivate <= MAX_REPORTED_SETTINGS
  );
}

/** Format a less-private setting count for the toolbar icon badge. */
export function badgeTextForCount(lessPrivate: number): string {
  if (!Number.isInteger(lessPrivate) || lessPrivate <= 0) {
    return "";
  }
  return lessPrivate > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : String(lessPrivate);
}
