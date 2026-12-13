# Cavies Studio website: handoff log

Newest first. This file is how the next session, or the owner, learns what happened without reading the whole thread.

No earlier handoff file exists in this repo. Before this file, history is in `git log`, in the "Updated" notes of `studio/docs/portfolio-sources.md`, and in `studio/README.md`.

## How to add an entry
<!-- Keep this note in the file. -->
- Add a new section at the top, under this note, headed `## <Title>: <D Month YYYY>`.
- Fill the five fields below. Write "none" rather than deleting a field.
- Plain English, short sentences. Name files, PR numbers and commit hashes.
- Record decisions the owner made, with the date, and decisions you made without them, labelled as yours.
- Never put secrets, tokens or account ids in an entry.
- One entry per milestone or merged PR. Do not edit old entries; add a new one that corrects them.

---

## The dark theme is live (site revamp, item 15): 13 December 2026

- **What shipped:** PR #90 (`3457e88`, squashed with `land.py`), live as production version `235e1935-22a8-4d43-b2b7-13b00b2993f9` (rollback target `c7e6fb46`, the wine-top release), with the enquiry form kept on. `darkThemeInProduction` in `studio/lib/theme.ts` is `true`. Every page carries `<meta name="color-scheme" content="light dark">` and two `theme-color` metas, apart from `/in-action` and the four Oddly Orderly pages, which stay as they are. A visitor whose system asks for dark gets the dark site; there is no switch on the page. A visitor on a light system gets the page as before; the one difference is the light `theme-color` (paper), which a phone browser may use for its bar. A production build carries no `?theme=` script. The three dark smoke checks now hold on both builds (the home page's head; every sitemap page and the 404 page; a browser set to dark gets the dark ground on `/` and `/privacy` and the light one on `/games/oddly-orderly`). One new deploy-gate test: a switch line that cannot be read is refused. No colour, CSS, page or wording changed in this PR; the look is PR #88 and PR #89.
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/`, with a built `studio/out/`: 209 of 210 on `235e1935` (13 Dec; the one failure was a connect timeout from this PC, see Open). The three dark checks passed on production, the browser one included. The live `/` has the `color-scheme` meta, two `theme-color` metas, no `data-theme` and no noindex; the live `/games/oddly-orderly` has no `color-scheme` meta; the live `/contact` shows "Send enquiry" and loads Turnstile, so the form is on. To see it: set the system to dark and open `https://cavies.studio`. The builder's report and the review: `cd3-report.md`, `cd3-review.md` in the studio's `output/showcase-2026-12/revamp/`.
- **Not verified:** a real phone, Safari, Firefox. The ticket shown after sending and the form with delivery on, in dark. A demo frame's ground in dark (a row in `docs/FEEDBACK.md`). Nobody has looked at the live site in dark with their own eyes; the owner picked the look from pictures of the test address.
- **Open:** nothing holds. The way back in code is `darkThemeInProduction = false` (a wholly light production build; the smoke checks then fail and say so); the fast way back is the rollback target. Rows in `docs/FEEDBACK.md`: a positive check in the production deploy, a smoke step for moving by link between a dark page and a light one, one retry in the smoke file's `request`, darker film posters as a later job. The smoke run's failure was the `/in-action` check on a connect timeout; the page was read by hand (200, indexable, in the sitemap).
- **Decisions:** the owner, 13 Dec 2026: "40a 41a" on the whole site in dark as built (switch it on; the Oddly Orderly pages stay light). The revamp seat's: the switch stays in the code as the way back; `/in-action` stays as it is; one review (Opus 5.5), nothing blocking, its findings are rows; moving by link between a dark and a light page was tried on the test Worker before the release.

---

## Every other page has its dark look; the switch stays off (site revamp, item 15): 13 December 2026

- **What shipped:** PR #89 (`e656e1d`, squashed with `land.py`). Not released: production is still version `c7e6fb46-16d0-460b-99df-ec6d58fbd4f6`, and a production build of this commit is the same light site, since `darkThemeInProduction` in `studio/lib/theme.ts` is still `false`. On a test build every page now opts in to the dark theme: `/business-systems`, `/games`, all 26 case studies (one `viewport` on `app/work/[slug]/page.tsx`), `/services/business-websites`, `/playable-ads` (the page around the demos), `/workflow` and the five film pages, `/privacy` and the 404 page. `/in-action` and the four Oddly Orderly pages stay light; none of their files changed. No new colour in dark. New roles in `globals.css`: `--band`, `--band-hover`, `--text-off`, `--lime-hover`, each with the light value the CSS had. `/privacy` borrows the game page's sheet; `app/privacy/page.module.css` puts one class on its `<main>` that reads that sheet's four colours through the roles. The FAQ plus sign uses `--text`, so it shows in dark on the home page and the services page. `scripts/deploy-cf.mjs production` refuses a build whose home page opts in while the switch is off, or when it cannot read the switch.
- **How to verify:** `npm run test:smoke` from `studio/` against a test build or the test Worker: 210 of 210 on test Worker version `dda34c63` (13 Dec), with the two new checks (every sitemap page and the 404 page opt in, apart from the five named light pages; a browser set to dark gets the dark ground on a test build and the light one on a production build). `tests/deploy-gate.test.mjs`: 9 of 9. Light against main: 0 differing pixels on 13 pages at 1440 wide and 3 at 390 wide. Pictures: `cd2-01..37-*.jpg`, `cd2-sheet.jpg`, `cd2-report.md` and the review `cd2-review.md` in the studio's `output/showcase-2026-12/revamp/`.
- **Not verified:** a real phone, Safari, Firefox. The ticket shown after sending, and the form with delivery on, in dark. A production build with the switch on. That Next honours `viewport` in `app/not-found.tsx` rests on the smoke check on the test Worker.
- **Open:** the owner's look at the whole site in dark (picks 40 and 41 in the studio's `departments/growth/PENDING.md`). On his yes: one small PR sets `darkThemeInProduction` to `true`, updates the checks and the README, then one release with the enquiry form kept on. Until then do not flip the switch. Four review rows and the builder's list of what looks weakest are in `docs/FEEDBACK.md`; none holds the release. The builder left 22 `site-smoke-browser-*` folders in the system temp folder because it could not tell which were its own.
- **Decisions:** the owner, 13 Dec 2026: "38a 39a" (the dark look is right, do the rest of the site). The revamp seat's: the Oddly Orderly pages and `/in-action` stay light and are shown to him as a question; film posters and screenshots keep their own colours; one review (Opus 5.5), nothing blocking, no fix pass.

---

## The home page's top sits in a wine panel; a dark theme lands switched off (site revamp, items 14 and 15): 13 December 2026

- **What shipped:** PR #88 (`1969853`, squashed with `land.py`), live as production version `c7e6fb46-16d0-460b-99df-ec6d58fbd4f6` (rollback target `4b39ecba`), with the enquiry form kept on. The home page's top (the headline, the sentence, "Send what you have", "See the work" and the "Ways to start" card) sits in a wine panel, the device of the Games card: paper words, "You make the calls." and the button in lime, the card in paper. No word, link or size changed. The site's CSS now runs on role tokens (`--ground`, `--text`, `--accent`, `--button` and so on) whose light values are the colours they replaced. A dark palette is defined for them and applies only to a page that opts in (`export const viewport = darkReady`) when the visitor's system asks for dark. One switch, `darkThemeInProduction = false` in `studio/lib/theme.ts`, keeps every page light in a production build, so the live site is light for everyone. Test builds keep dark on for `/`, `/apps`, `/work`, `/work/beigman-engineering` and `/contact`, and take `?theme=dark` or `?theme=light`. `studio/README.md` has a section "Colours and the dark theme". `docs/PLAN.md` is the studio's copy with his words.
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/`, with a built `studio/out/`: 206 of 208 on `c7e6fb46` (13 Dec; the two failures were connect timeouts from this PC, see Open). The live `/` has "Ways to start" inside the panel and no `color-scheme` meta; `/top/a` answers 404; the live `/contact` shows "Send enquiry" and loads Turnstile, so the form is on. Pictures: `cd1-01..10-*.jpg` and the accepted round `cd-01..51-*.jpg` in the studio's `output/showcase-2026-12/revamp/`.
- **Not verified:** a real phone, Safari, Firefox. The light theme's hover, focus, error and sent states and its phone widths, outside the home page: equal by a read of every mapping, not by a picture. A production build with the switch on. Nobody has looked at the live page since the release; the owner picked the look from pictures of the test address.
- **Open:** the dark theme is not live. Slice 2 does every other page on the test address (`/business-systems`, `/games`, the case studies, the two service pages, the films' pages, `/privacy`, the 404 page) on the branch `revamp/dark-all-pages`; the owner then looks; a last slice flips the switch for one release. `/in-action` and the Oddly Orderly pages stay as they are. Do not set `darkThemeInProduction` to `true` and do not add `colorScheme` to a page by hand before that: nothing but a manual smoke run would catch it (a row in `docs/FEEDBACK.md`). The smoke run's two failures on production were the network from this PC: the film check passed on a rerun, and `/in-action` was read by hand (200, indexable, in the sitemap).
- **Decisions:** the owner, 13 Dec 2026: "can we add some style/colour here instead of just plain white background? let's also add a dark mode for our website, so that it follows user's system default depending on who visits the site", then "38a 39a" on the three tops and the dark theme as built (the wine panel; the dark look, do the rest of the site). The revamp seat's: no switch on the page, since he asked for the system's setting; the top ships first, in light; the dark theme goes live in one release when every page is done; a page takes dark only when it has been done, never half; one review (Opus 5.5), nothing blocking, its findings are rows for slice 2.

---

## The home page's three big rows become an index (site revamp, item 13): 13 December 2026

- **What shipped:** PR #87 (`e77b292`, squashed with `land.py`), live as production version `4b39ecba-c8d9-4914-bac2-ee06d3cfdc26` (rollback target `c8c2e80d`, the ABN release), with the enquiry form kept on. On the home page each of the three big department rows is now the number, the big name and the round arrow; the sentence and the picture strip are off the rows and stay in the department cards under them. The list no longer fills the screen and the rows no longer widen on hover; the wine flood stays. At 1440x900 a row went from 226px to 131px and the first card starts 284px sooner. `studio/components/lobby/lobby-page.tsx` (`DirectoryRow`), `lobby.module.css` (about 150 lines out), `studio/lib/lobby.ts` (the Business systems department has no directory picture; `public/lobby/plan-strip.webp` is removed), one new assert in the home page's smoke check, `studio/docs/portfolio-motion.md`.
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/`, with a built `studio/out/`: 205 of 205 on `4b39ecba` on the second run (13 Dec, with `NODE_OPTIONS=--network-family-autoselection-attempt-timeout=5000`). The live `/` has a list named "Departments" with three rows and no picture in it; the live `/contact` shows "Send enquiry" and loads Turnstile, so the form is on. Pictures of the test address: `rows-01..09-*.jpg` in the studio's `output/showcase-2026-12/revamp/`.
- **Not verified:** reduced motion and the keyboard by hand. A real phone, Safari, Firefox. That no page looks different after the four review fixes rests on the diff: the pictures are of the commit before them. Nobody has looked at the live page since the release; the owner saw pictures of the test address.
- **Open:** two smoke checks failed once each and passed on a rerun of the same version, neither on a page this change touched: on the test Worker the `/work` "no card crosses the title" check at 1440x900 (its second time), and on production `/workflow/office` with a dropped connection (`ECONNRESET`). A row in `docs/FEEDBACK.md`. Two review findings stay as rows: a flex column left on `.directory`, and the longest name wrapping to two lines under about 326 px wide.
- **Decisions:** the owner, 13 Dec 2026: "do you think we're repeating ourselves w these 2 sections somewhat? or is it ok?", then "36a" (slim the rows to an index) and "37a" on the rows as built. On a design reference he sent with it: "yeah ignore it, i just found it's cool". The revamp seat's: the rows' widening on hover and the list's full-screen height went with the strip; one review (Opus 5.5), nothing blocking, four of its six findings fixed in the PR.

---

## The ABN on the privacy page and in the site data: 13 December 2026

- **What shipped:** privacy policy version 5 (effective 13 December 2026): "Who we are" now reads "Cavies Studio is the trading name of Tin Tran, a sole trader in Australia (ABN 34 606 128 810)." Dated copy `docs/legal/privacy-policy-2026-12-13.md`; the older copies stay as published. The Organization data in `studio/lib/structured-data.ts` gains `taxID`. This replaces the 10 Nov 2026 line "no ABN" (`docs/handoff/2026-11.md`). Owner's word, 13 Dec 2026. Live as production version `c8c2e80d-b381-490a-84ea-9527b8806f4d` (commit `a8765c1`, after the test-Worker crawl 205 of 205 and `gate.py run --full`); the live /privacy and the home page data were read after the deploy. No footer, game page, address or other copy changed.
- **How to verify:** open https://cavies.studio/privacy and read "Who we are" and the version line ("Version 5. Effective 13 December 2026."); the home page source has `"taxID":"34 606 128 810"` in the Organization block.
- **Not verified:** that the policy wording was read by an adviser; the footer and the game privacy pages still name no ABN, by the owner's instruction.

---

## A light Australian voice, and "Made in Australia." in the footer (site revamp, item 12): 13 December 2026

