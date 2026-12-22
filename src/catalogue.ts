/**
 * The settings Settings Map knows: the words each site puts beside one, and its more private
 * choice. A setting is found by its words, never by a page's class names, which change weekly.
 * `docs/sources.md` says where each of the words was checked.
 */
import type { Site } from "./sites.ts";

/** The more private choice of a switch or tick box. */
export interface SwitchChoice {
  readonly kind: "switch";
  readonly isOn: boolean;
}

/** The more private choice among several answers. */
export interface AnswerChoice {
  readonly kind: "answer";
  /** The answers that count as private. One ending in "…" stands for any answer that begins so. */
  readonly privateAnswers: readonly string[];
  /** The choice, as the mark and the popup name it. */
  readonly words: string;
}

/** A setting turned off and on by a button that says "Turn off" or "Turn on"; off is private. */
export interface TurnOffChoice {
  readonly kind: "turn-off";
}

/** One setting. */
export interface Setting {
  readonly site: Site | "meta";
  /** The words the site has used for it, the current ones first. */
  readonly labels: readonly [string, ...string[]];
  readonly choice: SwitchChoice | AnswerChoice | TurnOffChoice;
  /** A heading that has to be on the page too, for a name too common to go by alone. */
  readonly under?: string;
}

const ON: SwitchChoice = { kind: "switch", isOn: true };
const OFF: SwitchChoice = { kind: "switch", isOn: false };
const TURN_OFF: TurnOffChoice = { kind: "turn-off" };

/** A choice among answers. */
function answer(words: string, ...privateAnswers: string[]): AnswerChoice {
  return { kind: "answer", words, privateAnswers };
}

