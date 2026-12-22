/**
 * The switches: whether Settings Map works at all, and on which sites. Kept in
 * `chrome.storage.local`; read by the content script, written by the popup.
 */
import { SITES, type Site } from "./sites.ts";

/** The key the main switch is kept under. */
export const SWITCH_KEY = "settingsMapIsOn";

/** The key the list of sites turned off is kept under. */
export const SITES_OFF_KEY = "settingsMapSitesOff";

/** The switches, as read. */
export interface Switches {
  readonly isOn: boolean;
  readonly sitesOff: readonly Site[];
}

/**
 * Read the stored switches: everything is on unless it was turned off.
 *
 * @param stored - What storage holds, by key.
 * @returns The switches.
 */
export function switchesFrom(stored: Readonly<Record<string, unknown>>): Switches {
  const sitesOff = stored[SITES_OFF_KEY];
  return {
    isOn: stored[SWITCH_KEY] !== false,
    sitesOff: Array.isArray(sitesOff) ? SITES.filter((site) => sitesOff.includes(site)) : [],
  };
}

/** Say whether Settings Map works on a site. */
export function isOnAt(switches: Switches, site: Site): boolean {
  return switches.isOn && !switches.sitesOff.includes(site);
}
