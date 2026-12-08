# cavies.studio: feedback log

Every piece of feedback goes here with its source and date, even if we decide to do nothing. The `/change` skill reads this file, classifies new rows and opens a change thread.

## How to add a row
<!-- Keep this note in the file. -->
- Add the row at the top of the table, newest first.
- Source is a person or channel (tester name, store review, email, comment). Do not paste private contact details.
- Quote the feedback in the person's own words, trimmed. Put your reading of it in Outcome.
- Classification is one of: bug, copy, design, feature.
- Outcome is one of: fixed, planned, declined, duplicate, needs info. Add one line of reason.
- Link is the PR, or the pending item in HANDOFF.md or PLAN.md.

## Log

| Source | Date | Text | Classification | Outcome | Link |
|---|---|---|---|---|---|
| Reviewer's read of #60, finding 9 | 2026-12-08 | "`/one-press/` answers 307, the site's pages answer 308." Add `/one-press/ /one-press 308` to `studio/public/_redirects`. | bug | planned: one line; not in the r1c pass, which fixed findings 1 to 3 only. | #60 |
| Reviewer's read of #60, finding 8 | 2026-12-08 | Small accessibility points in `studio/components/one-press-film.tsx`: `aria-label="Score"` on a plain `div` needs `role="group"`; the sound switch says its state twice (name it "Sound", keep "on"/"off" in an `aria-hidden` span); the phone's captions are not a live region. | bug | planned: the first two are small; the third is noted only. | #60 |
| Reviewer's read of #60, finding 7 | 2026-12-08 | "The poster is always the wide still, while a phone gets the square piece", and the square pieces have no captions, so a phone without JavaScript "sees the film with no words" (`studio/app/one-press/page.tsx`). | design | planned: give the noscript videos the wide pieces only, or leave it; Meow's pick. | #60 |
| Reviewer's read of #60, finding 6 | 2026-12-08 | "The page says noindex and also names itself canonical" (`studio/app/one-press/page.tsx` via `pageMetadata`). | bug | planned: harmless until the page is accepted; drop `alternates` until then, or leave it. | #60 |
| Reviewer's read of #60, finding 5 | 2026-12-08 | "The mp4 and webp files under `/one-press/` have no `X-Robots-Tag`", so image or video search could list them. Add `X-Robots-Tag: noindex` to the two `/one-press/*` blocks in `studio/public/_headers` until the accept. | bug | planned: low risk while nothing links the page. | #60 |
| Reviewer's read of #60, finding 4 | 2026-12-08 | "The smoke test's noindex check cannot fail where it runs, and its sitemap check is indirect" (`studio/tests/site-smoke.test.mjs`, the one-press test). Fetch `/sitemap.xml` there, assert `htmlByPath.size > 0`, and check the page's `metadata.robots` in a unit test. | bug | planned: the test still checks status, presses, link, credit, ranges and now the cache rule. | #60 |