/** Every setting. Those of "meta" are in the Accounts Center Facebook and Instagram share. */
export const SETTINGS: readonly Setting[] = [
  // Facebook
  { site: "facebook", labels: ["Show when you're active", "Active Status"], choice: OFF },
  {
    site: "facebook",
    labels: ["Who can see your future posts?", "Who can see future posts?"],
    choice: answer(
      "Friends, or fewer",
      "Friends",
      "Friends except…",
      "Specific friends",
      "Close friends",
      "Only me",
      "Only you",
    ),
  },
  {
    site: "facebook",
    labels: ["Who can see your friends list?"],
    choice: answer("Only me", "Only me", "Only you"),
  },
  {
    site: "facebook",
    labels: [
      "Who can see the people and Pages you follow?",
      "Who can see the people, Pages and lists you follow?",
    ],
    choice: answer("Only me", "Only me", "Only you"),
  },
  {
    site: "facebook",
    labels: ["Who can send you friend requests?"],
    choice: answer("Friends of friends", "Friends of friends"),
  },
  {
    site: "facebook",
    labels: [
      "People with your email address",
      "Who can look you up using the email address you provided?",
      "Who can look you up using your email address?",
    ],
    choice: answer("No one", "No one", "Only me"),
  },
  {
    site: "facebook",
    labels: [
      "People with your phone number",
      "Who can look you up using the phone number you provided?",
      "Who can look you up using your phone number?",
    ],
    choice: answer("No one", "No one", "Only me"),
  },
  {
    site: "facebook",
    labels: [
      "Do you want search engines outside of Facebook to link to your profile?",
      "Do you want search engines outside Facebook to link to your profile?",
    ],
    choice: OFF,
  },
  // Accounts Center, on Facebook and Instagram
  {
    site: "meta",
    labels: ["Activity from other businesses", "Activity information from ad partners"],
    // Meta reworded the answers in July 2026; accounts it hasn't reached still say "No, don't".
    choice: answer(
      "the answer that says “don’t”",
      "Don't allow us to use this activity…",
      "Don't allow Meta to use this activity…",
      "No, don't…",
      "No, don't make my ads more relevant…",
    ),
  },
  {
    site: "meta",
    labels: ["Ads about Meta"],
    choice: answer("Don’t use my activity", "Don't use my activity to show me ads about Meta"),
  },
  {
    site: "meta",
    labels: ["Ads in other apps", "Ads from ad partners"],
    choice: answer(
      "Don’t show me ads",
      "Don't show me ads from ad partners",
      "Don't allow us to show you ads in other apps",
    ),
  },
  { site: "meta", labels: ["Social interactions"], choice: answer("Only me", "Only me") },
  ...["Employer", "Job title", "Education", "Relationship status"].map(
    (label): Setting => ({
      site: "meta",
      labels: [label],
      choice: OFF,
      under: "Categories used to reach you",
    }),
  ),
  // Instagram
  { site: "instagram", labels: ["Private account"], choice: ON },
  { site: "instagram", labels: ["Show activity status"], choice: OFF },
  { site: "instagram", labels: ["Show account suggestions on profiles"], choice: OFF },
  {
    site: "instagram",
    labels: ["Who can send you message requests", "Who can send you message requests?"],
    choice: answer(
      "Your followers, or No one",
      "Your followers",
      "Your followers on Instagram",
      "No one",
    ),
  },
  {
    site: "instagram",
    labels: ["Who can add you to group chats", "Who can add you to group chats?"],
    choice: answer(
      "People you follow or have messaged before",
      "People you follow or have messaged before",
      "Only people you follow on Instagram",
    ),
  },
  // Known by their answers: no source quotes the words above them.
  {
    site: "instagram",
    labels: ["Tags"],
    choice: answer(
      "People you follow, or no one",
      "Allow tags from people you follow",
      "Don't allow tags",
    ),
  },
  {
    site: "instagram",
    labels: ["Mentions"],
    choice: answer(
      "People you follow, or no one",
      "Allow mentions from people you follow",
      "Don't allow mentions",
    ),
  },
  // TikTok
  { site: "tiktok", labels: ["Private account"], choice: ON },
  { site: "tiktok", labels: ["Activity status"], choice: OFF },
  { site: "tiktok", labels: ["Personalized ads"], choice: OFF },
  { site: "tiktok", labels: ["Following list"], choice: answer("Only me", "Only me", "Only you") },
  // Google
  { site: "google", labels: ["Web & App Activity"], choice: TURN_OFF },
  { site: "google", labels: ["Search Services History"], choice: TURN_OFF },
  {
    site: "google",
    labels: ["Allow model training with your Search Services History"],
    choice: OFF,
  },
  { site: "google", labels: ["Save media"], choice: OFF },
  { site: "google", labels: ["Allow review of saved media"], choice: OFF },
  { site: "google", labels: ["YouTube History"], choice: TURN_OFF },
  {
    site: "google",
    labels: [
      "Include Chrome history and activity from sites, apps, and devices that use Google services",
    ],
    choice: OFF,
  },
  { site: "google", labels: ["Include voice and audio activity"], choice: OFF },
  {
    site: "google",
    labels: [
      "Search Services Personalization",
      "Personalized Recommendations in Search services",
      "Search personalization",
    ],
    choice: OFF,
  },
  { site: "google", labels: ["Personalized ads"], choice: answer("Off", "Off") },
  { site: "google", labels: ["Use YouTube History to personalize ads"], choice: OFF },
  { site: "google", labels: ["Use areas to personalize ads"], choice: OFF },
  {
    site: "google",
    labels: [
      "Help advertisers select ads for you",
      "Get personalized ads when you visit sites that partner with Google",
    ],
    choice: OFF,
  },
  {
    site: "google",
    labels: [
      "Based upon my activity, Google may show my profile name, profile photo, and activity in shared endorsements in ads",
    ],
    choice: OFF,
  },
  // Amazon
  {
    site: "amazon",
    labels: ["Interest-based ads", "Advertising Preferences"],
    choice: answer(
      "Do not show me interest-based ads",
      "Do not show me interest-based ads…",
      "Do not personalize ads from Amazon…",
    ),
  },
  {
    site: "amazon",
    labels: ["Cross-context behavioral ads"],
    choice: answer("Opt out", "Opt out of cross-context behavioral ads"),
  },
  { site: "amazon", labels: ["Browsing History", "Turn Browsing History on/off"], choice: OFF },
];

/** The settings to look for on a site's pages. */
export function settingsOf(site: Site): readonly Setting[] {
  const sharesAccountsCenter = site === "facebook" || site === "instagram";
  return SETTINGS.filter(
    (setting) => setting.site === site || (setting.site === "meta" && sharesAccountsCenter),
  );
}
