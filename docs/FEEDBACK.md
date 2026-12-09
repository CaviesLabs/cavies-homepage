# Cavies Studio website: feedback log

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
| Reviewer's read of #63 | 2026-12-09 | The site's default social card alt text has an em dash. | copy | planned: fix it in `lib/seo.ts` in a site-wide change; split from the `/workflow` row below on 9 Dec 2026. | #63 |
| Reviewer's read of #63 | 2026-12-09 | The smoke test's film list is fixed to fire and architectural; a third entry in `lib/workflow-demo.ts` gets no checks. | bug | fixed: the smoke test names all five films and fails if `/workflow` links to any film page it does not name. | #63, #64 |
| Reviewer's read of #63 | 2026-12-09 | Nothing tests that the architectural page never says fire or engineer, or that no product is named. | bug | fixed: each film page's text is checked for product names, em dashes and its field's banned words. | #63, #64 |
| Reviewer's read of #63 | 2026-12-09 | No test that an unknown `/workflow/<slug>` is a noindex 404. | bug | fixed: `/workflow/no-such-film` is checked beside the existing 404 test. | #63, #64 |
| Reviewer's read of #63 | 2026-12-09 | The list's card images (the `/_img/showcase/` variants) are never fetched by the smoke test. | bug | fixed: the `/workflow` test fetches each card's `src` and every `srcSet` size, and expects 200 and an image type. | #63, #65 |
| Reviewer's read of #63 | 2026-12-09 | `/workflow` uses the site's default social card, whose alt text has an em dash. | copy | fixed: `/workflow` shows the office film's picture and alt text, checked by the smoke test. The default card's alt is site-wide and stays for its own change (row above). | #63, #65 |
| Reviewer's read of #63 | 2026-12-09 | The hidden label reads "Length 2:50", which a screen reader may say as "two fifty". | design | fixed: the hidden label reads "Length 2 minutes 50 seconds"; the shown "2:50" is hidden from screen readers. | #63, #64 |
| Reviewer's read of #63 | 2026-12-09 | Film lengths are typed by hand and can drift on a recut; the comment's example says 2:51 for a 2:50 film. | bug | fixed: `npm run test:workflow` (gate check "workflow film lengths") reads each mp4's length from its header and fails if `seconds` is off by a second or more. The comment is fixed. | #63, #64, #65 |
| Reviewer's read of #63 | 2026-12-09 | The card image `sizes` is a little off on phones, and at exactly 700 px the grid shows two columns with phone padding. | design | fixed: `sizes` follows the real padding and columns, and two columns start at 701 px as in globals.css. | #63, #65 |
