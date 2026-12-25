# Cavies Studio privacy policy

Published at https://cavies.studio/privacy (the page is built from `studio/lib/studio-privacy.ts`; this file holds the same words). This is the dated copy the studio template asks for (studio-os `ops/legal/PRIVACY-POLICY-TEMPLATE.md`, template version 1). Do not change its policy text: when the policy changes, add a new dated copy.

Version 6 (14 December 2026) is kept in `privacy-policy-2026-12-14.md`, version 5 in `privacy-policy-2026-12-13.md`, version 4 in `privacy-policy-2026-12-11.md`, version 3 in `privacy-policy-2026-11-25.md`, version 2 in `privacy-policy-2026-11-14.md`, version 1 in `privacy-policy-2026-11-10.md`. What changed in version 7: the site now has pages for the free tools for practices, which run at tools.cavies.studio, so one sentence was added to "What we collect": "What you enter in our free tools for practices, at tools.cavies.studio, stays in your browser, on your device, and none of it is sent to us." Nothing else changed.

Status: a factual update from the approved plan for the tools pages (`docs/PLAN-tools-pages.md`, section 3). Publish this version with the tools pages, never after them. If the deploy happens on another day, correct the effective date in this file, in `studio/lib/studio-privacy.ts` and in `studio/tests/site-smoke.test.mjs`, and this file's name. Not legal advice; not reviewed by an adviser.

---


Version 7. Effective 26 December 2026.

## The short version

- This site collects only what you choose to send us, such as an enquiry, the request data that any website host sees, and a count of visits made without cookies. It has no ads and does not follow you to other sites.
- Your enquiry goes to our email at Google Workspace. Cloudflare hosts the site, runs the form's server code and the spam check, sends your enquiry on to our email, and keeps the form-limit codes. We do not sell your information.
- To see, correct or delete what we hold about you, email contact@cavies.studio.

## Who we are

Cavies Studio is the trading name of Tin Tran, a sole trader in Australia (ABN 34 606 128 810). In this policy "we" and "us" mean Tin Tran, trading as Cavies Studio.

You can reach us at contact@cavies.studio.

This policy covers this website (cavies.studio), enquiries and emails you send us, and the studio's own tools described below. Our games have their own privacy policies.

## What we collect

- **Enquiries.** When you send the form on our contact page, we receive your name, your email address, the service you picked, your website if you give one, and your message.
- **Emails and messages.** If you email us or message us on Telegram, we receive your address or username and what you write.
- **Request data.** When you visit, our host receives the standard information any website gets, such as your IP address, your browser and the page you asked for. It uses this to deliver pages and block attacks.
- **Spam check.** The contact form uses Cloudflare Turnstile to tell people from bots. Cloudflare collects signals from your browser and device for this check, as its Turnstile privacy notice explains: https://www.cloudflare.com/turnstile-privacy-policy/
- **Form limit.** To stop the form being flooded, we keep a one-way code made from your IP address (for IPv6, from its network part), with the time of each enquiry, in Cloudflare's storage. We do not keep the IP address itself.

We count visits with Cloudflare Web Analytics. For this count Cloudflare does not use cookies or your browser's storage, and it does not track you over time by your IP address, browser or similar details. It tells us which pages were viewed, which page or site a visitor came from, and their country, browser, operating system and type of device, with how fast each page loaded. It does not record the part of an address after a question mark. Its script comes from Cloudflare and reports back to this site's own address. Cloudflare does not load it for visitors in the European Economic Area, the United Kingdom and Switzerland. An ad or script blocker, or turning JavaScript off, stops the count. We do not use advertising, tracking pixels or social media plugins. Our own code sets no cookies. Two of your choices are kept in your browser, on your device, and are not sent to us: light or dark, if you use the switch, and sound on or off on the In action page. What you enter in our free tools for practices, at tools.cavies.studio, stays in your browser, on your device, and none of it is sent to us. Our fonts, images and videos are served from our own site. There are no accounts on this site and nothing to buy on it.

## How we use it

