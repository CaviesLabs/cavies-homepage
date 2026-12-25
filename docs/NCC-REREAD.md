# Reading the NCC 2025 sources again, and switching the page on

For the agent that does it, on or after **4 January 2027** (the code board's site was in maintenance until then). The page is `/practices/tools/ncc-2025-adoption-dates`, built and switched off. Every word on it comes from `studio/lib/ncc-dates.ts`; the checks are in `studio/lib/ncc-dates-check.ts`.

## Three rules that come first

- **Never open a copy of the National Construction Code or of any Australian Standard**, on any site, archive copies included. If a page turns out to show clauses, figures or tables of the code, close it, take nothing from it, and name it in the pull request. One such page is known: the Victorian Building Authority's "NCC 2025 amended variations". Do not open it.
- **Never disguise a request.** No browser-style User-Agent, no borrowed cookies, no proxy, no other way past a bot check.
- **An archive copy does not count as read.** Nor does a search result, a news story or a law firm's summary.

## The steps

1. Work on a new branch from `main`, in its own worktree. Leave the switch off until step 7.
2. Open each source below at its own address, with a plain request. If it answers with the page, read it.
3. If it refuses (403, 503, a "checking your browser" page), do not try again that way. Open it in the shared studio browser, under its own rules: `studio-os/ops/browser/README.md`, "The rule for agents" (one session at a time, your own tab, `end` it when you stop reading). If it shows a captcha there, stop on that source and tell Meow what the page asks.
4. Look for the sentence in the table. Read the whole page around it too: a transition rule is often a paragraph lower. Then record it (next section).
5. Look for the answers in "Still to find". Each one found can take a `gap` off the page.
6. From `studio/`, run `node --test tests/ncc-dates.test.mjs`. An expected answer in that file changes only when a source changed; say which in the pull request.
7. Set `nccDatesOn` to `true` in `studio/lib/held-pages.ts` and run `npm run build:cf`. It fails, and names the source, while any was last read before 4 January 2027, is still an archive copy or unread, or has a new date beside old words.
8. Run the smoke suite against that build (`studio/README.md`, "Validation"). Look at the page on a 1280 and a 390 screen. Save both pictures and a new words sheet in the studio's output folder.
9. Open the pull request with the switch on. It is reviewed once, against the pages themselves. **Then it waits for Meow's look: do not merge it before his yes.** Merging does not make it public; the release does (`CLAUDE.md`, "Deploys").

## How to record a reading

In `studio/lib/ncc-dates.ts`, for each source:

- `read`: the day you opened it. Each source has its own; never change one you did not open.
- `copy`: delete it once the page itself was read. Delete `updated` too, or set it to the date the page shows.
- `href` and `title`: correct them if the page has moved or been renamed.

In `studio/lib/ncc-dates-quotes.ts`, for the same source: `on` is that same day, and `words` is the sentence that carries the date or the rule, copied from the page that day even if it has not changed. This file is never on the page.

Then what rests on it, in the state's row:

- A page in `unread` that now opens moves to `sources` (with `read` in place of `tried`), gets its words, and its name moves from `unread: [...]` to `sources: [...]` in each row and answer.
- `status` becomes `confirmed` only when the page itself says it about NCC 2025. A general rule, or our reading of one, stays `not confirmed`, with what is missing in `gap`.
- The "we could not open" sentences are made from `read`, `copy` and `tried`. Never type one.
- Rules are in our own words and say no more than the source does. No verdict on a building, no price, no em-dash.

A source that still will not open in the studio browser keeps its `copy` or stays in `unread`, with the day you tried and, for a copy, the words read from it that day. To go public like that, its name and the reason go in `mayStayUnopened` in `studio/lib/held-pages.ts`, and the pull request says so in its first lines, because Meow decides it.

## The sources

"Live" means it opened with a plain request on 26 December 2026. "Copy" means only an archive copy was read. The words read that day are in `studio/lib/ncc-dates-quotes.ts`.

| Name | Address | Then | Find |
|---|---|---|---|
| `abcb` | https://ncc.abcb.gov.au/ncc-2025/ncc-2025-state-and-territory-adoption-information | Copy, 17 October 2026 | The table's date and transition period for each of the eight. This page only: the rest of that site is the code. |
| `nswPage` | https://www.nsw.gov.au/housing-and-construction/compliance-and-regulation/how-to-comply-national-construction-code | Live | "NSW will adopt NCC 2025 on"; the two "lodged on or after 29 July 2025" sentences; the 3 February 2023 rule for multi-storey buildings |
| `nswRelease` | https://www.nsw.gov.au/ministerial-releases/nsw-to-adopt-new-national-construction-code-may-2027 | Live | The date; the choice of waterproofing requirements for remedial work |
| `vicPage` | https://www.building.vic.gov.au/before-you-start-building/building-standards-in-victoria | Copy, 20 August 2026 | "projects that have not commenced design work"; projects already under way; lead-free plumbing products from 1 May 2026 |
| `qldPage` | https://www.business.qld.gov.au/industries/building-property-development/building-construction/laws-codes-standards/delayed-adoption-ncc | Live | "delayed the start of the NCC 2025 until"; anything on jobs under way |
| `qldAct` | https://www.legislation.qld.gov.au/view/whole/html/inforce/current/act-1975-011#sec.37 | Live | Section 37, all of it; whether a regulation has switched it off for NCC 2025 |
| `saPage` | https://plan.sa.gov.au/resources/building/building_code | Copy, 2 March 2026, older than the change | Both start dates (building, plumbing); a rule for jobs that run across them |
| `waAlert` | https://newsletters.lgirs.wa.gov.au/t/r-e-tuxilid-l-b/ | Live | "in effect 12 months before"; mandatory from 1 May 2027; schools until 30 April 2028 |
| `waPools` | https://www.wa.gov.au/system/files/2026-05/ib175_bca_2025_state_additions_and_variations_private_swimming_pools.pdf | Live | "becomes mandatory from 1 May 2026". The bulletin goes on to list changed pool requirements: read no further than the dates. |
| `waChanges` | https://www.wa.gov.au/system/files/2026-05/ib176_modifications_to_bca_2025_bar_no2_2026.pdf | Live | The end date of 30 April 2028 for schools and early childhood centres. As above, the dates only. |
| `tasAct` | https://www.legislation.tas.gov.au/view/whole/html/inforce/current/act-2016-025#GS11@EN | Live | Section 11(5) and (6): certificate issued, or substantial progress certified, before the state adopted it |
| `actPage` | https://www.planning.act.gov.au/planning-projects/building-regulatory-system/national-construction-code-ncc | Copy, 18 December 2026 | "will not be mandatory until"; approvals between the two dates; applications lodged before 1 November 2026 |
| `tasPage` (unread) | https://buildingstandards.tas.gov.au/topics/technical-regulation/building-standards/national-construction-code-ncc-2025/national-construction-code-ncc-2026 | Refused, no copy found | Which edition can be used from 5 June 2026 to 30 April 2027, and which adoption date counts |
| `ntPage` (unread) | https://nt.gov.au/property/building/code/national-construction-code | Refused, no copy found | Which edition is in use, and any plan for NCC 2025 |

## Still to find

1. NSW: which step fixes the edition around 1 May 2027, what happens to an application lodged before that day and undecided on it, and the rule for multi-storey buildings with several construction certificates.
2. Queensland: a statement on how section 37 applies to the move to NCC 2025.
3. South Australia: the rule for a job that runs across a start date.
4. Tasmania: what the transition period allows, and which of its two adoption dates counts under the Act.
5. The Northern Territory: the edition in use.
6. Victoria: how much design work counts as a start.
