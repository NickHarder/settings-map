/**
 * The service worker: it opens the welcome page once, when Settings Map is first installed, and
 * writes on the toolbar icon how many settings of a page are on the less private choice.
 */
import { badgeTextForCount, isCountNotice } from "./messages.ts";

/** The badge's colours: the deep accent under white. */
const BADGE_GROUND = "#5f3a2b";
const BADGE_INK = "#ffffff";

chrome.runtime.onInstalled.addListener((details) => {
  void chrome.action.setBadgeBackgroundColor({ color: BADGE_GROUND });
  void chrome.action.setBadgeTextColor({ color: BADGE_INK });
  if (details.reason === "install") {
    void chrome.tabs.create({ url: chrome.runtime.getURL("welcome.html") });
  }
});

chrome.runtime.onMessage.addListener((message: unknown, sender) => {
  if (sender.id === chrome.runtime.id && sender.tab?.id !== undefined && isCountNotice(message)) {
    const text = badgeTextForCount(message.lessPrivate);
    // The tab may have closed since.
    chrome.action.setBadgeText({ tabId: sender.tab.id, text }).catch(() => undefined);
  }
});
