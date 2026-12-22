/**
 * The map: where each site keeps the settings worth finding, and what to choose there. The popup
 * lists it. Every address opens at the site itself; `docs/sources.md` says where each was checked.
 * Where a site has no address for a setting, `path` names what to press from the nearest one.
 */
import type { Site } from "./sites.ts";

/** One place on the map. */
export interface Place {
  readonly name: string;
  readonly address: string;
  /** What to press once there, or null when the address leads all the way. */
  readonly path: string | null;
  /** What to choose, or null for a place with nothing to choose, such as deleting an account. */
  readonly choose: string | null;
}

/** A place, with what to press and what to choose. */
function place(
  name: string,
  address: string,
  path: string | null,
  choose: string | null = null,
): Place {
  return { name, address, path, choose };
}

const FACEBOOK_SETTINGS = "https://www.facebook.com/settings?tab=privacy";
const INSTAGRAM_SETTINGS = "https://www.instagram.com/accounts/edit/";
const TIKTOK_SETTINGS = "https://www.tiktok.com/setting";

/** Every site's places, the ones that share the most about you first. */
export const MAP: Readonly<Record<Site, readonly Place[]>> = {
  facebook: [
    place(
      "What other businesses tell Meta",
      "https://accountscenter.facebook.com/info_and_permissions",
      "Activity from other businesses",
      "the answer that says “don’t”",
    ),
    place(
      "Who can find you",
      FACEBOOK_SETTINGS,
      "How people find and contact you",
      "No one, or the fewest people offered; search engines Off",
    ),
    place("Who sees your posts", FACEBOOK_SETTINGS, "Posts", "Friends, or fewer"),
    place("Active Status", FACEBOOK_SETTINGS, "Active Status", "Off"),
    place(
      "What ads know about you",
      "https://www.facebook.com/adpreferences",
      "Manage info › Categories used to reach you",
      "Off for each",
    ),
    place("Privacy Checkup", "https://www.facebook.com/privacy/checkup", null),
    place(
      "Delete your account",
      "https://accountscenter.facebook.com/",
      "Personal details › Account ownership and control",
    ),
  ],
  instagram: [
    place(
      "What other businesses tell Meta",
      "https://accountscenter.instagram.com/info_and_permissions/",
      "Activity from other businesses",
      "the answer that says “don’t”",
    ),
    place("Private account", INSTAGRAM_SETTINGS, "Account privacy", "On"),
    place("Activity status", INSTAGRAM_SETTINGS, "Messages and story replies", "Off"),
    place("Being suggested to others", INSTAGRAM_SETTINGS, "Edit profile", "Off"),
    place(
      "Delete your account",
      "https://www.instagram.com/accounts/remove/request/permanent/",
      null,
    ),
  ],
  tiktok: [
    place("Personalized ads", TIKTOK_SETTINGS, "Ads", "Off, then Clear off-TikTok data"),
    place("Private account", TIKTOK_SETTINGS, "Privacy", "On"),
    place("Delete your account", TIKTOK_SETTINGS, "Manage account"),
  ],
  google: [
    place(
      "Web & App Activity",
      "https://myactivity.google.com/personalization/settings/waa",
      null,
      "Turn off",
    ),
    place(
      "Search history",
      "https://myactivity.google.com/search-services/settings",
      null,
      "Turn off",
    ),
    place(
      "AI training on your searches",
      "https://myactivity.google.com/search-services/settings",
      null,
      "Allow model training: Off",
    ),
    place(
      "YouTube history",
      "https://myactivity.google.com/product/youtube",
      "Controls",
      "Turn off",
    ),
    place("Personalized ads", "https://myadcenter.google.com/home", null, "Off"),
    place("Ads on other sites", "https://adssettings.google.com/partnerads", null, "Off"),
    place(
      "Your name and photo in ads",
      "https://myaccount.google.com/",
      "People & sharing › Manage shared endorsements",
      "Off",
    ),
    place(
      "Delete your account",
      "https://myaccount.google.com/data-and-privacy",
      "More options › Delete your Google Account",
    ),
  ],
  amazon: [
    place(
      "Interest-based ads",
      "https://www.amazon.com/adprefs",
      null,
      "Do not show me interest-based ads",
    ),
    place(
      "Ads based on other sites",
      "https://www.amazon.com/privacyprefs",
      null,
      "Opt out, where it’s offered",
    ),
    place(
      "Browsing history",
      "https://www.amazon.com/gp/history",
      "Settings icon › More settings",
      "Off",
    ),
    place("Delete your account", "https://www.amazon.com/privacy/data-deletion", null),
  ],
};
