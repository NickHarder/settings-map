/**
 * The sites Settings Map works on, and which of their pages are settings pages. Everywhere else on
 * a site, nothing is read but the address.
 */

/** The sites, in the order the popup lists them. */
export const SITES = ["facebook", "instagram", "tiktok", "google", "amazon"] as const;

/** One of the sites. */
export type Site = (typeof SITES)[number];

/** Each site's name, as people write it. */
export const SITE_NAMES: Readonly<Record<Site, string>> = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  google: "Google",
  amazon: "Amazon",
};

/** Where a site keeps settings: a host, and how the paths there that hold them begin. */
interface SettingsArea {
  readonly site: Site;
  readonly host: string;
  readonly paths: RegExp;
}

const EVERY_PATH = /^\//;

const SETTINGS_AREAS: readonly SettingsArea[] = [
  { site: "facebook", host: "www.facebook.com", paths: /^\/(settings|privacy|adpreferences)\b/ },
  { site: "facebook", host: "accountscenter.facebook.com", paths: EVERY_PATH },
  { site: "instagram", host: "www.instagram.com", paths: /^\/accounts\// },
  { site: "instagram", host: "accountscenter.instagram.com", paths: EVERY_PATH },
  { site: "tiktok", host: "www.tiktok.com", paths: /^\/setting\b/ },
  { site: "google", host: "myaccount.google.com", paths: EVERY_PATH },
  { site: "google", host: "myactivity.google.com", paths: EVERY_PATH },
  { site: "google", host: "myadcenter.google.com", paths: EVERY_PATH },
  { site: "google", host: "adssettings.google.com", paths: EVERY_PATH },
  { site: "amazon", host: "www.amazon.com", paths: /^\/(adprefs|privacyprefs|gp\/history)\b/ },
];

/**
 * Say which site an address belongs to.
 *
 * @param address - A page's address.
 * @returns The site, or null when Settings Map doesn't work there.
 */
export function siteOf(address: string): Site | null {
  const { hostname } = new URL(address);
  return SETTINGS_AREAS.find(({ host }) => host === hostname)?.site ?? null;
}

/** Say whether an address is one of a site's settings pages. */
export function isSettingsAddress(address: string): boolean {
  const { hostname, pathname } = new URL(address);
  return SETTINGS_AREAS.some(({ host, paths }) => host === hostname && paths.test(pathname));
}