- To answer your enquiry and talk with you about your project.
- To keep the site and the form working and safe from abuse.
- To see which pages are read and how fast they load.
- To meet our legal duties.

We do not use your information for advertising, and we do not sell it.

## Who handles it

These providers handle information for us:

- **Cloudflare** hosts this site, runs the contact form's server code (Cloudflare Workers), sends each enquiry to our mailbox by email (Cloudflare Email Service), keeps the form-limit codes, runs the spam check (Turnstile) and counts visits (Web Analytics). Its privacy policy: https://www.cloudflare.com/privacypolicy/
- **Google** runs our email (Google Workspace), where each enquiry arrives. Its privacy policy: https://policies.google.com/privacy

We may also share information if the law requires it.

## Moving data between countries

We are based in Australia. Cloudflare and Google are based in the United States and may store or process data there and in other countries. Before sending personal information overseas, we take reasonable steps to make sure the recipient looks after it properly.

## How long we keep it

- **Enquiries and emails** stay in our mailbox while we need them for the conversation, any work that follows and our records. We delete them when you ask, unless the law says we must keep them.
- **Form-limit codes** stop counting after a day, and are deleted the next time an enquiry passes the spam check.
- **Request data** is kept by Cloudflare for a limited time under its own terms.
- **Spam check data** is handled by Cloudflare under its Turnstile privacy notice.
- **Visit counts** are kept by Cloudflare. It keeps each report in full for 7 days, then keeps a smaller sample. We can look back over the past six months. Cloudflare does not say when it deletes the sample.

## If we email you first

We sometimes email businesses about our services. We use work email addresses that businesses publish, for example on their own website. We keep a record of who we wrote to, when, and any reply, in our email and in a private file on our own computer. Every email says how to opt out. If you ask us to stop, we stop, and we keep your address only so that we do not write again.

## Our tools that use YouTube API Services

Cavies Studio uses an internal tool called "Cavies posting". It uses YouTube API Services to upload the studio's own videos to the studio's own YouTube channels. It has no public users: only the studio's own staff use it.

- **Terms.** By using Cavies posting, its users agree to be bound by the YouTube Terms of Service: https://www.youtube.com/t/terms. Google's Privacy Policy explains how Google handles data: https://policies.google.com/privacy
- **What it accesses.** It asks Google for one permission: to upload videos to the YouTube channel that approved it (the youtube.upload permission). It reads no YouTube data about anyone. It does not see viewers, comments, subscribers or analytics.
- **What it stores.** It stores that channel's authorisation token, encrypted, on the studio's own computer.
- **What it shares.** Nothing. The token is shared with nobody.
- **Cookies.** It uses no cookies or similar technology.
- **How to revoke access.** A channel owner can remove Cavies posting's access at any time in Google's security settings: https://myaccount.google.com/permissions. You can also email contact@cavies.studio and we will delete the stored token.

## Our games

Each of our games has its own privacy policy, which explains what that game does:

- Oddly Orderly: https://cavies.studio/games/oddly-orderly/privacy
- All Brain No Luck: https://allbrainnoluck.com/privacy/

## Links to other sites

This site links to LinkedIn, X and Telegram, and to projects we have worked on. Those sites have their own privacy policies.

## Security

The site uses HTTPS. The secret keys the form uses stay on our server and never reach your browser. Enquiry text is not stored in a site database or in our logs. No system is perfect. If a data breach is likely to cause serious harm, we will tell the people affected and the regulator as the law requires.

## Your rights

You can ask what we hold about you, and ask us to correct it, delete it or send you a copy. Email contact@cavies.studio. We check that the request is from you before we act. We aim to reply within 30 days. There is no charge.

If you are unhappy with our answer, you can complain to the Office of the Australian Information Commissioner (https://www.oaic.gov.au), or to the privacy regulator where you live.

## Changes to this policy

We will update this policy when what we do changes. The version and date at the top show which one you are reading. If a change affects what we collect or how we use it, we will publish the new version here before the change takes effect.

## Contact

For any question about this policy or your privacy, email contact@cavies.studio.
