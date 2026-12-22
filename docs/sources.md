# Where the settings' names and addresses come from

Checked on 22 December 2026. The settings are behind sign-in, so none of this was seen on a signed-in
page: the words come from the companies' help pages where those could be read, and from guides that
quote the pages. "Not seen" in the last column means no source quotes the words exactly. A name that
is wrong costs a missing mark, never a wrong one: the reader matches whole names only.

## Names (`src/catalogue.ts`)

| Site | Setting | Private choice | Source | Certainty |
|---|---|---|---|---|
| Facebook | Show when you're active | Off | [MacRumors](https://www.macrumors.com/how-to/disable-active-status-facebook-messenger) | Quoted for the app |
| Facebook | Who can see your future posts? | Friends, or fewer | [Kaspersky](https://privacy.kaspersky.com/articles/facebook-mac-tight), [Privacy International](https://privacyinternational.org/guide-step/5612/guide-facebook-settings-and-good-practices) | Quoted |
| Facebook | Who can see your friends list? | Only me | [Kaspersky](https://privacy.kaspersky.com/articles/facebook-mac-tight) | Quoted; its answers not seen |
| Facebook | Who can see the people and Pages you follow? | Only me | [Kaspersky](https://privacy.kaspersky.com/articles/facebook-mac-tight) | Quoted; its answers not seen |
| Facebook | Who can send you friend requests? | Friends of friends | [Kaspersky](https://privacy.kaspersky.com/articles/facebook-mac-tight) | Quoted |
| Facebook | Who can look you up using your email address? (and phone number) | No one | [Comparitech](https://www.comparitech.com/blog/vpn-privacy/facebook-privacy-settings/) | Quoted; "the email address you provided" not seen |
| Facebook | Do you want search engines outside of Facebook to link to your profile? | Off | [Kaspersky](https://privacy.kaspersky.com/articles/facebook-mac-tight) | Quoted |
| Accounts Center | Activity from other businesses | No | [Meta](https://about.fb.com/news/2026/06/better-personalization-and-changes-to-controls-for-your-activity-from-other-businesses/), [Kaspersky](https://privacy.kaspersky.com/articles/facebook-mac-tight) | Name from Meta; the answers are quoted from before the 2026 change |
| Accounts Center | Ads about Meta; Ads in other apps; Categories used to reach you | No, or Off | [Kaspersky](https://privacy.kaspersky.com/articles/facebook-mac-tight) | Quoted |
| Instagram | Private account | On | [Kaspersky](https://privacy.kaspersky.com/articles/instagram-mac-medium/) | Quoted |
| Instagram | Show activity status | Off | [Kaspersky](https://privacy.kaspersky.com/articles/instagram-mac-medium/) | Quoted |
| Instagram | Show account suggestions on profiles | Off | [Kaspersky](https://privacy.kaspersky.com/articles/instagram-mac-medium/) | Quoted |
| Instagram | Who can send you message requests; Who can add you to group chats | Your followers, or No one; People you follow or have messaged before | [Kaspersky](https://privacy.kaspersky.com/articles/instagram-mac-medium/) | Quoted |
| TikTok | Private account; Personalized ads | On; Off | [Kaspersky](https://privacy.kaspersky.com/articles/tiktok-mac-tight) | Quoted for the website |
| TikTok | Activity status; Following list | Off; Only me | [BlackCloak](https://kb.blackcloak.io/en/articles/9634305) | Quoted for the app; not seen on the website |
| Google | Web & App Activity and its two tick boxes | Off | [Google](https://support.google.com/accounts/answer/54068?hl=en) | Quoted |
| Google | Search Services History; Personalized Recommendations in Search services | Off | [Google](https://support.google.com/websearch/answer/17025248?hl=en), [Google](https://support.google.com/websearch/answer/17026260?hl=en) | Quoted; still reaching accounts |
| Google | YouTube History | Off | [Google](https://support.google.com/youtube/answer/95725?hl=en_GB) | Quoted |
| Google | Personalized ads | Off | [Google](https://support.google.com/My-Ad-Center-Help/answer/12155656?hl=en) | Quoted |
| Google | Use YouTube History to personalize ads; Use areas to personalize ads; Help advertisers select ads for you | Off | [Google](https://support.google.com/My-Ad-Center-Help/answer/12156161?hl=en) | Quoted |
| Google | Shared endorsements | Off | [Google](https://support.google.com/accounts/answer/3403513) | Quoted |
| Amazon | Do not show me interest-based ads provided by Amazon | Chosen | [AppCyclopedia](https://appcyclopedia.com/guides/amazon-turn-off-activity-ads/) | Quoted; Amazon's own page can't be read by a tool |
| Amazon | Opt out of cross-context behavioral ads | Chosen | [CyberGuy](https://cyberguy.com/how-to/7-important-amazon-privacy-settings-to-change-right-now/) | Quoted; offered in some US states |
| Amazon | Browsing History | Off | [CyberGuy](https://cyberguy.com/how-to/7-important-amazon-privacy-settings-to-change-right-now/) | Quoted |

Meta said in June 2026 that it is ending "Your activity off Meta technologies", first in the US, so
neither the marks nor the map point to it, though older guides still do.

## Addresses (`src/map.ts`)

| Address | Source |
|---|---|
| facebook.com/privacy/checkup, amazon.com/adprefs | [National Cybersecurity Alliance](https://www.staysafeonline.org/articles/manage-your-privacy-settings) |
| facebook.com/settings?tab=privacy, facebook.com/adpreferences, amazon.com/privacyprefs, amazon.com/gp/history | [Simple Opt Out](https://simpleoptout.com/) |
| accountscenter.facebook.com/info_and_permissions, accountscenter.instagram.com/info_and_permissions/ | [Privacy Project](https://privacyproject.substack.com/p/delete-your-accountpart-2) (Facebook's without the page it names after it) |
| instagram.com/accounts/edit/ | Not seen in a source; the address of Edit profile |
| instagram.com/accounts/remove/request/permanent/, amazon.com/privacy/data-deletion, myaccount.google.com/data-and-privacy | [Mozilla](https://blog.mozilla.org/en/internet-culture/how-to-delete-instagram-facebook-online-accounts/) |
| tiktok.com/setting | [Online Tech Tips](https://www.online-tech-tips.com/delete-or-deactivate-tiktok-account-app-web/) |
| Google's others | The Google help pages above |

"Personal details › Account ownership and control", for deleting a Facebook account, is
[Mozilla's](https://blog.mozilla.org/en/internet-culture/how-to-delete-instagram-facebook-online-accounts/)
path for the app.

## Why it exists

[Navigating Social Media Privacy](https://petsymposium.org/popets/2025/popets-2025-0148.pdf)
(Charnsethikul, Zunquti, Lucas and Mirkovic, PoPETs 2025) asked 541 people about Facebook,
Instagram, X, LinkedIn, TikTok and Snapchat. 92% wanted at least one setting more private than its
default, 79% found at least one hard to locate, and 80% had never seen at least one. The study
counts five clicks to Facebook's and Instagram's ad setting. It didn't cover Google or Amazon.

## To confirm on a signed-in account

Open each address of the map and see that a mark stands beside every setting in the first table.
Look first at the rows whose last column has a doubt in it.
