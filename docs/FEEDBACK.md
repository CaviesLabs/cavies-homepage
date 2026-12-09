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
| The showcase seat | 2026-12-09 | Meow's first frame (his window, 1902 x 1425): the words and presses in one corner, the plan in the other, an empty middle. The plan should sit in the middle, large and lit, with one centred group under it and presses that look like presses. | design | fixed in 9d85514: the plan fills the middle at every size, the big line, the hint, the sample-data line and ten lime-rimmed presses (18 px, 54 px tall) sit centred under it on a dark fall-off, and a cycle lights each drawing field's markups in navbar order with its press. The layout check now covers the menu at 1920x1080 and 1902x1425 too. | #61 |
| The showcase seat | 2026-12-09 | The big line touches the subject (the invoice sheet, the record). | bug | fixed in 30ceade: the two shots moved; the layout check now fails when the big line meets the rim of any pane in focus (it failed on both, and passes). | #61 |
| The showcase seat | 2026-12-09 | Phone, Job set-up step 4: not all five folder tiles in view. | bug | fixed in 30ceade: the list of emails steps aside during step 4 on the phone, so the five tiles show. | #61 |
| The showcase seat | 2026-12-09 | Phone: the scene shows behind the tag and the menu row. | bug | fixed in 9d85514: the phone's top band is solid to 70 % of its height; at the menu the tag sits beside the mark. | #61 |
| The showcase seat | 2026-12-09 | A subject sits close under the chrome's words. | bug | fixed in 9d85514: subjects keep 22 px under the tag and the menu row; the layout check fails under 12 px (it failed on the phone's openings and Reai steps, and passes). | #61 |
| The showcase seat | 2026-12-09 | Dust motes drift in front of the pane in focus. | bug | fixed in 507d966: no mote is drawn in front of the focus while a field or an example is open. | #61 |
| The showcase seat | 2026-12-09 | A colour fringe on text that is in focus. | bug | fixed in 507d966: the lens fringe now grows only where the depth of field blurs the picture. | #61 |
| Meow | 2026-12-09 | "there are some obvious bugs here (text overlapping text), should review and fix them all. also careful because when it's too bright the text isn't legible/ readable" (two pictures: a "Due" pill on a year; threads of light across a reply and a listing's labels, and the reply washed out by its glow). | bug | planned: the next pass in the checkout reviews every scene and the menu with a check that fails first, then fixes each. | #61 |
| Meow | 2026-12-09 | "i think we shouldn't start the flow with the "openings" example though. it should show the navbar and let clients/visitors click what they want to see and the relevant examples inside that field" | design | built in 01818d1 to b28502f: the page opens on a menu of fields; for his accept. The seat's read found faults in it (the phone's row gives no sign that it scrolls; words over the plan and over the end card's scene). | #61 |
| The showcase seat | 2026-12-09 | After the scenes became modules, entering "Your step" on the laptop size has one long frame (67 to 83 ms; it was 50 ms before), so that step averages 58 frames a second, not 60. On the phone at Out the four corner buttons of the tabs and papers sit close, and a paper brought close has a blurred grey block behind it. | design | fixed in 0f0db4f, by the builder's word: no new pictures were taken. The menu pass still measures a frame of about 90 ms on "Next to Read". | #61 |
| Review of #61, round 3 (B1, B2) | 2026-12-09 | Blocking. "Scrolled to the text, the reviewer's name shows with no made-up line." "The home mark cannot be clicked or tapped on the opening card and the end card." | bug | fixed in 0f0db4f: each has a check in the smoke test that failed before and passes after. | #61 |
| Review of #61, round 3 (N1) | 2026-12-09 | "A held press can approve a pane later, when the visitor only brought it forward." Found by reading the code at 9c9f2fa. | bug | planned: clear the held press when another pane is pressed. Not fixed. | #61 |
| Review of #61, round 3 (N2) | 2026-12-09 | "By keyboard, the press is five Shift+Tabs behind Next." | design | fixed for the three new scenes (the smoke test checks it at Confirm, Send and Take the handover). The drawing scene's step has several presses and was not checked again. | #61 |
| Review of #61, round 3 (N3, N4) | 2026-12-09 | "Panes snap at Your step on a slow phone, and after any resize." "A phone turned during Out's flight sends the panes back to the old layout on Back." Both read from the code, not seen. | bug | planned: clear the queued moves and the kept poses only when the layout changes between tall and wide. Not fixed. | #61 |
| Review of #61, round 3 (N5) | 2026-12-09 | "A phone held sideways: the stage is taller than the screen" (540 px in a 390 px window). Not one of the target sizes. | design | planned: `min-height: min(540px, 100svh)`. Not fixed. | #61 |
| Review of #61, round 3 (N6) | 2026-12-09 | "On the phone at Out a paper's corner mark sits on Watch the real tool." | design | fixed in a1202d2: the register and the record are small tabs lower down, and the button hides while a paper is close. Seen in the sheet, not measured again. | #61 |
| Review of #61, round 3 (N7) | 2026-12-09 | "The home mark is 44 x 38", under the 44 px rule. | design | planned: padding on the mark. Not fixed. | #61 |
| Review of #61, round 3 (N8) | 2026-12-09 | "A press by touch never moves focus, also for a screen reader on a phone." Not tried on a phone. | bug | needs info: try VoiceOver on an iPhone; the fix offered is to move focus after every press, not only a keyboard one. | #61 |
| The showcase seat | 2026-12-08 | The Worker enquiry test's local ledger keeps its state between runs, so it answers 429 once a checkout has run the gate enough times in a day. | bug | planned: the test should start from an empty ledger each run; not fixed in pass c of #61. | #61 |
| The showcase seat | 2026-12-08 | The public site still links amoeba.family and vpawhook.com (`studio/lib/additional-projects.ts` 105 and 157), which the studio's portfolio says were shut off on 6 and 8 Dec 2026. Its Emberline card says three calculators, where the product now has four and a Model lab. | copy | planned: a content change of its own; not fixed in pass c of #61. | #61 |
| Review of #61 (N4) | 2026-12-08 | "On an iPhone the camera never answers the visitor": touch moves are ignored and tilt is never asked where iOS Safari needs permission, so there is only the slow drift. | design | planned: ask for tilt on the first Start press, or follow a touch drag; for Meow to pick with the page's verdict. Not built in pass c. | #61 |

## Patterns
<!-- Review monthly. List feedback that came up three or more times, and what we did about it. -->
