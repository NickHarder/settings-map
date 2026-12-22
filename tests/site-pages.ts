/**
 * Made-up settings pages for the tests, one per site, with the words `docs/sources.md` lists and
 * the kinds of markup each site is known to build its controls from. They are not saved from the
 * sites, whose settings are behind sign-in: they prove the reader, not the sites' current markup.
 */

/** Wrap a page's body. */
export function pageOf(body: string, lang = "en"): string {
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>Settings</title></head><body><div id="root">${body}</div></body></html>`;
}

/** A row whose switch says how it is set in `aria-checked`, as Facebook and Instagram draw it. */
export function switchRow(label: string, isOn: boolean, detail = ""): string {
  return `<div class="x1"><div class="x2"><div><span><span class="x3">${label}</span></span></div>
    ${detail === "" ? "" : `<div><span>${detail}</span></div>`}</div>
    <div><div><input role="switch" type="checkbox" aria-checked="${isOn}" ${isOn ? "checked" : ""}></div></div></div>`;
}

/** A question whose answer shows under it, and opens to be changed. */
export function answerRow(question: string, answer: string): string {
  return `<div role="button" tabindex="0"><div><div><span>${question}</span></div>
    <div><span>${answer}</span></div></div><i aria-hidden="true">chevron_right</i></div>`;
}

/** An answer to pick, its words beside its button. */
export function radioRow(words: string, isChosen: boolean, name = "answer"): string {
  return `<label><span>${words}</span><input type="radio" name="${name}" ${isChosen ? "checked" : ""}></label>`;
}

/** Facebook: How people find and contact you. */
export const FACEBOOK_PAGE = pageOf(`
  <div role="navigation"><a href="#">Active Status</a><a href="#">Private account</a></div>
  <div role="main"><h1>How people find and contact you</h1>
    <div>${answerRow("Who can send you friend requests?", "Everyone")}
      ${answerRow("Who can see your friends list?", "Only me")}</div>
    <div>${answerRow("Who can look you up using the email address you provided?", "Friends")}
      ${answerRow("Who can look you up using the phone number you provided?", "")}</div>
    ${switchRow("Do you want search engines outside of Facebook to link to your profile?", true)}
  </div>`);

/** Accounts Center: the list of ad settings with one open over it. */
export function accountsCenterPage(isYes: boolean): string {
  return pageOf(`<div><h2>Manage info</h2>
      <a href="#"><span>Activity from other businesses</span></a><a href="#"><span>Ads about Meta</span></a></div>
    <div role="dialog"><h2>Activity from other businesses</h2><p>Your activity on other sites.</p>
      ${radioRow("Yes, make my ads more relevant by using this information", isYes)}
      ${radioRow("No, don’t make my ads more relevant by using this information", !isYes)}</div>`);
}

/** Instagram: privacy settings, two of them on their usual, less private side. */
export const INSTAGRAM_PAGE = pageOf(`<main>
  ${switchRow("Private account", false, "When your account is public, anyone can see your posts.")}
  ${switchRow("Show activity status", true, "Accounts you follow can see when you were last active.")}
  ${switchRow("Show account suggestions on profiles", false)}
  ${switchRow("Show like counts", true)}</main>`);

/** TikTok: its settings page, with drawn switches a hidden tick box is behind. */
export const TIKTOK_PAGE = pageOf(`<div><h2>Privacy</h2>
  <div><div><p>Private account</p><p>With a private account, only approved users can follow you.</p></div>
    <div role="switch" aria-checked="true" tabindex="0"></div></div>
  <h2>Ads</h2><div><p>Personalized ads</p><label class="TUXSwitch"><input type="checkbox" checked style="opacity:0"></label></div></div>`);

/** Google: Web & App Activity, whether it is on, with its tick boxes. */
export function googleActivityPage(isOn: boolean): string {
  return pageOf(`<c-wiz><h1>Web &amp; App Activity</h1><p>Saves your activity on Google sites and apps.</p>
    <div><button><span>${isOn ? "Turn off" : "Turn on"}</span><i aria-hidden="true">arrow_drop_down</i></button></div>
    <div><input type="checkbox" id="c1" checked><label for="c1">Include Chrome history and activity from sites, apps, and devices that use Google services</label></div>
    <div><input type="checkbox" id="c2"><label for="c2">Include voice and audio activity</label></div></c-wiz>`);
}

/** Amazon: advertising preferences. */
export const AMAZON_PAGE = pageOf(`<h1>Advertising Preferences</h1><form>
  <div><label><input type="radio" name="optout" value="0" checked><i></i><span>Show me interest-based ads provided by Amazon</span></label></div>
  <div><label><input type="radio" name="optout" value="1"><i></i><span>Do not show me interest-based ads provided by Amazon</span></label></div>
  <button type="submit">Submit</button></form>`);