- **What shipped:** PR #86 (`781d1d1`, squashed with `land.py`), live as production version `55486609-95a9-4479-8700-13d9f5931bdf` (rollback target `26027c18`), with the enquiry form kept on. Six lines changed where a person talks: in the home questions "what we reckon should be built first", "No worries." and "Too easy." (`studio/components/home-questions.tsx`); "Rather have a chat?" there and in "Start small." (`pricing.tsx`); "Cheers, your enquiry has been sent." (`enquiry-form.tsx`); "No dramas." on the 404 page (`app/not-found.tsx`). The footer of every page says "Made in Australia." beside the copyright line; on a phone the two sit on their own row under the links (`footer.tsx`, `.footer-legal` in `app/globals.css`). Fifteen words in the project and game descriptions spell the Australian way (`lib/projects.ts`, `project-seo.ts`, `game-projects.ts`, `additional-projects.ts`); no product name, quote or identifier changed. The site still names no city.
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/`, with a built `studio/out/`: 205 of 205 on `55486609` (13 Dec, first run, with `NODE_OPTIONS=--network-family-autoselection-attempt-timeout=5000`). The live `/` has "Made in Australia.", "No worries." and "Too easy."; an unknown address answers 404 with "No dramas."; the live `/contact` shows "Send enquiry" and loads Turnstile, so the form is on. Pictures of the test address: `voice-01..09-*.jpg` in the studio's `output/showcase-2026-12/revamp/`.
- **Not verified:** the "Cheers" line on a page: no enquiry was sent anywhere, so it was read in the code and in the smoke test only. A real phone, Safari, Firefox, a screen reader. Nobody has looked at the live page since the release; the owner saw pictures of the test address.
- **Open:** the 404 page's browser tab shows the home page's title (a row in `docs/FEEDBACK.md`, planned). It is marked noindex, so no search result shows it.
- **Decisions:** the owner, 13 Dec 2026: "do you think it's worth "aussie"-fy our website? nothing crazy, just in some wording/text so that it's less boring.", then "33a 34a" on the lines before and after, then "35a" on the lines as built. The revamp seat's: no reviewer, since the change is words the owner read, a spelling pass and one footer line; no slang an overseas buyer must look up; none of it in facts, case studies or the legal pages.

---

## The top of the home page goes straight to the point (site revamp, item 11): 13 December 2026

- **What shipped:** PR #85 (`b1b06ea`, squashed with `land.py`), live as production version `26027c18` (rollback target `861434f7`), with PR #84. Under the headline the home page now has one sentence ("Business systems, games, websites and apps, for businesses in Australia and worldwide. Tell us what you need and a person replies within one business day."), "Send what you have" to `/contact`, "See the work" to `/work`, and a card "Ways to start, smallest first" (a written reply, free; a call or a quick demo, free; a scoped job, quoted up front). The three department rows follow, unchanged, their list named "Departments" for a screen reader. Words in `studio/lib/lobby.ts`, markup in `studio/components/lobby/lobby-page.tsx`, styles in `lobby.module.css`. `studio/README.md` and `studio/docs/seo.md` give the home page's order as it now is; `seo.md` says what `/contact` does now.
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/`, with a built `studio/out/`: 205 of 205 on `26027c18` (13 Dec, first run, with `NODE_OPTIONS=--network-family-autoselection-attempt-timeout=5000`). The live `/` has "Ways to start"; the live `/contact` shows "Send enquiry" and loads Turnstile, so the form is on. Pictures of the test address at eight sizes: `top-01..11-*.jpg` in the studio's `output/showcase-2026-12/revamp/`.
- **Not verified:** text-only zoom at 320 px (the fix rests on the CSS). Reduced motion on a picture. The keyboard, a screen reader, a real phone, Safari, Firefox. Nobody has looked at the live page since the release; the owner saw pictures of the test address.
- **Open:** the Australian voice (the owner's "33a 34a") is being built on the branch `revamp/aussie-voice` and is not live. The wide gap between the sentence and the card at 1920 px was shown to the owner and left.
- **Decisions:** the owner, 13 Dec 2026: "i also like their top section that goes straight into the point ... perhaps we should do sthg like that or switch thinsg around a wee bit", then "32a" on the built top (ship it, "Start small." stays under "Work with us."). The revamp seat's: the words, all lines the site already said; the first row's line is "What we would build first, and why." so the reply time stands once on the first screen; one review (Opus 5.5), nothing blocking, its four findings fixed in the PR.

---

## The home page's list follows the reel; two stronger asserts: 12 December 2026

- **What shipped:** PR #84 (`49cc0bd`, squashed with `land.py`). On main, not released: no page a visitor sees changes, so it rides with the next release. The home page's structured-data `ItemList` is the reel's eight in the reel's order (`lobbyReel`), not the `/work` list of 26. The smoke test for "Good questions." asserts that `id="pricing"` is found, the block is after it and before the footer, `id="questions"` is on the page, and the home page has no `FAQPage`.
- **How to verify:** `python ~/.cavies/gate.py run` (9 of 9 on `52a9540`, the branch's commit). The names in the built `studio/out/index.html` list, beside `lobbyReel` in `studio/lib/lobby.ts`.
- **Not verified:** the full smoke suite on a served build; each new assert was seen to fail on a doctored copy of the built home page only.
- **Open:** one row of PR #83 stays planned in `docs/FEEDBACK.md` (two documents list the home page's order without the questions block); it goes with the branch `revamp/top-ways-to-start`, which changes that order. A read of the In action page's open rows (12 Dec): 12 of 14 are still open, the table is in the studio's `output/showcase-2026-12/revamp/showcase-rows-read.md`.
- **Decisions:** the revamp seat's: the home page's list is the eight the page shows. Six rows closed in `docs/FEEDBACK.md`; two of them on the owner's words of 12 Dec 2026, "agree with your two calls" ("Selected work" stays; vPawHook and Cap Table stay in Websites and apps).

---

## Good questions: six first questions on the home page (site revamp, item 10): 12 December 2026

- **What shipped:** PR #83 (`5151075`, squashed with `land.py`). A block titled "Good questions." on the home page, after "Work with us." and its scope builder, before the footer: six closed questions (cost, how long, not technical, a rough idea, after launch, who owns the code and designs) and a "Send what you have" link to `/contact`. `studio/components/home-questions.tsx` is new and reuses the `faq-section` block of `/services/business-websites`; `studio/components/lobby/lobby-page.tsx` places it; eleven lines in `studio/components/lobby/lobby.module.css` set its width and give the title the size of "Work with us.". One new smoke check reads the section. Every answer is made from lines the site already says: no price, no length of time. Live in production as version `861434f7-04f9-4373-b744-bc19e0ee40b5`, after `gate.py run --full` on `5151075` and `deploy-ok` yes, with the enquiry form kept on. Previous version `cadc711c-f483-48df-93fa-4f3d9e70101f` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/`, with a built `studio/out/`: 204 of 204 on `861434f7` (12 Dec, first run, with `NODE_OPTIONS=--network-family-autoselection-attempt-timeout=5000`). Pictures of the test address at 1440, 1902 and 390 wide, closed and with question 4 open: the studio's `output/showcase-2026-12/revamp/questions-1..5-*.jpg`.
- **Not verified:** dark mode. Opening and closing a question by keyboard. The title's wrap in its narrow left column between 701 and 1000 px wide. A real phone, Safari, Firefox, a screen reader. Nobody has looked at the live page since the release; the pictures are of the test address.
- **Open:** three rows of the reviewer in `docs/FEEDBACK.md`, all planned, none blocking: two gaps in the new smoke check, and two documents that list the home page's order without the block.
- **Decisions:** the owner, 12 Dec 2026: asked "have we adopted what we could from booleanandbean?", was told a questions block was what was left worth taking, and said "agree, please og", "go*"; read the six answers and said "30a"; saw three pictures of the built block and said "31a". Mine: the title's size (the builder's step past the brief, kept); the handoff entry is written on main after the landing, not in the PR. One review (Opus 5.5): nothing blocking. Models: Sonnet 5.5 built the block and the check; Opus 5.5 reviewed; Fable 5.2 drafted the answers, briefed, read the diff and the pictures, landed, released and ran the smoke check. Disk: the worktree `cavies-homepage-wt-revamp` and branch `revamp/home-questions` are removed after this entry.

---

## The house rules section comes off the home page: 12 December 2026

- **What shipped:** PR #82 (`bd80f5e`, squashed with `land.py`). The "House rules" list under the three cards of "Work with us." is gone: the `houseRules` array and list in `studio/components/pricing.tsx`, its styles in `studio/app/globals.css` and `studio/components/lobby/lobby.module.css`, its smoke check. One new smoke check: the home page has no "House rules" heading and no `house-rule` class. "Start small.", the cards, the scope builder, `/contact` and the "Proves" lines are unchanged. Live in production as version `cadc711c-f483-48df-93fa-4f3d9e70101f`, after `gate.py run --full` on `bd80f5e` and `deploy-ok` yes, with the enquiry form kept on. Previous version `195e7268-cda4-4b09-9fbc-cb19b6a26024` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/`, with a built `studio/out/`: 203 of 203 on `cadc711c` (12 Dec, the second run). The first run was 193 of 203: one connection reset from the studio's PC during the sitemap crawl, and nine checks that had no pages to read after it. `git diff 4a9d913 bd80f5e -- studio/ gate.toml` prints only the new smoke check (`4a9d913` is the commit before slice 8 on PR #81's branch). Pictures: the studio's `output/showcase-2026-12/revamp/drop-rules-1440.jpg` and `drop-rules-390.jpg`.
- **Not verified:** the new smoke check was not run against a build that still had the section. A real phone, Safari, Firefox. Nobody has looked at the live page since the release.
- **Open:** none new. Two rows of PR #81 in `docs/FEEDBACK.md` are closed by this (rule 5's verdict, the verdicts' smoke check).
- **Decisions:** the owner, 12 Dec 2026, with a picture of the live section: "let's delete the House rules section, it looks a bit out of place." Mine: no review, since the diff is the reverse of a commit a reviewer read; no read by him before the release, since he asked for the deletion. On a lossy line the smoke check ran with `NODE_OPTIONS=--network-family-autoselection-attempt-timeout=5000`. Models: Sonnet 5.5 made the change and the check; Fable 5.2 briefed, read the diff and the pictures, landed, released and ran the smoke check. Disk: the worktree `cavies-homepage-wt-revamp` and branch `revamp/drop-house-rules` are removed after this entry.

---

## Clearer words: a Proves line on 31 pieces, after you enquire, Start small, house rules (site revamp, slices 5 to 8): 12 December 2026

- **What shipped:** PR #81 (`9fd8192`, squashed with `land.py`). Each of the 31 pieces of work has a "Proves" line (`proves`, a required field in `studio/lib/projects.ts`, `additional-projects.ts`, `workflow-demo.ts`): first among the facts on case study and film pages, under each name in the plain list on `/work`. `/contact` has "After you enquire" (three facts and a "Next:" line) and a first line that starts "Start small."; the sent line and the ticket's foot say "within one business day". The home page's "Work with us." opens with "Start small." and ends with "House rules", five lines, each "True" or "False" as a word (`studio/components/pricing.tsx`). The gate's "workflow film lengths" check no longer skips content changes. Live in production as version `195e7268-cda4-4b09-9fbc-cb19b6a26024`, after `gate.py run --full` on `9fd8192` and `deploy-ok` yes, with the enquiry form kept on. Previous version `fcf1336c-0c29-4f2d-b193-bf6b4f9dad7c` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/`, with a built `studio/out/`: 202 of 203 on `195e7268` (12 Dec, about 10 minutes). The one failure, "the in-action page is public", was a connection timeout from the studio's PC (30% of pings to the site's address were lost then; the page and its films answered 200 and 206 by curl). It passed when run again beside "public sitemap retains" with `NODE_OPTIONS=--network-family-autoselection-attempt-timeout=5000`. By hand: `/` shows "Start small." and "House rules"; `/contact` shows "After you enquire" and a "Send enquiry" button; `/work/solscan` shows a "Proves" row. The lines and their records: the studio's `output/showcase-2026-12/revamp/proves-lines.md`; pictures `proves-*.jpg` and `clear-*.jpg` beside it.
- **Not verified:** the sent line and the ticket's foot on a real page: no enquiry was sent anywhere, and the test Worker's form is off. A clean 203 of 203 in one run on `195e7268`. A real phone, Safari, Firefox, a screen reader. The four 1920x1080 frames of the slices 6 to 8 sheet were not read. Nobody has looked at the live pages since the release; the owner read the words on the test address.
- **Open:** eight rows in `docs/FEEDBACK.md` (PR #81): two planned (form-off words for "After you enquire", one more smoke assert for the verdicts), one planned for a later tidy (two block shapes for the Proves line), two needs info (the posters check that failed once, the `/work` link's description in an accessibility tree), three no change on the owner's pick.
- **Decisions:** the owner, 12 Dec 2026: "28a 27a" (the 31 lines stand; the first step is a free written reply and a free call or quick demo if wanted, no booking page, no new field) and "29a" (the words go live as built; he was offered a shorter rule 5 and the form first on phones, and told of "Quoted in a day" beside "within one business day"). Mine: slices 5 to 8 in one PR; "within one business day" stays, since he did not say "within 24 hours" holds on weekends; six lines reworded for truth and plain words before he read them; the crypto terms a checker flagged stay. Reviews: one `reviewer` read of slice 5 and one of slices 6 to 8, nothing blocking in either. Models: Opus 5.5 built slice 5 and slices 6 to 8 and reviewed both; Sonnet 5.5 built the review fixes; Haiku 5.5 ran the copy checklist; Fable 5.2 briefed, read the diffs and sheets, wrote the pick pages, landed, released and ran the smoke check. Disk: the worktree `cavies-homepage-wt-revamp` and branch `revamp/proves-lines` are removed after this entry.

---

## A `/work` smoke test waits for the first frame; production follows main: 12 December 2026

- **What shipped:** PR #80 (`417d2d0`, squashed with `land.py`): in `studio/tests/site-smoke.test.mjs`, the "All work in ..." tests wait two frames between the wait for `/work` and the read of the frame counter. The page is unchanged. Live in production as version `fcf1336c-0c29-4f2d-b193-bf6b4f9dad7c`, after `gate.py run --full` on `417d2d0` and `deploy-ok` yes, with the enquiry form kept on. It carries PR #79 (the four unused pictures) too. Previous version `a451d229-91dd-447d-ab85-9cd264b5478a` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/`, with a built `studio/out/`: 200 of 200 on `fcf1336c` (12 Dec, about 8 minutes). The cause and the forced failure are in the studio's `output/showcase-2026-12/revamp/work-test-waits-report.md`.
- **Not verified:** nobody has looked at the live pages since the deploy; no page was meant to change. The four removed pictures' old addresses were not asked for on production.
- **Open:** "1440x900: no card crosses the title" failed once on 12 Dec for a cause this read did not name (row in `docs/FEEDBACK.md`, needs info). It passed in five runs of the `/work` browser tests and in the 200.
- **Decisions (mine):** the cause of the failure on production after PR #78 is taken to be the same as the one on PR #79's crawl; its own message was not kept. No review: a test file only. Models: Opus 5.5 found the cause and fixed the test; Fable 5.2 briefed, read the diff, landed, deployed and ran the smoke check. Disk: the worktree `cavies-homepage-wt-revamp` and branch `revamp/work-test-waits` are removed after this entry.

---

## Four pictures nothing uses come out: 12 December 2026

- **What shipped:** Meow's word of 12 Dec 2026 ("pls clean up everything (imaegs/videos/media that are old/outdated)"). PR #79 (`60d6e13`, squashed with `land.py`): `studio/public/brand/sleeping-cavy.png`, `studio/public/work/seitrace.webp`, `studio/public/work/seitrace-header.webp` and `showcase/film/public/sleeping-cavy.png` are removed (259,230 bytes); one line of `studio/docs/seo.md` follows the home page's description. 215 of the 219 media files git tracks are in use and stay. On main only: no page changes, so it goes to production with the next deploy. Production is still version `a451d229-91dd-447d-ab85-9cd264b5478a`.
- **How to verify:** build the site and check that every local address in `studio/out/` points to a file that is there: 1,197 addresses, 0 missing, before and after (the builder's checker, tested once by moving a picture away). The table of all 219 files is in the studio's `output/showcase-2026-12/revamp/media-cleanup-report.md`.
- **Not verified:** the test Worker's crawl was 198 of 200 (version `8ee215fe-0b45-471b-85c9-bf80d93cb82b`): "All work in Websites and apps" at 1440x900 and its parent, the test's frame counter saw 0 rows where it expects 21. It was not run again. Text drawn very small in a picture may have been missed by the builder's OCR pass for old words.
- **Open:** that `/work` browser test has now failed once on three unrelated changes in one day; a read of its waits is briefed (the studio's `growth/showcase/revamp/briefs/work-test-waits-brief.md`), row in `docs/FEEDBACK.md`. Two pictures on `/work/brrr` show "By Cavies Labs" in Brrr's own header; left as they are, told to Meow, row in `docs/FEEDBACK.md`.
- **Decisions (mine):** his word is read, for the site, as "media no page uses comes out"; pictures still shown are not touched. No review: no page, form or data changes. Models: Opus 5.5 found and removed the files; Fable 5.2 briefed, read the diff and landed. Disk: the worktree `cavies-homepage-wt-revamp` stays for the test read, on branch `revamp/work-test-waits`; branch `revamp/media-cleanup` is deleted.

---

## The sharing card, redrawn for the three departments: 12 December 2026

- **What shipped:** Meow's word of 12 Dec 2026 ("yep pls go ahead with the redrawn, give me somethin for linkedin banner and X as well thanks.") and his pick "19a" the same day (version A). PR #78 (`854f5a6`, squashed with `land.py`): `studio/public/brand/social-card.png` now draws "We build the systems. You make the calls." with Business systems, Games, Websites and apps under it; a row for it in `docs/PROVENANCE.md`; `studio/docs/seo.md` names the three departments. Drawn by code, no image model (the studio's `output/social-2026-12/source/build_social.py`). Live in production as version `a451d229-91dd-447d-ab85-9cd264b5478a`, after `gate.py run --full` on `854f5a6` and `deploy-ok` yes, with the enquiry form kept on. Previous version `6e54fc0d-0166-4e4d-b230-3a13cd13e711` (the rollback target).
- **How to verify:** the SHA-256 of `https://cavies.studio/brand/social-card.png` equals that of `studio/public/brand/social-card.png` (checked after the deploy, 104,723 bytes); the home page's `og:image` tags still say 1200 by 630 and the alt text of PR #77.
- **Not verified:** how X, LinkedIn and chat apps show a shared link now: each keeps its own copy of the old card for a while, and nobody has shared a link since. The full smoke run after the deploy was 198 of 200: one `/work` browser test and its parent failed once ("All work in Websites and apps" at 1440x900) and passed in a run of the `/work` browser tests minutes later (91 of 91). A clean 200 of 200 on this version was not seen.
- **Open:** two `/work` browser tests have now each failed once and passed on the next run, on 12 Dec. Rows in `docs/FEEDBACK.md`, needs info.
- **Decisions (mine):** none on the site. Outside the repo, the same design went up as the X header of @CaviesStudio and as the owner's own LinkedIn banner (his "20a"); the company page's cover waits on him. Models: Sonnet 5.5 drew the pictures and built the PR; Fable 5.2 briefed, read the pictures, landed and deployed. Disk: worktree `cavies-homepage-wt-card` and branch `revamp/social-card` removed after this entry.

---

## The plans section follows the three departments: 12 December 2026

- **What shipped:** Meow's word of 11 Dec 2026 ("feel like we should update this part too to match with the new narrative") and his picks "15a 16a" (11 Dec) and "17a 18a" (12 Dec). PR #77 (`a00835d`, squashed with `land.py`): the home page's section is "Work with us.", three cards, Business systems and Websites and apps ("Monthly, tailored quote") and Playable ads ("Fixed price, quoted in a day"); the scope builder's first row and the enquiry form's list are those three and "Not sure yet"; Security audit leaves the offers; the home page's title is "Cavies Studio | Business systems, games, websites and apps"; the descriptions and link texts that named the old three follow. The Worker still accepts the three old service names, unseen, so an enquiry from a page opened before the change is not refused. Delivery, rate limits and the spam check have no diff. Live in production as version `6e54fc0d-0166-4e4d-b230-3a13cd13e711`, after `gate.py run --full` on `a00835d` and `deploy-ok` yes, with the enquiry form kept on. Previous version `846604a1-e0c5-49b8-b491-a9d404c76a0d` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/`, in a checkout with a built `studio/out/`: 200 of 200 after it went live. By eye: `https://cavies.studio/#pricing` shows the three cards; `https://cavies.studio/contact` lists four choices under "What can we help with?". `npm run test:enquiry` (47 tests) proves each new name and each old name is accepted and an unknown one refused, with delivery stubbed.
- **Not verified:** no enquiry was sent to any system, so no real send with a new service name has been seen in the inbox. Not tried: a real phone, Safari, Firefox. Meow read the words on the test address before the title and four review rows went in; nobody has looked at the live page since.
- **Open:** the social card's picture (`studio/public/brand/social-card.png`) still draws "Website design & frontend engineering for your business."; its alt text now names the three departments. A new card is a picture and Meow's to accept. A row in `docs/FEEDBACK.md`.
- **Open:** `studio/docs/seo.md` line 3 still gives the old positioning. A row, planned.
- **Open:** one smoke test ("1440x900: no card crosses the title") failed once on the test Worker and not again in three later runs. A row, needs info.
- **Decisions (mine):** the cards' words, taken from the departments' own pages (he read them); the old service names kept as accepted; no enquiry sent even from the test Worker, which is a form-off build; "Ways to work with us" at the foot of `/apps` and `/business-systems` and "Work with us" in the footer; "Work: systems, websites, apps and games" as `/work`'s title. All his to overrule. One reviewer read (Opus 5.5) of the first four commits: nothing blocking, five findings, all fixed in the PR. Models: Opus 5.5 built the section and reviewed it; Sonnet 5.5 built the two small passes; Fable 5.2 briefed, read the pictures, landed and deployed. Disk: worktree `cavies-homepage-wt-plans` and branch `revamp/plans-section` removed after this entry.

---

## Visit counts are on (Cloudflare Web Analytics): 11 December 2026

- **What shipped:** Meow's "13a" of 11 Dec 2026 on the pick page (visit counts with Cloudflare Web Analytics, the privacy page changed first). PR #75 (`98592a7`, squashed with `land.py`): the privacy page is version 4, effective 11 December 2026, with a dated copy in `docs/legal/privacy-policy-2026-12-11.md`; `CLAUDE.md` and `studio/README.md` no longer say "no marketing analytics". Live in production as version `846604a1-e0c5-49b8-b491-a9d404c76a0d`, after `gate.py run --full` on `98592a7` and `deploy-ok` yes, with the enquiry form kept on. Previous version `ac530a21-e14c-4c5a-ba21-ef9e6118e9ad` (the rollback target). Then, in Cloudflare (the account the Worker is in, site tag `967c0d32...`), with the `cf` CLI: one configuration rule on the zone (`disable_rum`) that keeps the script off `/playable-ads/demos/*` and `/games/oddly-orderly/privacy`, and the Web Analytics site set to `auto_install` true, `enabled` true, `lite` true. No code in the repo adds the script: Cloudflare adds it at the edge. This entry replaces the builder's early one for part 1.
- **How to verify:** `curl -sL --compressed -H "User-Agent: Mozilla/5.0 Chrome/130" -H "Accept: text/html" -H "Sec-Fetch-Dest: document" https://cavies.studio/work | grep -c cloudflareinsights` gives 1, and 0 for `/games/oddly-orderly/privacy` (a curl without those headers sees no script and proves nothing). `cf rum site-info list --per-page 50` shows the three fields. Read in a clean headless Chrome after it went on: the script is on `/`, `/work`, `/contact`, `/privacy`, `/work/emberline` and `/games/oddly-orderly`, absent on the game's privacy page and on a demo file; every report request to `/cdn-cgi/rum` answered 204; no cookie was set on any page; the only new host is `static.cloudflareinsights.com`. `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/`: 197 of 199 with the counting on, the two being one `/work` test and its parent, fixed in the PR that carries this entry (90 of 90 for the `/work` browser tests after the fix).
- **Not verified:** that counts show in Cloudflare's Web Analytics dashboard (the report requests were accepted; nobody has read the dashboard yet). That visitors in the EEA, the UK and Switzerland get no script (no address there to test from). The other two demo files. No adviser has read the privacy page's words; one reviewer read them against Cloudflare's own pages. A full 199 of 199 in one run after the test fix was not run.
- **Open:** to turn it off: `cf rum site-info update <site tag> --auto-install=true --enabled=false --lite=true` (give all three fields, an update resets the ones left out), then put the privacy page back to say so. Keep `lite` true while the page says visitors in the EEA, the UK and Switzerland get no script.
- **Open:** with the counting on, a visitor who opens an address with a hash (for example `/work#collaborations`) is taken to the heading only once Cloudflare's script has arrived, because it is a deferred script. How long that is on a slow line was not measured. A row in `docs/FEEDBACK.md`.
- **Open:** during the turning on, the site was switched off for about two minutes and on again: the worker's first probe lacked `Accept: text/html` and saw no script. Nothing else was touched.
- **Decisions (mine):** `lite` stays true, as it was set before; the script is kept off the game's own privacy page, because that page says the game uses no analytics; the smoke test for `/work#collaborations` holds back only the site's own scripts. All his to overrule. Models: Sonnet 5.5 wrote the privacy page's words and turned the counting on; Opus 5.5 reviewed the words once (nothing blocking, eight findings, all answered in `docs/FEEDBACK.md`); Fable 5.2 briefed, made the reviewer's four wording fixes and the one-line test fix, landed and deployed.

---

## The revamp's open rows and the department links: 11 December 2026

- **What shipped:** PR #73 (`05f227c`) and PR #74 (`bb9a1f2`), both squashed with `land.py`, after Meow's "pls work on any other open items" of 11 Dec. PR #73: GitHub's four dependency alerts are closed (`cross-spawn`, a nested `minimatch`, build tools only), and no em-dash is left on the case study pages or in their structured data. PR #74: `/work?department=...` paints its own department from the first frame (layout shift from first paint at 1440x900 was 0.59, now 0); a screen reader and the Tab key meet each `/work` entry once; on phones a passing card keeps clear of the kind label; each department page has one link at the foot of its work into its cut of `/work` ("All work in Business systems", "All work in Games", "All work in Websites and apps"); the lobby reel no longer can stop after its first entry. Live in production as version `ac530a21-e14c-4c5a-ba21-ef9e6118e9ad`, after `gate.py run --full` on `bb9a1f2` and `deploy-ok` yes, with the enquiry form kept on. Previous version `baaf8c01-5711-4b17-a692-07b8d3f0e1a4` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/`, in a checkout with a built `studio/out/` (one test reads the export), with `NODE_OPTIONS="--no-network-family-autoselection --dns-result-order=ipv4first"` from this PC. After it went live: 195 of 198 on the full run; the three that failed did so on connection errors from this PC (a reset and two connect timeouts, with 40 to 50% of pings to the site's two addresses lost at the time and none to other hosts), and each passed when run again. Ten requests from the studio's Singapore server all answered in under 0.15 s. By eye: open `https://cavies.studio/games`, press "All work in Games" under the work: `/work` opens on Games, five rows, with no flash of all 31.
- **Not verified:** no person has looked at the live pages; PR #74 was read on pictures from a local build in headless Chrome (`open-items-b-*.jpg` in the studio's `output/showcase-2026-12/revamp/`). Not tried: a real phone, Safari, Firefox, a real screen reader, the eight-second fallback on a real slow line (its test moves the page's clock), the development build after the `<html>` warning fix. A clean 198 of 198 against production in one run was not seen, for the connection errors above.
- **Open:** the site's fonts swapping in shift `/work` by about 0.33 at 1440x900 from the start of the load, on every wide page that rewraps; the cure is a site-wide change to how fonts load. A row in `docs/FEEDBACK.md`, planned.
- **Open:** `components/lobby/live-window.tsx` and `components/in-action/stage.tsx` read only the first entry of their `IntersectionObserver`, as the reel did. A row in `docs/FEEDBACK.md`, planned.
- **Open:** Search Console, read on 11 Dec in the studio browser: 37 pages indexed, 9 not; the sitemap was sent again (46 addresses) and indexing asked for `/`, `/business-systems`, `/games`, `/apps`, `/work` and `/workflow`. There is no Google Analytics property and no Tag Manager for the site, and the site sets no cookie. The studio's seat re-reads the pages report in January. Two calls still wait for Meow's word with no hold: "Selected work" over all 31 on `/work`, and vPawHook and Cap Table in Websites and apps.
- **Decisions (mine):** the three links' words and their place; colons and a bar where the em-dashes were, and `20 / 26` for the project number line; the band on `/work` held at the reel's height until the scripts run, short again after eight seconds without a live reel; all his to overrule. One reviewer read (Opus 5.5) of `05f227c..57f6fc0`: nothing blocking, four findings, two fixed in the PR and two rows in `docs/FEEDBACK.md`. Models: Sonnet 5.5 built PR #73, ran the search check and built PR #74's second pass; Opus 5.5 built PR #74 and reviewed it; Fable 5.2 briefed, read the pictures, landed and deployed.

---

## The films' row, public film pages, true docs (site revamp, slice 4, the last): 11 December 2026

- **What shipped:** PR #72 (branch `revamp/films-docs`), slice 4 of `docs/PLAN.md`. `/business-systems` has a films' row, "Watch a whole job.", between "How a job runs." and "Selected work.": five poster cards to `/workflow/<slug>`, the made-up-data note once, a link to `/workflow`. `/workflow` and the five film pages are indexable and in the sitemap (Meow's 4a of 10 Dec); the test build stays noindex. The fire film is titled "One fire engineering job, start to finish". The picture rule is rewritten as it stands (README and root `CLAUDE.md`), `portfolio-motion.md` is rewritten, `hero-motion.md` is deleted, `enquiry-delivery.md` describes today's path. Faults fixed: the lobby reel's picture crossing its facts (now held clear from 1000 px wide, only where it touched), the header's "Let's talk" at 320 px, the blank band on `/work` before its script, a hash that does not decode taking `/work` down, PR #71's test gaps, dead links to amoeba.family and vpawhook.com, Emberline's "Four calculators", unused `ProjectCard` and `ProjectIndex`, the workerd test's 429. Landed as `951a035` (squash, `land.py`) and live in production as version `baaf8c01-5711-4b17-a692-07b8d3f0e1a4`, after `gate.py run --full` on `951a035` and `deploy-ok` yes, with the enquiry form kept on. Previous version `bca7a9eb-ad50-4887-a879-e0310e7e3f4b` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/` (158 of 158 after it went live, with `NODE_OPTIONS="--no-network-family-autoselection --dns-result-order=ipv4first"` from this PC). By eye: on `/business-systems`, under "Watch a whole job.", five film cards, each opening its film page. `https://cavies.studio/sitemap.xml` lists `/workflow` and the five film pages.
- **Not verified:** no person has looked at the live pages. They were read on pictures from a local build in headless Chrome (`slice4-*.jpg`, `slice4b-proof.jpg`, `slice4c-proof.jpg` in the studio's `output/showcase-2026-12/revamp/`). Not tried: a real phone, Safari, Firefox, a screen reader, touch scrolling for the anchor re-landing on `/work`, and what search engines make of the newly indexable pages. Two tightened tests (the poster assert, the lazy-poster wait) were not seen failing first.
- **Open:** the font error once seen on `/contact` did not reproduce on a local build and is not fixed; it most likely comes from Turnstile's frame with the form on (a row in `docs/FEEDBACK.md`, needs info).
- **Open:** GitHub reports 4 dependency vulnerabilities on the default branch (1 critical, 2 high, 1 low). Not read yet; a row in `docs/FEEDBACK.md`.
- **Open:** rows left planned in `docs/FEEDBACK.md`: `/work?department=` paints All first, a screen reader meets each `/work` entry twice, a card grazes the kind label mid-pass on phones, em-dashes on case study pages, the unused `.project-card` styles, one smoke test that failed once and passed twice. Two calls still wait for Meow's word with no hold: "Selected work" over all 31 on `/work`, and vPawHook and Cap Table in Websites and apps.
- **Decisions (mine):** where the films' row sits and its words, the fire film's new title, the reel's picture made smaller where it touched its facts (15% to 22% between 1024 and 1280 px wide and at 1440x960), the lobby's cropped directory windows and one-degree card tilt left outside the picture rule's wording; all his to overrule. One reviewer read (Opus 5.5) of `2e6939e..ba78808`: nothing blocking, nine findings, all fixed in the PR. Models: Opus 5.5 built the slice and reviewed it; Sonnet 5.5 built passes b and c; Fable 5.2 briefed, read the pictures, landed and deployed.

---

## The whole reel on /work, with filters (site revamp, slice 3): 11 December 2026

- **What shipped:** PR #71 (branch `revamp/work-reel`), slice 3 of `docs/PLAN.md`. `/work` is the lobby's reel, whole: 31 entries (26 case studies and the five workflow films), with four filter chips by department (All 31, Business systems 7, Games 5, Websites and apps 21), the filter kept in the address (`/work?department=games`), and every entry once as a plain row under it, past collaborations under their own heading. The lobby's reel does not change. The four planned rows of PR #69 are fixed. Landed as `9d48dcc` (squash, `land.py`) and live in production as version `bca7a9eb-ad50-4887-a879-e0310e7e3f4b`, after `gate.py run --full` on `9d48dcc` and `deploy-ok` yes, with the enquiry form kept on. Previous version `329d56ab-1052-4937-8b68-3c97b25fe4bc` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/` (126 of 126 after it went live, with `NODE_OPTIONS="--no-network-family-autoselection --dns-result-order=ipv4first"` from this PC). By eye: on `/work`, press "Games": the counter reads "/05" and the list under the reel shows five rows.
- **Not verified:** no person has looked at the live page. It was read on pictures from a local build in headless Chrome (`slice3-*.jpg`, `slice3b-proof.jpg`, `slice3c-proof.jpg` in the studio's `output/showcase-2026-12/revamp/`) at 1440x900, 1920x1080, 1902x1425, 390x844, 390x664, 360x600 and 320x568. Not tried: a real phone, Safari, Firefox, a screen reader, a real screen's frame rate.
- **Open:** thirteen rows of PR #71 in `docs/FEEDBACK.md`, none blocking. Most are planned for slice 4: the blank band until the script loads, `?department=` painting All first, three test gaps, the unused `ProjectCard` and `ProjectIndex`, the header's "Let's talk" wrapping at 320 px wide.
- **Open:** two calls wait for Meow's word, with no hold on anything: the reel of all 31 is titled "Selected work", and vPawHook and Cap Table sit in Websites and apps though their categories say "game".
- **Open:** the film pages are still noindex and out of the sitemap. Slice 4 makes them indexable and adds the films' row to `/business-systems`.
- **Decisions (mine):** which department each project is in, where the films sit under All (after Tyche), the filter in the address; all at the end of `docs/PLAN.md`, his to overrule. Shipped without a look from him first, as the plan says for a slice. One reviewer read (Opus 5.5) of `bd7be39..4b83c5e`: nothing blocking; passes b and c after it were CSS, one attribute and tests, read by the seat on pictures. Models: Opus 5.5 built the slice and reviewed it; Sonnet 5.5 built passes b and c; Fable 5.2 briefed, read the pictures, landed and deployed.

---

## The work grid lines up on the department pages: 11 December 2026

- **What shipped:** PR #70 (branch `revamp/apps-align`), on Meow's words of 11 Dec after he looked at the live pages ("mostly good, but the /apps page could use some better alignment here", with a picture of the "Selected work." grid). In the work grid every picture frame is 16:10, a tall picture is cut from its foot, and the labels, the names, the descriptions and the links each sit on one line across a row. The grid on `/apps` fills its row: four across from 1180 px, two by two below, one column on a phone, where each picture stays whole. Also in the PR: `docs/PLAN.md` copied from the studio's plan, and the Lantern Burst row in `docs/FEEDBACK.md` set to declined (Meow, "12c": the site adds no line about AI-generated art). Landed as `c207f3b` (squash, `land.py`) and live in production as version `329d56ab-1052-4937-8b68-3c97b25fe4bc`, after `gate.py run --full` on `c207f3b` and `deploy-ok` yes, with the two enquiry variables set as in the entry below. Previous version `278a19c7-4d51-4ecd-8347-50cd5bcbe7e2` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/` (93 of 93 after it went live). By eye: on `/apps` at a laptop width, the four cards under "Selected work." fill the row and their names sit on one line.
- **Not verified:** no person has looked at the live grid since. It was read on two pictures from a local build in headless Chrome (`slice2b-proof.jpg` and `slice2c-proof.jpg` in the studio's `output/showcase-2026-12/revamp/`) at 1902, 1440, 1100 and 390 px wide. Not tried: Safari, Firefox, widths between those.
- **Open:** a grid of three or five cards would still leave one alone on its last row under 1180 px. No page has such a grid today.
- **Open:** the workerd enquiry test fails with 429 once its local ledger holds 100 enquiries in 24 hours (a row in `docs/FEEDBACK.md`, planned). Until then: clear the git-ignored `studio/tests/workerd/.wrangler/state` when no local Worker process runs.
- **Open:** the host figure is dropped (Meow, 11 Dec: "let's just remove the host, the website doesn't need one imo"). Draft PR #68 is closed unmerged and its branch deleted. Nothing of it was on main.
- **Decisions (mine):** the second pass (the grid fills its row) was not in Meow's words; his picture showed the empty column. No reviewer read the PR: CSS and one wrapper element, no structure change. Models: Sonnet 5.5 built both passes; Fable 5.2 briefed, read the pictures, landed and shipped.

---

## The three department pages (site revamp, slice 2): 11 December 2026

- **What shipped:** PR #69 (branch `revamp/departments`), slice 2 of `docs/PLAN.md`. Three new pages in the lobby's look: `/business-systems` (the live window onto In action, the twelve fields, how a job runs), `/games` (the Lantern Burst demo ad in a phone frame, a still until "Tap to play"; the four games; playable ads as the service) and `/apps` (four projects shown large, then four more). The menu, the footer and each lobby card's "Enter the department" lead to them. `/games` is a page now, no longer a 302 to `/#games`. Landed as `e8938cc` (squash, `land.py`) and deployed to production as version `278a19c7-4d51-4ecd-8347-50cd5bcbe7e2` (`ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`), after `gate.py run --full` on `e8938cc` and `deploy-ok` yes. Previous version `2b6d7a63-4254-4a6f-a1c7-d7497a2a1e11` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/` (93 of 93 after the deploy, with `NODE_OPTIONS="--no-network-family-autoselection --dns-result-order=ipv4first"` from this PC). By hand: `/business-systems`, `/games` and `/apps` answer 200, each with its name as the `h1` and no `noindex`; `/contact` still shows "Send enquiry".
- **Not verified:** no person has looked at the three pages. They were read on pictures from a local build in headless Chrome (`slice2-*.jpg` in the studio's `output/showcase-2026-12/revamp/`), at 1440x900, 1920x1080, 390x664 and 360x600. Not tried: a real phone, Safari, Firefox, a screen reader. The demo's end button was not followed through to the quote form on the live site. The live window's frame rate on `/business-systems` was not measured.
- **Open:** six "Reviewer (PR #69)" rows in `docs/FEEDBACK.md`, none blocking; four are planned for slice 3.
- **Open:** whether the site says that Lantern Burst's art is AI-generated is Meow's call (the studio's `departments/growth/PENDING.md`, code 12). No public page says it today.
- **Open:** slices 3 and 4 of `docs/PLAN.md` (the reel on `/work` with filters, the films' row, the docs). The host figure is not on the site: Meow turned its faces down on 11 Dec, and draft PR #68 waits for his pick of a new face.
- **Decisions (mine):** the addresses `/business-systems`, `/games` and `/apps`. The titles, the descriptions and nine new lines of words, listed in `slice2-report.md` beside the pictures; Meow has not read them. Shipped without a look from him first, as the plan says for a slice. Models: Opus 5.5 built the slice and reviewed it once (nothing blocking); Fable 5.2 briefed, read the pictures, landed and deployed.

---

## The lobby is the home page (site revamp, slice 1): 11 December 2026

- **What shipped:** PR #66 (branch `revamp/target`), on Meow's words of 10 Dec ("0a 1b 2a 3a 4a 5a 6a", the target accepted) and of 11 Dec after he tried it on his phones ("yep 7a 8a (however there's text underneath the "All work" button at bottom left corner, which is not readable) 9a"). `/` is the lobby: the headline "We build the systems. You make the calls.", three department rows (Business systems, Games, Websites and apps), three cards that stack (`#consulting`, `#games`, `#apps`; `/games` goes to `/#games`), a reel of eight projects then "All work", Monthly plans with the scope builder, the footer. Two phone fixes went in before the ship: nothing runs under "All work" in a short phone window (558a59a), and a card taller than the window sticks by its foot so "Enter the department" can be reached (648b59d). Landed as `50f88a5` (squash, `land.py`) and deployed to production as version `2b6d7a63-4254-4a6f-a1c7-d7497a2a1e11` (`ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`), after `gate.py run --full` on `50f88a5` and `deploy-ok` yes. Previous version `efd7422a-cfa3-4e14-b167-8c7fe00b56b9` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/` (97 of 97 after the deploy, with `NODE_OPTIONS="--no-network-family-autoselection --dns-result-order=ipv4first"` from this PC). By hand: `/` has the headline above and no `noindex`; `/games` answers 302 to `/#games`; `/contact` still shows "Send enquiry"; `/work` and `/in-action` answer 200.
- **Not verified:** the two phone fixes on a real phone. They were read on pictures (`slice1c-proof.jpg` and `slice1d-proof.jpg` in the studio's `output/showcase-2026-12/revamp/`), taken in headless Chrome at 360x560 to 430x932. Also not tried: Safari, Firefox, a screen reader, widths 701 to 999, a phone turned sideways, a phone with reduced motion. No person has looked at the live page since the deploy.
- **Open:** the planned rows for #66 in `docs/FEEDBACK.md` (the sticky header on inner pages; laptop heights of 640 to 700 px; the link check with reduced motion; the reel's frame rate).
- **Open:** two #67 rows in `docs/FEEDBACK.md` were to go with the lobby (a project's number differs between the home page and its case study; the home page's structured data follows the work page's order). Nobody checked them after the ship.
- **Open:** slices 2 to 4 of `docs/PLAN.md` (the three department pages, the reel on `/work`, the docs). The host figure Meow accepted on 11 Dec is placed next, on the test Worker first.
- **Decisions (mine):** the ship was held about an hour for the second phone fix, which Meow did not ask for: on most phones the cards' one link could not be reached. The two phone fixes had no second review (CSS, and a measure in `card-stack.tsx`; no structure change). Models: Opus 5.5 built slice 1 and its four fix passes and reviewed it once; Fable 5.2 briefed, read the pictures, landed and deployed.

---

## Five projects out of the work list, and a new order: 11 December 2026

- **What shipped:** PR #67 (branch `work/projects-trim`), on Meow's words of 10 Dec ("for projects, let's remove: dexpaid, loosecoins, replyguy, detourist, launchreceipt ... re arrange the projects: Beigman - Reai - Emberline - all of our games - Amoeba vpawhook tyche etc"). The five case studies are gone (entries, galleries, SEO entries, 16 pictures, sitemap). Their addresses go to `/work` with a 301. The work list runs Beigman Engineering, Reai, Emberline, the four games, Schlong, Amoeba, vPawHook, Tyche, Tender, then the other products as before, collaborations last: 26 case studies, down from 31. The work page has no separate games section any more and its first row is headed "Featured projects". Landed as `4bb261c` (squash, `land.py`) and deployed to production as version `efd7422a-cfa3-4e14-b167-8c7fe00b56b9` (`ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`), after `gate.py run --full` on `4bb261c` and `deploy-ok` yes. Previous version `23a2d5d1-c9c9-45b4-8d64-d05691b6cbad` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/` (44 of 44 after the deploy, with `NODE_OPTIONS="--no-network-family-autoselection --dns-result-order=ipv4first"` from this PC). By hand: `/work/dexpaid` answers 301 to `/work`; `/work` is headed "Featured projects" and names none of the five; `/contact` still shows "Send enquiry"; the sitemap has 37 addresses and none of the five.
- **Not verified:** no person has looked at the live work page or the home page after the change. The slash form of an old address (`/work/reply-guy/`) takes two hops, a 308 and then the 301; it ends on `/work`.
- **Open:** four planned rows in `docs/FEEDBACK.md` from the reviewer (the home page and the case studies number a project differently; the home page's structured data follows the work page's order; one stale README sentence; "Back to games" on a game's case study). The first two go when the lobby replaces the home page (the site revamp's slice 1, PR #66, in work).
- **Decisions (mine):** "remove" was read as gone from the site, not only from a list, with redirects so no link breaks. Schlong sits with the games; Tender leads the rest. The heading "Featured interfaces" became "Featured projects" because a game is now in that row. Models: Sonnet 5.5 built it; Opus 5.5 reviewed it once (nothing blocking); Fable 5.2 briefed, made the heading commit, landed and deployed.

---

## The showcase page `/in-action` is public and live: 10 December 2026

- **What shipped:** PR #61 (branch `showcase/in-action`), Meow's accept on 10 Dec ("0a ... take it live"): the live 3D page `/in-action`, twelve fields and their examples on made-up data, the playable demo, the field films and the film "One press" on the end card. It is indexable, in the sitemap, and linked as "In action" from the menu and the footer. The final review's fixes (9746b99 tests first, a8d6916, 7442e33): an error in a frame or in building a scene drops the stage to the still and frees its canvases; the still closes an open player, so nothing stays inert; the sound's early fetch stops when the switch goes off, and a failed fetch is tried again. Landed as `fec7166` (squash, `land.py`) and deployed to production as version `23a2d5d1-c9c9-45b4-8d64-d05691b6cbad` (`ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`), after `gate.py run --full` on `fec7166` and `deploy-ok` yes. Previous version `3487b415-dee6-41c8-9545-a7d6a5ad589a` (the rollback target).
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/` (43 of 43 after the deploy; with `NODE_OPTIONS="--no-network-family-autoselection --dns-result-order=ipv4first"` from this PC). By hand: `/in-action` 200 with no `noindex`, linked from the home page's menu, listed in `/sitemap.xml`; `/in-action/one-press.mp4` answers a byte range with 206; `/contact` still shows the enquiry form; `/workflow` is still `noindex`. The layout check: `SITE_TEST_URL=<a local build> node --test tests/in-action-layout.test.mjs`.
- **Not verified:** no real phone, Safari or Firefox has been tried (Fire on a real iPhone most of all, for the canvas memory). No person has watched the last changes at speed. The game frame by keyboard was tried in headless Chrome only.
- **Open:** the planned rows in `docs/FEEDBACK.md` from the final review (N6: the lab's run can fail to load with no word on the screen; N7: round 3's held press and the phone held sideways) and from the seat (the calculator's open on a slow phone still has frames of 69 to 83 ms; the other five scenes not checked for the first-frame redraw; on a phone the lab's east EXIT label sits on the wall's line; two layout check flakes, the Acoustic plan label and the report desk's hand-back note as a press lands, each passed on a re-run). The `/workflow` pages stay unlinked and noindex by Meow's pick; this page is the way in to them. The site revamp is a plan still to be written.
- **Decisions (mine):** review N3 (the game frame may hold the keyboard) is not real: Tab and Shift+Tab leave the frame within two presses on the game's first screen, after a move, after Escape and on its end card; the keyboard walk now checks it and nothing changed. A press on the sound switch itself no longer opens the sound (pressed to turn it off, it fetched the six files). A canvas drawn ahead is set to 0 x 0 when its texture moves to a new one. Models: Opus 5.5 built, gated, merged and deployed; no sub-agents.

---

## The last /workflow review rows are closed: 9 December 2026

- **What shipped:** PR #65 merged as `b810a0e` (squash, `land.py`) and deployed to production as version `3487b415-dee6-41c8-9545-a7d6a5ad589a` (`ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`), after `gate.py run --full` on `b810a0e` and `deploy-ok` yes. Previous version `7e8beab6-bdb8-40c0-91f2-2ffd8693967e` (the rollback target). `/workflow` now shows the office film's social picture; its card `sizes` match the layout and two columns start at 701 px; the smoke test fetches every card image size; new gate check "workflow film lengths" (`npm run test:workflow`) reads each mp4's length from its header against `seconds`. No words or page structure changed. Four #63 rows fixed in `docs/FEEDBACK.md`.
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/` (28 of 28 on the second run after the deploy, with `NODE_OPTIONS="--no-network-family-autoselection --dns-result-order=ipv4first"`; the first run failed at its first test, the sitemap crawl, and every later test that reads its pages fell with it; its error was not kept). Before the deploy the new `og:image` check failed against production and passed on a local `wrangler dev` of the branch. By hand: the six `/workflow` addresses 200; the home page and `/contact` have the same head tags and links as before; `/contact` still shows "Send enquiry".
- **Not verified:** which image size a real phone or laptop browser picks; a link preview of `/workflow` in a chat or email app; the 700 px layout in a browser (no picture taken).
- **Open:** the site's default social card alt still has an em dash (new planned row in `docs/FEEDBACK.md`, site-wide). Open, with the showcase seat: where the `/workflow` pages are linked from. They are live, noindex and linked from nowhere else. Meow, 9 Dec 2026: he plans to revamp the whole site to match the new interactive and showcase direction, so the link is decided in that revamp, not before.
- **Decisions (mine):** the length is read from the mp4's `mvhd` box in a gate-time unit test rather than with ffprobe, so the check runs anywhere node does (all five readings matched ffprobe). The list's preview picture is the first card's film (office), as the brief said. No reviewer read (no structure change). Models: Opus 5.5 built, gated, merged and deployed; no sub-agents.

---

## Three more workflow films are live, and /workflow lists five: 9 December 2026

- **What shipped:** PR #64 merged as `75dc002` (squash, `land.py`) and deployed to production as version `7e8beab6-bdb8-40c0-91f2-2ffd8693967e` (`ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`), after `gate.py run --full` on `75dc002` and `deploy-ok` yes. Previous version `a2bad869-d1be-4f42-bad1-b6058f52b8a3` (the rollback target). Films accepted by Meow on 9 Dec 2026 (bed B): https://cavies.studio/workflow/office (96.5 s, 10,215,384 bytes), /workflow/fire-services (182.8 s, 20,066,767 bytes), /workflow/access (179.6 s, 18,246,989 bytes). `/workflow` lists five cards: Office work, Fire engineering, Fire services, Architectural, Access. Every film page has an "All films" link back to `/workflow`; `/workflow/fire` and `/workflow/architectural` are otherwise the same as before. All noindex, out of the sitemap, linked from nowhere else. Five #63 review rows fixed in `docs/FEEDBACK.md`.
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/` (28 of 28 after the deploy, run with `NODE_OPTIONS="--no-network-family-autoselection --dns-result-order=ipv4first"`: this PC's connects to Cloudflare took about 3 s, and four plain runs each lost one test to a node connect timeout, a different test each time; a node probe lost 9 of 60 plain requests, the home page included). By hand: the six addresses 200; the three new films 200 `video/mp4`, 206 on a range, byte-identical to the masters; the home page and `/contact` the same text, links and head tags as before the deploy; `/contact` still shows "Send enquiry". Pictures: `output/showcase-2026-12/workflow-demo/page/workflow-list-{phone,laptop}.png`, `workflow-{office,access,fire-services}-phone.png`.
- **Not verified:** any film played to its end on production; playback on an iPhone or in Safari; a screen reader on the cards or the back link.
- **Open:** three #63 rows still planned in `docs/FEEDBACK.md` (card images not fetched by the smoke test, `/workflow` uses the default social card, `seconds` not checked against the file; card `sizes` breakpoints). The smoke test is flaky from this PC while its connects are slow (above); not changed.
- **Decisions (mine):** card lengths round down as the player shows them (1:36, 3:02, 2:59). The office page says "in the tools a business already uses"; the other two keep "a practice". The smoke test bans per-field words on each page (office: no trade words; access: no "complies", "passes", "acceptable"; fire services: no "enough", "correct", "sufficient"). No reviewer read (entries on the #63 shape plus one link, as the brief said). Models: Opus 5.5 built, gated, merged and deployed; no sub-agents.

---

## The architectural workflow film is live, and /workflow is the list: 9 December 2026

- **What shipped:** PR #63 merged as `a4fb623` (squash, `land.py`) and deployed to production as version `a2bad869-d1be-4f42-bad1-b6058f52b8a3` (`ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`), after `gate.py run --full` on `a4fb623` and `deploy-ok` yes. Previous version `8a40b2e8-1cca-44a3-935d-75ea0fd584c9` (the rollback target). The architectural film (round 2, bed B, accepted by Meow on 9 Dec 2026; 184.6 s, 21,321,505 bytes) plays at https://cavies.studio/workflow/architectural. `/workflow` is now the list: one card per film (poster, field, one line, length), canonical `/workflow`, no film. Both film pages come from `lib/workflow-demo.ts` through `app/workflow/[film]`: the next film is an entry there. All three addresses are noindex, out of the sitemap and linked from nowhere else.
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/` (25 of 25 after the deploy; the first run lost one test to a network timeout on this PC, the rerun passed). By hand: the three addresses 200; both films 200 `video/mp4` and 206 on a range; the architectural film byte-identical to the master; `/workflow/fire`, the home page and `/contact` the same as before the deploy on text, head tags and links; `/contact` still shows "Send enquiry". Pictures: `output/showcase-2026-12/workflow-demo/page/workflow-list-*.png` and `workflow-architectural-*.png`.
- **Not verified:** either film played to its end on production; playback on an iPhone or in Safari; a screen reader on the list cards.
- **Open:** eight non-blocking review rows in `docs/FEEDBACK.md` (smoke test reads a fixed film list, `/workflow` uses the default social card, the length's spoken form, and others). The film pages do not link back to `/workflow` (not asked for).
- **Decisions (mine):** the card length is the film's length rounded down, as the player shows it (2:50, 3:04). The list's social picture is the site default. The architectural page's lead opens with "A drawing comes in." as the film does. Models: Opus 5.5 built, merged and deployed; one `reviewer` read (Opus 5.5), nothing blocking.

---

## Showcase page `/in-action`: the pattern scene accepted by Meow, not merged: 9 December 2026

- **What shipped:** nothing is merged or in production. On the branch `showcase/in-action` (draft PR #61, commits 5fa96b0 to 9c9f2fa) there is a new page at `/in-action`: a full-screen stage drawn live with three.js, an opening card, one scene ("A marked-up drawing becomes a report", the Emberline pilot's own steps on made-up data, with a 43 s recording of the real pilot loaded only when asked) and an end card linking to `/contact`. It is noindex, out of the sitemap and linked from nowhere. Meow accepted its look as the pattern for the page on 9 Dec: "yes, very impressive, let's go!". The earlier video page (draft PR #60, `/one-press`) was not accepted on 8 Dec and is closed.
- **How to verify:** `https://cavies-studio-test.dev-226.workers.dev/in-action` on the test Worker; `python ~/.cavies/gate.py run` on the branch (the smoke test walks the scene by keyboard in a headless browser); `studio/docs/in-action.md` says how a scene is put together.
- **Not verified:** a real phone or its graphics chip, Safari, Firefox, a screen reader. 60 frames a second was measured on a desktop graphics card with the CPU slowed. No agent has watched it at speed. The reviewer read the branch once at 14d536e (findings fixed in bcab652); it has not read the round 3 rewrite (7dc033d to 9c9f2fa), and must before any merge.
- **Open:** the other scenes, built on this pattern, and Meow's wish that the drawing scene show more fields than fire openings (his words are in `studio-os/growth/showcase/page/TARGET.md`). The page is merged only when Meow accepts the whole page. Rows in `docs/FEEDBACK.md`: tilt on an iPhone, the site's stale product links, the enquiry test's local ledger that returns 429 after many gate runs in one checkout.
- **On disk:** in the checkout `cavies-homepage-wt-film`: the workers' report `showcase/film/out/in-action-r2-report.md` (git-ignored), build output in `studio/.next` and `studio/out` (about 240 MB, reused by the next build). A dev server for that checkout runs on port 3217 (PID 25144, started by another session).
- **Models:** Opus 5.5 workers built every pass and did the review; Sonnet 5.5 workers made the recording and the survey of the work; Fable 5.2 (the showcase seat) briefed, judged the sheets and wrote this entry.

---

## The workflow demo film is live at /workflow/fire: 8 December 2026

- **What shipped:** PR #62 merged as `9b05f1a` (squash, `land.py`) and deployed to production as version `8a40b2e8-1cca-44a3-935d-75ea0fd584c9` (`ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`, the flags as in every earlier production deploy, so the direct form stays on), after `gate.py run --full` on `9b05f1a` and `deploy-ok` yes. Previous version `8245fb88-4245-46f4-a8f3-73eff53dbe02` (the rollback target). The final film (round 1, bed B, accepted by Meow on 8 Dec 2026, with the music credit on its end card; 170.8 s, 18,376,023 bytes) plays at https://cavies.studio/workflow/fire; `/workflow` shows the same page with its canonical set to `/workflow/fire`. Both are noindex, out of the sitemap and linked from nowhere. The words name no product, say once that this is a fire engineering job on sample data with made-up names and values, and credit the music (CC BY 4.0, linked) under the film. Film, poster and social picture are `public/showcase/workflow-demo-fire*`; the stand-in is gone.
- **How to verify:** `SITE_TEST_URL=https://cavies.studio npm run test:smoke` from `studio/` (24 of 24 passed after the deploy, three of them on the two addresses and the film files). By hand: both addresses 200; the film 200 `video/mp4`, byte-identical to the master; `Range: bytes=0-1023` 206; the home page's text and links the same as before the deploy, with no link to either address; `/contact` still shows the direct form. Pictures: `output/showcase-2026-12/workflow-demo/page/workflow-page-phone.png` and `-laptop.png`.
- **Not verified:** the film played to its end in a browser on production; playback on an iPhone or iPad; the music heard by a person after the credit was added (the sound is the same bed, rebuilt by the same script).
- **Open:** `/workflow` is meant to become the list of examples later (not built). Meow asked on 8 Dec for a version unrelated to fire engineering, or one per discipline: not started here.
- **Decisions (mine):** the AI line on the page reads "The model is your choice, or one you host." The film's line names Claude, GPT, Gemini and DeepSeek, and the brief said the page names no product. The film's file is `workflow-demo-fire.mp4` and its social picture `workflow-demo-fire-og.jpg`, both matched by the `/showcase/workflow-demo*` cache rule. Models: Opus 5.5 built, gated, merged and deployed; no sub-agents.

---

## "One press" clips, round 2: "The late night" and "The evening back", put to Meow: 8 December 2026

- **What shipped:** Meow accepted clip 2, "One button", as the pattern on 8 Dec ("accepted, pls og as per your recommendations."). `showcase/film/clips.py` now cuts all three clips, and every caption fades in over 0.45 s as the film's do (commits 3bbcec6, 636539d). Clip 1, "The late night": film frames 0 to 415, then 1650 to 1786; 553 frames, 18.43 s; -16.0 LUFS. Clip 3, "The evening back": film frames 1324 to 1786, the film's own ending; 463 frames, 15.43 s; -16.0 LUFS. Clip 2 built again with the fade only: on the 501 frames where no caption is fading, the largest pixel difference from round 1 is 0. Each clip is square 1080x1080 and upright 1080x1920. The files are in `output/showcase-2026-12/clips/` beside the workspace, named `-r2`, with `clips-r2-sheet.jpg`.
- **How to verify:** in `showcase/film`, the README's clips section has the commands as run; `python assemble.py --cut story --check` still reads 0 faults. Both need the renders in `out/`, which are git-ignored and only in the checkout `cavies-homepage-wt-film`.
- **Not verified:** no agent has watched a clip at speed or heard it. Nothing was played on a phone or in a feed app.
- **Open:** Meow's verdict on round 2. Told to him: in clip 1 the film's split frame is shown as the home, then the photo, each enlarged by 13% to fill the square (the seat's call; a square cannot hold both halves whole); at the end of clip 3's leaving shot the owner's back is cut by the left edge; clip 2 is 0.57 s over the target's 20 seconds; three things in the uprights sit under the feed apps' right-hand buttons. The page at `/one-press` is the next piece of work, on its own branch.
- **On disk:** nothing new is kept in `showcase/film/out/` but the workers' reports (`clips-r1-report.md`, `clips-r2-report.md`).
- **Models:** Opus 5.5 (one worker on meowttt7@, no sub-agents) built it. Fable 5.2 (the seat) briefed, read the sheet and 18 frames, and wrote this entry.

## Repository clean-up, row 39: the retired Vercel config removed: 8 December 2026

- **What shipped:** `studio/vercel.json` and `studio/.vercelignore` are removed (rule 2: they only served the retired Vercel project; every header and redirect in `vercel.json` is already in `public/_headers` and `public/_redirects`). The root `README.md` now names the Cloudflare Worker, not the Vercel project. The redirect Worker had nothing left (row 14 removed it on 7 December), and the branch `claude/cavies-xyz-redirect-back` is already in main, so it uses none of this. Tag `pre-cleanup-2026-12` (8f4ebdf) keeps both files. List, reference search and the three counts (356 to 354 files, 43,999,029 to 43,998,224 tracked bytes): `docs/cleanup-2026-12.md`. Nothing deployed: no removed file was served.
- **How to verify:** `git show pre-cleanup-2026-12:studio/vercel.json`; `python ~/.cavies/gate.py run` green on the branch; the counting command is in `docs/cleanup-2026-12.md`.
- **Not verified:** that the Vercel project is gone today (taken from the 15 November record, not asked of Vercel).
- **Open:** stale prose left on purpose: `studio/docs/cloudflare-workers.md` lines 55 and 93 (Vercel as a live fallback build) and `studio/docs/enquiry-delivery.md` (Vercel-era set-up). The comment in `studio/public/_headers` names the removed file; a served file, so not edited.
- **On disk:** the worktree `cavies-homepage-wt-cleanup` is removed after the landing.
- **Models:** Sonnet 5.5 (this thread) did the list, reference search and removal itself, no sub-agents: the list was two files.

## "One press" clips, round 1: clip 2, "One button", in square and upright, put to Meow: 8 December 2026

- **What shipped:** `showcase/film/clips.py` cuts a clip from the accepted film's finished frames without captions and lays the captions on again at phone size (commits 5b5e4b2 to 5bf07be). Round 1 is clip 2, "One button": film frames 690 to 1203, then 1684 to 1786; 617 frames, 20.57 s; square 1080x1080 and upright 1080x1920 (the square picture with the caption in a band above it); -16.1 LUFS, true peak -3.4 dBTP. `assemble.py` has one new option, `--sources`, off by default. The files are in `output/showcase-2026-12/clips/` beside the workspace: `one-button-square-r1.mp4`, `one-button-upright-r1.mp4`, `one-button-r1-sheet.jpg`. The target and the round log are in studio-os, `growth/showcase/clips/`.
- **How to verify:** in `showcase/film`, the README's section "Clips, round 1" has the commands as run; `python assemble.py --cut story --check` still reads 0 faults. Both need the renders in `out/`, which are git-ignored and only in the checkout `cavies-homepage-wt-film`.
- **Not verified:** no agent has watched a clip at speed or heard it. Nothing was played on a phone or in a feed app.
- **Open:** Meow's verdict on round 1. Known and told to him: the clip is 0.57 s over the target's 20 seconds; the two plain captions pop in where the film fades them (a one-line fix, held for the next pass); the square cuts the Check column in `list-sheet`; in the upright the orange helper's face at the end of `go` and the owner's right eye in the opening beat are under the feed apps' right-hand buttons. Clips 1 and 3 follow once the pattern is accepted.
- **On disk:** nothing new is kept in `showcase/film/out/` but the worker's report, `clips-r1-report.md`.
- **Models:** Opus 5.5 (two workers on meowttt7@, no sub-agents) built it. Fable 5.2 (the seat) briefed, read the sheets and wrote this entry.

## "One press": the film accepted; PR #53 leaves draft and lands: 8 December 2026

- **What shipped:** Meow accepted `one-press-story-fur-r8.mp4` on 8 Dec 2026 ("accepted."). On his word of the same day ("3. yes") PR #53 leaves draft and lands with this entry: the film's code in `showcase/film/`, its provenance rows and the film's handoff entries below. Nothing of the website changed. `main` was merged into the branch first. The only conflicts were this file and `docs/handoff/2026-11.md`: both sides are kept, main's three entries of 7 December stand below the film's of that day, and the entry of 17 November stays in the archive, where `handoff_rotate.py` had put it.
- **How to verify:** in `showcase/film`, `python assemble.py --cut story --check` reads 0 faults. It needs the renders in `out/`, which are git-ignored and only in the checkout `cavies-homepage-wt-film` on the studio PC.
- **Not verified:** no agent has watched the film at speed or heard it. The film's checks were not run again after the merge: `main` has no file under `showcase/`, so the merge changed none of the film's.
- **Open:** the clips and the page are the next goals (studio-os `growth/showcase/clips/TARGET.md` and `page/TARGET.md`, Meow's yes to both on 8 Dec). The clips are cut on the branch `showcase/clips`. The credit line for the music (Stylin' by JMHBM, CC BY 4.0) goes wherever the film or a clip is posted.
- **On disk** (`showcase/film/out/`, git-ignored, 23 GB): kept. The clips and the page are cut from it.
- **Models:** Fable 5.2 (the seat) merged `main` and wrote this entry. Opus 5.5 workers built the film.

## "One press": Meow's note on r6 (the rep's arm through the desk) and six more overlaps fixed as r7, two small faults of r7 as r8: 8 December 2026 (morning)

- **What shipped:** `one-press-story-fur-r8.mp4` (1,787 frames, 59.57 s, -16.0 LUFS, true peak -2.8 dBTP). r7 (f219af5 to 9f1e72c): in `handover` the case stands on the desk when the shot opens and the rep's paws rest at its sides (the rep cannot reach over the desk top from the desk's end); the helpers run apart in `go` and ginger stops short of the pile; the pair in `send-one` sit side by side; the enquiry goes round the draft sheet in `list-draft`; the owner stops short of the shut door and the chair stays off the wall in `done`; `done` is rendered without the fur's floor clamp, which cut the teal's underside flat. `check-pierce.mjs` counts furred pairs by the fur's reach and has a `REVIEWED` list in `src/pierce.js`. r8 (94fe287, b27644f): the pair in `send-one` 0.04 right, the caption 34.5 px clear of fur (was 23); the `wood` cue at 20.68 s is out of `sound.mjs`, since no case lands any more.
- **How to verify:** in `showcase/film`, `node check-pierce.mjs --cut story` ends `visible pairs left: 0 (reviewed and left: 36)` and `python assemble.py --cut story --check` reads 0 faults. Pictures: `one-press-story-fur-r7-fixes.jpg` and `one-press-story-fur-r8-fixes.jpg` in `output\showcase-2026-12\`.
- **Not verified:** no agent has watched the film at speed or heard it. The seat read the two fixes sheets and about 30 frames, 7 at full size, not the 36 reviewed pairs one by one. The join flags the owner in `done` (1377 to 1443) and the paw in `send-one` (1231 to 1305), as before.
- **Open:** Meow has not accepted a film; PR #53 stays a draft. Told to him and left: the rep no longer puts the case down (a step for the rep is his choice); the owner turns round in about 5 frames at the door; a small step by the teal's right foot in `done`; the sound's rise at 55 s; the figures on the invoice and the sheet.
- **On disk** (`showcase/film/out/`, git-ignored, 23 GB): `final-r8` 1.8 GB, `final-r7` 4.1 GB, `final-r6` 5.8 GB, `final-r5` 5.1 GB, `final-r4` (go, handover, night-desk, press-one), `final-story` (the eight shots the cut still reads). The disk line of the entry below is stale: on Meow's word of 8 Dec the seat deleted `final` (the old cut) and every superseded shot folder, about 12 GB.
- **Models:** Opus 5.5 (dev4) built r7 and r8, no sub-agents. Fable 5.2 (the seat) briefed and read the results.

## "One press": Meow's note on r5 (a paper through a box) fixed as r6, and a whole-film check for things through things: 8 December 2026

- **What shipped:** `one-press-story-fur-r6.mp4` (1,787 frames, 59.57 s, -16.0 LUFS, sound as r5). The leaning sheet now rests in front of the lower stacked box and touches nothing (15e3a0e). The three results cards in `done` no longer cross the screen's title (15e3a0e, `check-screen.mjs --title`). New check `check-pierce.mjs --cut story` (3a8d757) lists every pair of solid things passing through each other; its intended contacts are in `src/pierce.js`. Assembly reads `out/final-r6` (12db8b3). README section "Meow's note on r5" (91db7f6).
- **How to verify:** in `showcase/film`, `node check-pierce.mjs --cut story` (about 11 minutes; last line is the count of visible pairs) and `python assemble.py --cut story --check` (0 faults). The proof picture is `one-press-story-fur-r6-fixes.jpg` in `output\showcase-2026-12\`.
- **Not verified:** no agent has watched the film at speed or heard it. The check measures the bare browser bodies, not the fur. The seat read the fixes sheet, a crop at each of the 36 listed pairs and 16 whole frames, not every frame.
- **Open:** the check's last line reads 36 visible pairs, not 0 (list: `out/r6-render/pierce-list.txt`, git-ignored, and the README). The worker stopped at the list, as briefed for more than 8. The seat's read of them in the fur film: most do not show; these do: helper1's face in the paper pile in `go` (823 to 861), the enquiry card through the draft sheet in `list-draft` (868 to 870), the helpers through each other in `go` and `send-one`, the owner at the wall beside the door at the end of `done` (1440 to 1443). A pass r7 for these was started on 8 Dec.
- **Open:** the teal helper's hard lower edge at 1390 and 1430 is in the Blender fur layer itself; not fixed.
- **Open:** Meow has not accepted a film. PR #53 stays a draft until he does.
- **On disk** (`showcase/film/out/`, git-ignored): `final-r6` 5.8 GB (its kept layers are hard links to r5's and r4's), `final-r5` 5.1 GB, `final-r4` 4.1 GB, `final-story` 7.3 GB, `final` 3.6 GB, `story` 572 MB, two overlay caches 529 MB. Assembly reads from r4, r5, r6 and `final-story`.
- **Models:** Opus 5.5 (dev4) built all of it, no sub-agents. Fable 5.2 (the seat) briefed and read the result.

## "One press": Meow's two bugs on r4, fixed as r5 and put to him and his partner: 7 December 2026 (night)

- **What shipped:** `one-press-story-fur-r5.mp4` (1,787 frames, 59.57 s, -16.0 LUFS, true peak -2.8 dBTP) in
  `output\showcase-2026-12\`, with its sheet, 17 strips and a fixes sheet. Commits 69ea47d, 222a423, 51e073c,
  4dc55fa, 0fdcfa9 on `showcase/automation-film` (draft PR #53). Meow's words on r4 (7 Dec): "leg and body
  piercing into chair" and "the left cavy is now blocking the monitor, perhaps move him to the right of the
  purple cavy?". In r5 everyone sits on the cushion with both feet on it (split, dinner); the helpers stand
  teal, lilac, ginger, clear of the screen's title and rows in all 120 frames of `done`; the owner stays in
  view at the door to frame 1443; the grey grains in `handover` 604 to 665 are gone (a join from r4's kept
  layers, no render). Three shots rendered again (split, dinner, done); 14 reused from r4. Also:
  `render_shot.py` now runs Blender as a job of the queue ("cavies-film blender", 6 units) inside the GPU
  lock, so it is counted and runs below normal.
- **Open:** Meow has not accepted a film; PR #53 stays a draft and is not merged before he does. Faults
  left, told to him: the word "runs" on the screen is smudged about frames 1374 to 1382 (a results card
  leaving; in r4 too); the teal helper's lower edge is cut hard while it hops (seen at 1390 and 1430); the
  owner's face is half behind the teal's hop at 1390 and behind the lamp at 1417; the door does not open;
  the sound rises 3.8 LU from 55 s to 56 s; the invoice and spreadsheet show figures.
- **How to verify:** open the fixes sheet `one-press-story-fur-r5-fixes.jpg` (his three pictures beside the
  same crop in r5). In `showcase/film/`: `python assemble.py --cut story --check` reads 0 faults. The README
  section "Meow's two notes on r4 (7 Dec 2026)" has the 3D check's numbers and the commands as run.
- **Disk:** C: 433 GB free. Left in `showcase/film/out/` (22 GB, git-ignored): `final-r5` 5.1 GB with layers,
  `final-story` 7.3 GB, `final-r4` 4.1 GB (r5 reuses 14 of its shots), `final` 3.6 GB, `story` 491 MB,
  `story-overlay` 262 MB. Kept while the round is open. In the output folder r4's film is deleted and its
  sheet, strips and fixes sheet are in `old-rounds\`.
- **Models and what was not verified:** Opus 5.5 (dev4) built and rendered r5; Fable 5.2 (the seat) briefed
  it and read the fixes sheet, three strips and 15 frames at full size. No agent has watched the film at
  speed or heard it. The 3D chair check measures bare bodies, not fur. Split and dinner were read at every
  sixth frame by the worker. The look is Meow's to accept.

## "One press": Meow's eight notes on r3, made as r4 (59.57 s) and put to him and his partner: 7 December 2026

**What shipped**
- Nothing on the site. Meow answered on r3 on 7 Dec: "very good now, some faults need fixing before i show others for feedback", with eight notes (his words: studio-os `growth/showcase/TREATMENT-3.md`, "Pass 5"). The film with them in it: `Cavies Studio/output/showcase-2026-12/one-press-story-fur-r4.mp4` (17 shots, 104 beats, 1,787 frames, 59.57 s, sound at -16.0 LUFS, true peak -2.8 dBTP), its sheet `one-press-story-fur-r4-sheet.jpg`, a strip a shot in `story-fur-r4-shots/` and `one-press-story-fur-r4-fixes.jpg`. It is still row 7 of goal 7 in `ROUNDS.md`: fixes, not a story round.
- Two slices, one Opus 5.5 worker each (9ff71f2 to 14a060b, then 2fb0541 and a3b3708). Nine shots rendered again in fur. Nobody touches the table, the plates, the food or the pot; a full round moon with a whole glow; the desk's camera side is a plain panel with archive boxes, a bin and sticky notes, gone in `done`; the caption sits 34 and 35 px above the door in `handshake` and `handover`; the press paw rests on the cap; the helpers stand inside the desk's edges; the owner leaves behind the lamp; the cut is 104 beats (`all-night` 12 to 10, `night-desk` 8 to 7, `dinner` 7 to 6).

**Open**
- Meow's and his partner's verdict on r4, and his answers on the desk's props, the full moon and the length. PR #53 stays a draft until he accepts a film.
- Not met: the press paw's pad lying flat on the cap. One try failed (a forearm that steep crosses "New enquiry"), so the pad stands on its edge, facing the camera. It does not go into the button. A wrist needs the fur paw split from its forearm in Blender.
- Left as they are: `handover` 604 to 608, grey grains on the desk by the case (a helper's crest tips under the case; the layers are kept, so it is a join); the owner is gone from the door in `done`'s last frame, 1443, as in r3; the sound rises 3.8 LU from 55 s to 56 s; the screen in `done` still reads "Overnight runs".
- The fur layers are kept only for `handover`, `press-one` and `go`. A change of the desk's props in the other six shots is about 4 hours of Blender again.

**How to verify**
- `showcase/film/README.md`, "Meow's eight notes (7 Dec 2026)" and its slice 2 part: the commands as run, the loudness table. `python assemble.py --cut story --check` reports 0 faults.

**Disk**
- Removed by the worker: `out/r4-png`, its scratch worktrees and trial frames. Kept in `showcase/film/out/`, 16 GB: `final-story/` 7.3 GB, `final-r4/` 4.1 GB (2.5 GB of it the three shots' layers), `final/` 3.6 GB, `story/` 410 MB, `story-overlay/` 262 MB, `story-overlay-r3/` 267 MB, `r4-trial/` 15 MB, `r4-film.sh` and its logs. r3's film (39 MB) is deleted from the output folder; its sheet and strips are in `old-rounds/`. C: 860 GB free.

**Models and what was not verified**
- Fable 5.2 (the seat, handed from dev1 to dev4 at about 03:45) wrote the briefs and read the sheet, the fixes sheet, the `done` strip and 28 frames of the film, 10 of them at full size. Opus 5.5 built, rendered and assembled. No agent has watched the film at speed or heard it. The 3D clearances of notes 1 and 7 and the helpers' margins were read by eye on the full render, not measured again. Simulated: nothing. Real time: about 6 hours of Blender.

## Test purge, plan row 24: 7 December 2026

**What shipped** (branch `pipeline/site-test-purge`, tag `pre-purge-2026-12` on `a99dc3b`; pull request open, nothing deployed)
- Three cases deleted from `studio/tests/site-smoke.test.mjs` (62 lines), cases 109 before, 3 deleted, 106 after (`docs/purge-2026-12.md` has the count command and every case by name with its rule): `featured work follows the owner's order` (T0 rule 1), `support covers contact, saves...` (rule 1), `the retired magpie is on no page of the site` (rule 2). The plan said about 20; they are three cases holding about 25 pinned items. The other cases the plan may have counted mix pins with a structural check, or guard the crawl, the enquiry, a copy or disclosure rule or user data, so they stay; the pinned assertions inside them are listed in the purge document as a proposal.
- No `gate.toml` entry, script or doc served the three cases; no check was left without a test. The crawl file is not a gate check (it runs in `deploy:cf` and `ship:content`), so the gate's work per push is unchanged.

**Open**: the conductor may narrow the mixed cases (list in the purge document); not done here by rule ("when unsure, keep").

**How to verify**: the count command in `docs/purge-2026-12.md`; `python ~/.cavies/gate.py run` (passed on `deae775`: 7 ran, 0 same, 2 m 06 s). A push touching `studio/tests` runs all seven checks before and after, so the gate's work per push is unchanged.

**Not verified**: the 21 remaining crawl cases against a built Worker (only `node --check`); nothing deployed.

**Disk:** worktree `cavies-homepage-wt-purge` with its `node_modules` removed after the merge. Models: Sonnet 5.5 did the work and read the cases itself (three files of tests, no Haiku reader); the supervisor (Haiku 5.5) reads the pull request.

## The production deploy asks `deploy-ok`: 7 December 2026

**What shipped** (branch `pipeline/deploy-ok`, follow-up 10-17; the pull request is open, nothing deployed)
- `studio/scripts/deploy-cf.mjs production` now runs `python ~/.cavies/gate.py deploy-ok` as its first step, before the build and before any wrangler call (`studio/scripts/deploy-ok.mjs`, `requireGate`). It is asked in the script's own folder (so for the repository that holds the script, whatever folder node started in), with a 60-second timeout. Exit 0 is the only yes. A no, a gate that cannot start (no python, no gate.py), a crash, a signal and a timeout all stop the deploy with exit 1, the gate's own words and one line: make the gate green, do not call wrangler by hand.
- Paths that reach production: only `deploy-cf.mjs production` (`npm run deploy:cf:production`). `npm run deploy:cf` and `npm run ship:content` end in `deploy-cf.mjs test`, which deploys the test Worker `cavies-studio-test` (`wrangler.jsonc`, workers.dev, noindex) and is not gated. No other script, workflow or package script deploys; GitHub Actions is off, and a merge to main deploys nothing.
- Test: `tests/deploy-gate.test.mjs` (`npm run test:deploy-gate`, new gate check "deploy gate tests", the two scripts are `never_skip`). It runs the real script in a temp folder against a fake `gate.py` (found through HOME, as the real one is), a fake build and a fake wrangler that write a marker file. No gate: neither the build nor wrangler starts; yes: both do; a crashing or missing gate.py: refused; the test deploy never asks. The timeout cases use an injected spawn, so nothing waits on a clock. Before the change 3 of its 8 tests failed (the refusals); after, all 8 pass.
- Notes: one paragraph in `studio/docs/cloudflare-workers.md` ("Build and deploy") and one sentence in `CLAUDE.md` say what a no means: make the gate green, never call wrangler by hand.
- No money or sign-in code here, so nothing is marked `protected`; no check changed tier; no DNS, Cloudflare setting or content touched.

**Open**: none. The two nearest-to-sensitive checks (enquiry and scope tests, workerd test) stay unmarked, as in the 7 December gate entry.

**How to verify**: `python ~/.cavies/gate.py run` (passed: 7 ran, 4 m 04 s); `npm run test:deploy-gate` from `studio/`. `python ~/.cavies/gate.py deploy-ok` by hand in this worktree, on the commit before the first full run, said NO: "no full pass on these exact files on this PC for: lint, types, build, ..." and printed `gate.py run --full`. That is the answer it should give a branch with no full pass.

**Not verified**: a real production deploy with the call in (none was made, by order); the 60-second figure itself (a real run of `askGate` with a 2-second timeout against a fake gate that hangs and leaves a child holding its output open refused at 2.0 s, so a hung gate does not hang the script); `deploy-ok` saying yes on a green commit (needs `gate.py run --full` on the merged commit).

**Disk:** worktree `cavies-homepage-wt-deployok`, `node_modules` and build output removed after the merge; log files in the project root removed. Models: Sonnet 5.5 did the work; the supervisor (Haiku 5.5) reads the pull request.

## Site gate tiers, the content path, the redirect Worker's files removed: 7 December 2026

**What shipped** (branch `pipeline/site-gate-tiers`; plan rows G9 and X2, brief 14; the pull request is open, nothing deployed)
- G9, `gate.toml`: `showcase/**` (the unmerged film branch) is a skip path of every check. The case studies' three plain-data files and the pictures and trailer are `content`: a push of only those runs `types` and skips the rest. `gate.py plan`, before then after, for a pushed branch of one change (medians over 30 days, this repo: lint 50 s, types 13 s, build 1 m 50 s, enquiry and scope 2 s, workerd 9 s):
  - content (a data file and a picture): lint, types, build, enquiry and scope, workerd -> types only (13 s of 3 m 24 s).
  - film (`showcase/film/**`): all five -> none.
  - page (`studio/app/page.tsx`): all five -> the same five, plus a new `content path tests` check that skips itself.
- The sitemap crawl joins the test deploy: `npm run deploy:cf` waits for the test Worker to answer, then runs `tests/site-smoke.test.mjs` against it and fails the deploy when the crawl fails. The crawl asserted every page is indexable and the test Worker is a noindex build, so it could not have passed; `SITE_TEST_NOINDEX=1` (set by the deploy step) now makes it expect noindex. The 24 smoke tests passed against a local `wrangler dev` of a `SITE_NOINDEX=1` build.
- `npm run ship:content` (`studio/scripts/ship-content.mjs`, tests in `tests/ship-content.test.mjs`, a new gate check): one command that refuses anything but content, type-checks, builds and deploys the test Worker, crawls it, and stops before the push to main. It tells content from code and page structure by path (pictures and the trailer under `public/work`, `public/brand`, `public/games`, added or edited; the three data files; the handoff, provenance and portfolio-sources records) and, for a data file, by syntax: with every top-level value taken out the file must equal origin/main's, every value must be plain data, and each picture it names must exist. `--check` classifies only; on this branch it refuses, on a content-only branch it passes, with a function added to a data file it refuses. This change keeps its pull request; the rules rewrite (row 19) is what lets a content change skip it.
- X2: read only, with `cf`: no Worker `cavies-studio-redirect` exists in the account (`cf workers get`: error 10007), and `www.cavies.studio`, `cavies.xyz` and `www.cavies.xyz` answer 308 to `https://cavies.studio` with path and query kept, from Cloudflare (the Redirect Rules). Deleted: the `deploy:cf:redirect` script, `studio/redirect/`, the smoke test that imported it, and its entries in `tsconfig.json`, `gate.toml` (`never_skip`) and the docs.

**Open, for the conductor**
- Waiting for the nightly tier: none (the plan's row has no nightly check here).
- Checks I would mark `protected = true`: none by the five categories (money, sign-in, account deletion, contracts, migrations). The nearest are `enquiry and scope tests` and `workerd test` (visitors' messages and the rate-limit ledger); left unmarked.
- Deploy path for `deploy-ok`: `npm run deploy:cf:production` (and the test deploy) run `node scripts/deploy-cf.mjs`, which calls wrangler inside; a guard that reads only the `package.json` script text probably does not see it (not verified). When the fix has landed: call `gate.py deploy-ok` at the top of `deploy-cf.mjs production`.
- Not done: no `protected`, no `deploy-ok` wiring, no `tier` change (the brief's two limits). Not added: `gate.toml` in each check's skip (`gate.py check` warns; not in the row).

**How to verify**: `python ~/.cavies/gate.py plan` on a branch that adds only `studio/public/work/x.webp` (types only) and one that adds only `showcase/film/x.js` (nothing). `gate.py run` passed all six checks on `09f776f` (3 m 24 s, build 3 m 02 s waiting for memory); the later commit changes the smoke test and the deploy script and was run again.

**Not verified**: a deploy to the real test Worker (nothing deployed here: the crawl is proved against a local noindex build, not against workers.dev); `ship:content` past `--check` (the type check and deploy steps were not run); `gate.py skips` for the new skip lists.

**Disk:** worktree `cavies-homepage-wt-gate` (build output and `node_modules` removed before the handoff; the worktree is swept later); scratch worktrees and branches removed. Models: Sonnet 5.5 did the work; the supervisor reads the pull request. One slip: a `taskkill /IM workerd.exe` of mine, run to clear my own stale dev server, could have stopped another thread's workerd run; I stopped my own servers by PID after that.

## "One press": Meow's four notes on the film in fur, made as r3 and put to him and his partner: 6 December 2026 (evening)

**What shipped**
- Nothing on the site. Meow and his partner watched r2 and sent four notes on 6 Dec (his words: studio-os `growth/showcase/TREATMENT-3.md`, "Pass 4"). The film with them in it: `Cavies Studio/output/showcase-2026-12/one-press-story-fur-r3.mp4` (17 shots, 1,856 frames, 61.87 s, 1920x1080, 30 fps, sound at -16.0 LUFS, true peak -2.6 dBTP), its sheet `one-press-story-fur-r3-sheet.jpg` and a strip a shot in `story-fur-r3-shots/`. It is row 7 of goal 7 in `ROUNDS.md` still: that row's film corrected, not a new round.
- The notes (2eb1937 to 50612e3, one Opus 5.5 worker): no corner clock in the story cut; the `overnight` shot is cut with its caption and cues, so `send-one` cuts to `done` (no Blender, the frames are read at their stored numbers); the photo's line is "No more missed moments." (Meow agreed to the seat's pick), whole from frame 1660, 0.83 s before the end card; the sound's jump at 15 to 16 s is gone (the cause: the bed's night duck let go in one frame, under a single-pass loudnorm; now the bed's gain rides in straight lines and loudnorm runs in two passes, linear).
- Faults fixed: `press-one`, no toe seams on the press paw (the shot rendered again); `done` 1581, the turned-away face hides its parts from 45 degrees. New tools in `showcase/film/`: `sheet.py` (the sheet and strips), `loudness.py`, `sound.mjs --stem`.

**Open**
- Meow's and his partner's verdict on r3. He has not answered the seat's reading that the story stands with one scene cut. PR #53 stays a draft until he accepts a film.
- Loudness against the seat's own limits. Read at each whole second, every second passes (the loudest is 26 s, -13.6 LUFS momentary). Read as the highest value inside each second, 20, 21, 25, 26 and 34 s pass -13.0 by at most 0.5, and 16, 17 and 19 s pass -14.0 by at most 0.3. From 15 s to 16 s the rise is about 1 dB (r2: about 5). The seat let it stand; Meow's ear decides. One rise left to listen for: 55 to 56 s, the track's loud bars as the end card comes in.
- Left as they are: `handover` 656 to 660, small grey blobs on the desk by the case (cause not found at a first look); the lamp lights the owner's back hot orange while leaving; faint ghosts in shots joined before c0fd3ad.

**How to verify**
- `showcase/film/README.md`, "Meow's four notes (6 Dec 2026)": the commands as run and the loudness table. `python assemble.py --cut story --check` reports 0 faults.

**Disk**
- Removed: r2's film from the output folder (42 MB; its sheet and strips moved to `old-rounds/`), the r3 frame dumps in `out/` (about 410 MB), the two fixes' passes. Kept in `showcase/film/out/`, 12 GB: `final-story/` 7.3 GB, `final/` 3.6 GB, `story/` 329 MB (the r1 to r3 films), `story-overlay/` 267 MB, the `r3-*.sh` scripts and their logs. C: 840 GB free.

**Models and what was not verified**
- Fable 5.2 (the seat) diagnosed the sound, researched the line, wrote the brief, and checked the sheet, eight frames at half size and its own loudness table. Opus 5.5 built and rendered. No agent has watched the film at speed or heard it. Not every frame was looked at. The first assembly's overlay pass stalled in the browser and was cut at two hours; the second run drew only the missing frames.

## "One press": the whole story cut in fur with sound, put to Meow and his partner for one watch: 6 December 2026 (afternoon)

**What shipped**
- Nothing on the site. The film: `Cavies Studio/output/showcase-2026-12/one-press-story-fur-r2.mp4` (18 shots, 1,976 frames, 65.87 s, 1920x1080, 30 fps, sound at -15.7 LUFS), its sheet `one-press-story-fur-r2-sheet.jpg` and a strip a shot in `story-fur-r2-shots/`. Studio-os `growth/showcase/ROUNDS.md`, goal 7, row 7.
- Meow's picks of 6 Dec are in it: cap A (wine, the Cavies mark, no words); the press's magic larger and longer (sparkles, lime rim, ring); the end card's address is the lockup at the top, "cavies.studio", larger, with ".studio" in ink, and nothing stands under the lime "Get your time back now" (`?url=6`, the default; 85aa9ac, 94e7583 by the seat). His words: studio-os `growth/showcase/TREATMENT-3.md`.
- Three Opus 5.5 workers, one group each. A (e737bdc to 4fa9f47): the paw holds the phone in `call`, the owner faces the camera in `handshake`, the film tools take a free port each; `split`, `all-night`, `call`, `handshake`. B (no commits): the five list shots, `overnight`, `done`. C (c0fd3ad to 8dc616e): the end card, `handover`, `press-one`, `go`; the join hides fur behind a prop that stands clearly in front (the fibre on the phone); `faceAway` hides the owner's face parts once turned from the camera in `done`; the calculation sheet's results follow from its inputs; the sound has no tap for the address.
- 9139b8d moved the 14 November entry to `docs/handoff/2026-11.md` (the gate's three-week limit).

**Open**
- Meow's and his partner's verdict on the story. Goal 7's count is used up: if it is not accepted for its story, the work stops with the one message of the Art rounds rule. PR #53 stays a draft until he accepts a film.
- Small faults, told to Meow, to fix in one pass with his notes: `press-one` 785 to 809, three pink toe beads float just in front of the paw (needs Blender); `handover` 656 to 660, a row of small grey blobs on the desk by the case; `done` 1581, the glasses at the edge of the head for one frame; the lamp lights the owner's back hot orange while leaving. Shots joined before c0fd3ad keep faint ghosts of at most 8 levels.

**How to verify**
- `showcase/film/README.md`, "The story cut in fur, round 2" and "Group C and the film": the commands as run. `python assemble.py --cut story --check` reports 0 faults.

**Disk**
- The pipeline deleted each shot's passes as it joined (about 48 GB over the day). Kept in `showcase/film/out/`: `final-story/` 7.3 GB (with the button shots' Blender layers), `final/` 3.6 GB, `story/` 244 MB. Output folder: superseded renders deleted (`one-press-story-fur-r1.mp4`, the copy of `one-press-fur-r1.mp4`), closed rounds' sheets moved to `old-rounds/`. C: 866 GB free.

**Models and what was not verified**
- Fable 5.2 (the seat) made the end card, checked the sheet, the strips and the three fixes at full size. Opus 5.5 rendered and built. No agent has watched the film at speed or heard it. Not every frame was looked at.

## "One press": the animatic accepted as the plan; the button with the Cavies mark; the fur pipeline for the new cut and its trial frames: 6 December 2026

**What shipped**
- Nothing on the site. Meow, 5 Dec, on the animatic's pass 4: "I like it."; "I like the flow of it a lot more now"; "Let's try and see how it goes". Two notes: no words on the button, the Cavies mark on it ("almost like a magic button"); no button in the shots where the helpers work. His words and the seat's answers: studio-os `growth/showcase/TREATMENT-3.md`, "Pass 3". The rep's look is taken as accepted to build on (no note on it; he was told this reading).
- Pass 5 of the animatic, one Opus 5.5 worker (8fc0557, 33e48be): the cap carries the mark and no words (`public/cavies-mark-hd.png`; caps `?cap=a|b|c`, wine, cream, lime); at the press the rim glows lime, a ring runs out, eight sparkles rise, the paw lifts; the button is on the desk only in `handover`, `press-one` and `go`. The cut is unchanged (18 shots, 1,976 frames, 65.87 s). The four kept plates are unchanged.
- The fur pipeline for the new cut, one Opus 5.5 worker (70b881c to 3ce87c9): the window light of `all-night` and a lime lamp for the press in the state's lamps; `render_shot.py --cut story --shot split` writes whole frames (`blender/split_join.py`); `--stage`, `--no-queue`, `--final-root`, `--frames a-b`, `--rejoin`; the three button shots keep their Blender layers; the home's steam no longer cuts holes in fur; `assemble.py` reads the kept shots at their old frame numbers.
- Output, in `Cavies Studio/output/showcase-2026-12/`: `one-press-story-animatic-r5.mp4`, `one-press-button-r1-sheet.jpg`, `-r5-changes.jpg`; `one-press-story-fur-r2-trial-1.jpg` and `-trial-2.jpg` (32 trial frames in fur, the animatic beside each).

**Open**
- Meow's pick of the cap (the seat recommends B, cream) and whether the press has enough magic. A change of cap after the fur costs a new plate and a join for 257 frames (`--rejoin`), no Blender.
- The fur render: 15 shots, 1,525 frames, about 8.5 hours of card time (extrapolated), the three button shots last; then `assemble.py --cut story`, the sound, the whole film to Meow. The end card of `photo-end` (1805 to 1975) needs rendering whole.
- Seat's fixes going in with the render: `call`, the paw should hold the phone and not rest by the red button; `handshake`, the owner's glasses stand off the face in profile. Left as it is: in `done` the owner is partly behind the helpers.
- PR #53 stays a draft. This branch was not pushed on 5 Dec, evening: the job queue had 20 or more jobs waiting and a push holds the checkout idle. Push when no worker is in the checkout.

**How to verify**
- `showcase/film/README.md`, "The story cut pass 5" and "The story cut in fur, pass 5's trial": the commands as run.

**Disk**
- Both workers removed their scratch (about 306 MB the second time). Kept: `out/final-story/` 2.5 GB, `out/final/` and the rest 3.8 GB. The pass 4 film was deleted from the output folder (it renders again from 77554cd). C: 837 GB free.

**Models and what was not verified**
- Fable 5.2 (the seat) answered the notes and checked the sheets. Opus 5.5 built both slices. No agent has watched the film at speed or heard it. The trial is single frames, not moving shots.

## "One press": the animatic's pass 4 on Meow's notes, and the Cavies rep in fur as a still, put to Meow: 5 December 2026 (evening)

**What shipped**
- Nothing on the site. Meow and his partner watched the animatic of 5 Dec (`-r3`) and sent notes, 5 Dec: the dinner table and the photo as one split frame; the opening line must name the pain; "done for the day / home for dinner" must prove the benefit ("no more late nights", "no more skipped dinner"); the end card as "We build the systems. You make the calls.", then "Get your time back now" as a highlight, then cavies.studio; the rep as a big cavy in the mark's colours: "good". His words are in studio-os `growth/showcase/TREATMENT-3.md`, "Pass 2".
- The story cut is changed in place by one Opus 5.5 worker (55b346c to 77554cd): 18 shots, 115 beats, 1,976 frames, 65.87 s. New shot `split` (the home at night on the left half, the photo on the right) in place of `home-wait` and `photo`. Captions: `all-night` "Work piling up?" then "Life on hold?"; `call` "It starts with one call."; `done` "No more late nights."; `dinner` "No more skipped dinners."; the photo of `photo-end` "No more photos without you."; the end card as he asked. In `all-night` the clock steps (quarter hours in the first and last hour, hours between), the moon is larger and a patch of window light crosses the floor.
- The Cavies rep is in the Blender family (8ffdf3d, 1dada2b: role `rep`, the mark's coat, a handshake grip and a case grip). One still at the handshake framing.
- Output, in `Cavies Studio/output/showcase-2026-12/`: `one-press-story-animatic-r4.mp4` (137 cues or so, -15.7 LUFS), `-r4-sheet.jpg`, `-r4-changes.jpg`; `one-press-rep-fur-still-r1.jpg`, `-r1-sheet.jpg`. Put to Meow as row 5 of goal 7 (its third round) and row 1 of the rep's look.

**Open**
- Meow's verdict on the animatic and on the rep's still. No fur shot before his yes on both. PR #53 stays a draft.
- For the fur: each half of `split` renders alone with `--half left|right` and its state carries the crop and the place; the join for it is planned in the README and not built. The window light of `all-night` is not in the state's lamps yet, so a fur render would miss it. The plates of `night-desk`, `press-one`, `send-one`, `dinner` and the photo part of `photo-end` are identical to the last pass, so their frames in `out/final-story/` can be used again (the pass 4 frame numbers are 51 lower than pass 3's for the same pictures).
- Small faults left: in `done`, 1532 to 1609, the leaving owner passes partly behind the helpers; in the rep's still the far rim of the owner's glasses stands past the face at that angle; `press-one`, the paw rests on the label (kept for its fur).

**How to verify**
- `showcase/film/README.md`, the pass 4 section: the render, the checks, the halves of the split, the rep's still and the sound, as run.

**Disk**
- The worker removed its scratch and working folders (about 280 MB) and a compare worktree. Kept: `out/final-story/` 2.5 GB, `out/story/` 153 MB, `out/final/` and the rest 3.8 GB. The `-r3` film was deleted from the output folder and its sheets moved to `old-rounds/`. C: 847 GB free.

**Models and what was not verified**
- Fable 5.2 (the seat) wrote the captions and the plan and checked the sheet and the still. Opus 5.5 built both. No agent has watched the film at speed or heard it. The rep is one frame, not a moving shot. The split has not been joined in fur.

## "One press": the story cut in fur not accepted; the reworked cut as an animatic, put to Meow: 5 December 2026

**What shipped**
- Nothing on the site. Meow and his partner watched the story cut in fur. Not accepted, 5 Dec: "the storyline still needs more works or reworks". His nine notes, in his words, and the seat's new plan are in studio-os `growth/showcase/TREATMENT-3.md`.
- The story cut is changed in place to that plan, as an animatic with stand-ins, by one Opus 5.5 worker (9d6824a to 0d752b8): 19 shots, 116 beats, 1,993 frames, 66.43 s. New shots: `home-wait`, `all-night`, `call`, `handshake`, `handover`, `go`, `overnight`. Out: `one-more`, `morning-desk`, `pop-up`, `eat`, `night-desk-2`. The list shots are 4 beats each and the eating is inside them. The corner clock shows on shots 1 to 5 and 18 only. The end card has two lines. The old story cut is at 2b62868. The old 26-shot cut is still the default and its stills are identical.
- Output, in `Cavies Studio/output/showcase-2026-12/`: `one-press-story-animatic-r3.mp4` (with the sound, 137 cues, -15.7 LUFS), `-r3-sheet.jpg`, `-r3-pairs.jpg`, `-r3-new.jpg`. Put to Meow as row 4 of goal 7.

**Open**
- Meow's and his partner's watch of the animatic. No fur before his yes. PR #53 stays a draft.
- The seat's fault list for the next pass, held for his notes: `all-night`, a drawer handle reads as a dash after "work" in the caption, the clock is a blur in the small hours, and the moon and sun are small; `call`, the caption's end over the forearm; `go`, the ginger helper's face hidden; `done`, the small "Overnight runs" screen hidden; `press-one`, the paw rests on the label (kept so its fur can be used again).
- The Cavies rep is a clay stand-in. Its look in fur is new: Meow's yes on the look first, then a `Member` in `blender/family_lib.py`, then one still at the handshake framing.
- Fur after his yes: `home-wait`, `all-night`, `call`, `handshake`, `handover`, `go`, the five list shots, `overnight`, `done`. The worker measured the plates of `night-desk`, `photo`, `press-one`, `send-one`, `dinner` and the photo part of `photo-end` as unchanged (within 1 of 255), so their frames in `out/final-story/` can be used again. `photo` is one frame longer (frame 312 has no fur frame).

**How to verify**
- `showcase/film/README.md`, the story cut's sections: the render, the checks (`check-reach.mjs --cut story`, worst 1.345 against 1.35) and the sound as run.

**Disk**
- The worker removed its scratch (169 MB), a silent film, a duplicate and a wav (87 MB). Kept: `out/final-story/` 2.5 GB (the fur frames of the old story cut, for the kept shots), `out/story/` 153 MB, `out/final/` and the rest 3.8 GB (the old cut, for the clips). C: 878 GB free.

**Models and what was not verified**
- Fable 5.2 (the seat) wrote the plan and checked the three sheets. Opus 5.5 built the animatic. No agent has watched the film at speed or heard it. Motion between the sampled frames, the sound's sync and readability at half size are unchecked.

## "One press": the story cut whole in fur with the sound, put to Meow: 4 December 2026

**What shipped**
- Nothing on the site. The story cut is whole in fur: `Cavies Studio/output/showcase-2026-12/one-press-story-fur-r1.mp4` (17 shots, 1,633 frames, 54.43 s, 1920x1080, Stylin' from 9 s under the house effects, -16.4 LUFS), `-r1-sheet.jpg` (one frame a shot, 18 cells) and `-r1-pairs.jpg` (shots 1 and 16; 2 and 17; 3 and 4). Put to Meow as row 3 of goal 7. No verdict yet.
- Rendered in three groups by three Opus 5.5 workers, about 5 hours 50 minutes of card time: group 1 (shots 1, 2, 5, 7, 17; no code change), group 2 (the five list shots, 14, 15; 6a2cdb1, 09c3036), group 3 with the assembly and the sound (shots 3, 4, 6, 13, 16; 469b99e, 96a2a1d, b316b19).
- Staging changed on the way, the seat's calls: the list shots, each helper stands further back and faces the camera so its whole face is in frame, and the in-tray is off the desk in those five shots only; shot 13, two helpers whole at the right of the card, the paw from the left edge, the caption at the bottom left; shot 16, the three helpers side by side behind the in-tray, the lavender one asleep at the left, the result cards filed into the tray.

**Open**
- Meow's one watch of the film. Only he accepts it. PR #53 stays a draft until then.
- Small faults told to him, left as they are: shot 3 about 290 to 312, a thin gold line of the glasses' arm at the ear; shot 4 from 395, the owner's nose and mouth behind the laptop lid and the envelope across the right lens; shot 7 at 585, the envelope's words upside down as it is lifted; shot 12 about 934 to 943, the ginger helper hides the "Invoices" folder in its hop; shot 13, 947 to 958, the half-shut lid shows before the card arrives, and a lime sliver of the laptop's logo under the card at the press; shot 14 about 1098 to 1104, the owner's glasses over the lid as it closes; shot 16, the teal helper's hops cover the ginger one's ear.
- Each assembly logs one browser "404 Not Found" while the page loads; not traced, every frame is written.
- After the accept: the page and the clips (studio-os `growth/showcase/page/TARGET.md`, `clips/TARGET.md`), which use the old cut's shots in `out/final/`, and the credit line for Stylin' wherever the film is posted (`docs/PROVENANCE.md`).

**How to verify**
- In `showcase/film/`: `python assemble.py --cut story --check` (17 shots, 0 faults), `python assemble.py --check` (the old cut, 0 faults). `python assemble.py --cut story`, then the story sound command in the README, makes the film again from `out/final-story/` in minutes.

**Disk**: `showcase/film/out/final-story/` 2.5 GB (the 1,633 finished frames, no captions on them), `out/story/` 153 MB (the silent film, the film with sound, the mix), `out/final/` and the rest of `out/` 3.8 GB (the old cut, kept for the clips). The workers removed their scratch. In the output folder the animatic's pass 2 film was deleted (34 MB; cc91ab5 renders it again) and its sheets and the trial sheets moved to `old-rounds/`. C: has 915 GB free.

**Models and not verified**: Fable 5.2 (the seat: the film's sheet, the pairs, the fixes sheets, the strips of ten shots), Opus 5.5 (three workers, all of the build and the renders). The workers compared each frame with the one before it and stepped through all 34 cut frames. Nothing was simulated; the renders ran in real time on the card. No agent has watched the film at speed or heard it.

---

## "One press": the fur pipeline for the story cut, and a trial sheet: 4 December 2026

**What shipped**
- Nothing on the site. The fur pipeline takes the story cut (6674e9c to 40ae212): `render_shot.py --cut story` writes finished frames with no captions and no clock to `out/final-story/<shot>/` (scratch in `out/story-work/`); `assemble.py --cut story` checks frames 0 to 1632, has the browser draw the overlay again and lays it on, so a change of wording costs an assembly and no Blender. The old cut is the default of every tool and `out/final/` was not touched.
- Blender side: each helper has a standing height in the state (`ground`, 2.6 on the office desk), used by the contact catcher and the join; `family_film.py` reads the owner's `ears`; `join.py --matte-fill` (story cut only) takes a faint dark fur line off props below the sharp band; the bounce lamp of shot 16 moved past the desk's front edge.
- Staging: shot 13, the ginger helper wholly in frame; shot 6, all three faces clear at the end; shot 7, the teal helper eats the envelope in view.
- The trial: 19 frames in fur at final quality, one or two a shot, in `Cavies Studio/output/showcase-2026-12/one-press-story-fur-trial.jpg` and `-trial-crops.jpg`. Shown to Meow.

**Open**
- The shots in three groups, about 6.5 hours of card time (extrapolated from single frames): group 1, shots 1, 2, 5, 7 and 17; group 2, the five list shots, 14 and 15; group 3, shots 3, 4, 6, 13 and 16. Then `assemble.py --cut story` (its mp4 encode has not run yet) and the sound.
- The seat's fixes from the trial, to go in before their shots render: shot 13, the pressing paw crosses two helpers and the ginger one sits under the card; shot 16, the ginger helper is hidden behind the teal one and the lavender one reads dark violet; the list shots, a helper's face cut at the eye by the left edge.
- Small faults left: shot 3 at 300, a thin gold line of the glasses' arm at the ear; shot 7 at 585, the envelope's words upside down as it is lifted; the paw check flags shots 5 and 13 against the stand-in's mask (nothing shows).
- PR #53 stays a draft until Meow accepts a film.

**How to verify**
- In `showcase/film/`: `python assemble.py --cut story --check` (the frames there so far), `python assemble.py --check` (the old cut: 0 faults), `node check-reach.mjs --cut story` (worst reach 1.345 of 1.35).

**Disk**: `out/final-story/` holds 30 MB (19 frames); it will reach about 3.6 GB. `out/final/` and `out/story/` kept. The worker removed 337 MB of scratch. C: has 917 GB free.

**Models and not verified**: Fable 5.2 (the seat: both trial sheets), Opus 5.5 (one worker, all of the build). Proofs by the worker: the overlay laid at assembly differs from the old path by at most 1 of 255; two old-cut frames rendered again are within 6 of 255 of `out/final/`. Not verified: whole-shot runs and the story cut's encode. Nothing was simulated. No agent has watched the film at speed or heard it.

---

## "One press": the story accepted as the plan; the animatic's pass 2: 4 December 2026

**What shipped**
- Nothing on the site. Meow, 4 Dec, on the story cut's animatic (the entry below): "the story is good now, and the joins are also better, ending line is also good, please proceed with your recommendations and updates, thanks!" The cut, the captions, the clock and the third end line ("Get your evenings back.") are settled.
- Pass 2 of the animatic, the seat's seven staging fixes (8bb66ea to cc91ab5): shot 16, the chair stands empty where the owner sat, the phone and the pile are gone, a small "Overnight runs" screen at the front left, the helpers lit by a warm bounce of the lamp (in the state as the lamp `office desk lamp bounce`), the sleeper's z's over its own head; shot 3, the new enquiry is a teal envelope marked "New enquiry", the same item on top of the pile in shots 4 to 6 and the first thing eaten in shot 7, and the owner slumps further with drooping ears (`ears` in the state); shot 13, no "New proposal" button in frame, the caption at the bottom right; shot 6, each helper pops on its own arc to its own spot; shot 12, the invoice's heading whole; shot 4, the owner's look in the state (`look.at`), the stand-in's eyes follow; shot 2, no pile at the left edge. Same cut: 17 shots, 54.43 s, 1,633 frames.
- Files: `Cavies Studio/output/showcase-2026-12/one-press-story-animatic-r2.mp4`, `-r2-fixes.jpg` (pass 1 beside pass 2), `-r2-sheet.jpg`, `-r2-pairs.jpg`. Shown to Meow.

**Open**
- The fur for the story cut, about 1,650 frames and about six hours of card time (extrapolated from 3 Dec). First the pipeline: joined frames kept without captions and the captions and clock laid on at assembly; the helpers on the office desk (their contact shadows on the desk top, the office light, the bounce lamp); `family_film.py` does not read the owner's `ears` yet. A trial sheet of a few frames before the groups.
- Small faults left in the animatic: shot 13, the ginger helper cut by the left edge; shot 6, the lavender helper's face partly behind the ginger one at the end; shot 16, a warm spot on the desk under the screen, and the screen's stem near the caption at the close end.
- PR #53 stays a draft until Meow accepts a film.

**How to verify**
- In `showcase/film/`: `pnpm dev`, then `http://localhost:5199/?cut=story&t=45`. `node check-reach.mjs --cut story` (777 frames, worst reach 1.328 of 1.35). `python assemble.py --check` (the old cut: 0 faults).

**Disk**: `showcase/film/out/story/` holds 76 MB (pass 2 silent and with sound, the mix, the cues). `out/final/` and the rest of `out/` (3.8 GB) kept for the clips. In the output folder the pass 1 film was deleted (35 MB; aee39b9 renders it again) and its two sheets moved to `old-rounds/`. The worker removed about 117 MB of scratch.

**Models and not verified**: Fable 5.2 (the seat: the fixes sheet, the sheet, the pairs), Opus 5.5 (one worker, all of the build). The old cut's four stills are the same to the pixel before and after. Nothing was simulated; the render took six minutes. Sound unchanged but three landing cues: -16.4 LUFS, measured. No agent has watched the film at speed or heard it.

---

## "One press": the fur film not accepted; a new story cut as an animatic, put to Meow: 4 December 2026

**What shipped**
- Nothing on the site. Verdict on the whole film in fur (the entry below), Meow, 4 Dec, his partner's notes: "it's not coherent"; the joins between the owner's day and the helpers' work are sudden; "clients don't really care about the 'how it works' stuffs"; the lunch break and the breakfast are out of place; "the pictures frames are good though". Meow: "pls think hard about the plot as the director, and replan it and rebuild it". Goal 6 closed; goal 7 is the film as one story (studio-os `growth/showcase/TREATMENT-2.md`, `TARGET.md`, `ROUNDS.md`).
- The story cut as an animatic with the stand-ins and the sound (1ba20c6, aee39b9): 17 shots, 95 beats of Stylin', 54.43 s, 1,633 frames. One evening, lost and given back; one clock in the corner of every shot; the helpers on the owner's own desk in the office set; the work said once as a list of five words; 9:47 PM twice. Chosen by a flag: `?cut=story` on the page, `--cut story` on `render.mjs`, `passes.mjs`, `sound.mjs` and `check-reach.mjs`. Files: `Cavies Studio/output/showcase-2026-12/one-press-story-animatic-r1.mp4`, `-sheet.jpg`, `-pairs.jpg`. Put to Meow as round 1 of goal 7. No verdict yet.
- The old 26-shot cut is the default and unchanged: six stills the same before and after (one differs by one level in 61 pixels in two of three renders of the same code), the old mix bit for bit the same, `python assemble.py --check` 0 faults.

**Open**
- Meow's watch of the animatic, and his word on the third end line ("Get your evenings back." in place of "Get your day back."). No fur is rendered before his yes. PR #53 stays a draft.
- The seat's fault list for the next pass, by how much each hurts the story: shot 16 (the mirror), the "Overnight runs" screen covers the empty chair and the photo, the helpers are dark and the phone is a black slab; shot 3, the new enquiry is a white card on a white pile; shot 13, the "New proposal" button sits under the paw that presses Send; shot 6, the helpers pass through each other in flight; shot 12, a folder covers the invoice's heading; shot 4, the look is a head turn, the eyes do not move; shot 2, a sliver of the pile at the left edge that shot 17 does not have.
- After the accept of the story: the fur (about 1,650 frames, about six hours of card time, extrapolated from 3 Dec), with the captions laid on at assembly. Then the page and the clips, which use the old cut's shots.

**How to verify**
- In `showcase/film/`: `pnpm dev`, then `http://localhost:5199/?cut=story`. `node render.mjs --cut story --stills 2,9,45`. `node check-reach.mjs --cut story` (worst reach 1.328 of 1.35, shot 14).

**Disk**: `showcase/film/out/story/` holds 78 MB (the animatic silent and with sound, the mix, the cue list), kept until the verdict. `out/final/` and the rest of `out/` (3.8 GB, the old cut in fur) kept for the clips. The worker removed about 21 MB of scratch.

**Models and not verified**: Fable 5.2 (the seat: the plan, the sheet, the pairs, 18 frames at half size), Opus 5.5 (one worker, all of the build). Nothing was simulated; the render took about six minutes. Sound: -16.4 LUFS, cue times measured against frame times, the music fades over the last four beats. No agent has watched the film at speed or heard it.

---

## "One press": the whole film in fur with the sound, put to Meow: 3 December 2026

**What shipped**
- Nothing on the site. The film is whole in fur: `Cavies Studio/output/showcase-2026-12/one-press-fur-r1.mp4` (2,713 frames, 90.43 s, 1920x1080, Stylin' from 9 s under the house effects, -16.0 LUFS) and `one-press-fur-r1-sheet.jpg` (one frame a shot, 28 cells). Put to Meow as the round of goal 6 (studio-os `growth/showcase/ROUNDS.md`, row 4). No verdict yet.
- Group C rendered `money`, `wide`, `night` and `end` (550 frames, 7.5 to 10.8 s a frame). `assemble.py` checks that frames 0 to 2712 are each there once in the right shot folder and encodes the silent film (2d449ef); `sound.mjs --launch --bedfile` lays the sound, unchanged.
- Two staging fixes, the seat's calls, told to Meow: the paper plane in `yes` takes off above the fur heads (0314060; frames 1038 to 1047 rendered again); a filed card comes up from behind the helper's head (342676c; `enquiry` 742 to 754 and `inbox` 1470 to 1475, 1505 to 1510 rendered again). Four plain stills in other shots are identical before and after.

**Open**
- Meow's one watch of the film. Only he accepts it. PR #53 stays a draft until then.
- Small faults told to him, left as they are: after each press the paw rests over a word of the next card's small line (`send` 988 to 1010, `won` 1164 to 1184, `report` 1638 to 1653); `everyday`, the caption crosses the ginger helper's feet and the fur trails the room's light by about eight frames; `money` about 1860, a tuft over "INV-0231" at the top of a hop; `end` 2683 to 2688, the ginger helper's tuft under the cavies.studio pill; `yes` 1038, the plane appears at full size; `wide`, the helpers small and close together; `won`, a very faint outline of the helper behind the card; the family faults of group 3's entry.
- After the accept: the page and the clips (studio-os `growth/showcase/page/TARGET.md`, `clips/TARGET.md`), and the credit line for Stylin' wherever the film is posted (`docs/PROVENANCE.md`).

**How to verify**
- In `showcase/film/`: `python assemble.py --help`, then the two sound commands in the README. `python render_shot.py --shot <name> --mp4 x.mp4` remakes a shot's clip from its finished frames.

**Disk**: `showcase/film/out/` holds 3.8 GB, kept until Meow's verdict: `final/` (2,713 PNGs, 3.6 GB; about seven hours of card time to make again), the silent film, the mix and `stylin-from-9s.wav`. The worker removed 247 MB of scratch. In the output folder the 26 per-shot clips, their strips and four fix sheets moved to `fur-shots/`; `one-press-sets-r3.mp4` (47 MB, superseded) deleted.

**Models and not verified**: Fable 5.2 (the seat: the film's sheet, the fixes sheet, three frames at full size, ffprobe and loudness), Opus 5.5 (three workers, groups A to C). Most frames were seen only in strips. Nothing was simulated; the renders took about seven hours of real card time. No agent has watched the film at speed or heard it.

---

