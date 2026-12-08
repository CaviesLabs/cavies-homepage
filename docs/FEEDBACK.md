# cavies.studio site: feedback log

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
| The showcase seat | 2026-12-08 | The Worker enquiry test's local ledger keeps its state between runs, so it answers 429 once a checkout has run the gate enough times in a day. | bug | planned: the test should start from an empty ledger each run; not fixed in pass c of #61. | #61 |
| The showcase seat | 2026-12-08 | The public site still links amoeba.family and vpawhook.com (`studio/lib/additional-projects.ts` 105 and 157), which the studio's portfolio says were shut off on 6 and 8 Dec 2026. Its Emberline card says three calculators, where the product now has four and a Model lab. | copy | planned: a content change of its own; not fixed in pass c of #61. | #61 |
| Review of #61 (N4) | 2026-12-08 | "On an iPhone the camera never answers the visitor": touch moves are ignored and tilt is never asked where iOS Safari needs permission, so there is only the slow drift. | design | planned: ask for tilt on the first Start press, or follow a touch drag; for Meow to pick with the page's verdict. Not built in pass c. | #61 |

## Patterns
<!-- Review monthly. List feedback that came up three or more times, and what we did about it. -->
