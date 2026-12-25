# Tools pages on cavies.studio: plan

**Plan of 25 Dec 2026.** Live: the tools at `tools.cavies.studio`. Built but not live (26 Dec 2026, pull request 101): slice 4, the hub and
the register page. Not built: the other three tool pages and the weekly reading. Written by Opus 5.6; the search check was read by Sonnet 5.6.
`docs/PLAN.md` is the site revamp's plan. This file is separate and changes nothing in it.

> **One line:** a tools page for practices on cavies.studio, with a page of its own for the four tools that searchers may
> be looking for. The working tools stay on a separate address.

## Your picks

1. **Call them tools, and move them to `tools.cavies.studio` now?** Recommended: yes. Nine of the ten are tools, and
   entries are tied to the address, so moving later would lose them.
2. **Four tool pages instead of ten?** Recommended: yes, for drawing register, drawing review comments, fee proposal and
   variations. The search check found no good opening for the other six. They are listed on the tools page with a link.
3. **Read the words once before they go live?** Recommended: yes, one sitting: the tools page, the first tool page, two
   changed lines on `/practices` and one new sentence on the privacy page. You approved the current `/practices` words.
4. **Ten minutes with the tools on your own phone, an iPhone if you can borrow one?** Recommended: yes, and the pages
   wait for it. No agent here can run Safari on a real iPhone.
5. **Ship Friday 8 January 2027, aim for 2 enquiries by 30 April, and stop if there are none?** Recommended: yes. It puts
   the pages up before the follow-up emails proposed for 11 January, which point to `/practices`.

The look of the tools is a separate yes, already on its way to you from another thread.

## 1. The search check

**How it was done.** 30 phrases, three for each tool, and a few rewordings, on 25 Dec 2026. The search tool is based in the US and is not Google
Australia. 20 pages were opened. "Hard" and "middling" are judgements from who appears, not measurements.

| Tool | What is on the first page | Free browser tool, no account | How hard | Page? |
|---|---|---|---|---|
| Drawing register and transmittal | "drawing register template excel": many free spreadsheets. "drawing register from file names": few results | Yes: Xenmark, for both | Hard on "template"; middling on "from file names" | **1st** |
| Drawing review comments | University forms, articles, one vendor of comment sheets (contrat.io) | Yes: Xenmark | Middling | **2nd** |
| Fee proposal | Weak for engineers: a proposal vendor, paid templates, unrelated firms. For architects: a NSW regulator's document and template shops | Partly: calculators, and a proposal maker for small architects (Zensets) | Middling | **3rd** |
| Variations | "variation register": construction templates, for builders. "fee variation letter": letters about raising prices, which is a different job | None seen | Hard on "register"; open on the letter | **4th** |
| Deliverables due | Large template sites (Smartsheet, ProjectManager) | None seen for this use | Middling, but no phrase clearly fits | Not now |
| Site inspection | Inspection app vendors, safety forms, house inspections | Yes: CircleInspect, Blink Brief | Hard | No |
| Hours to invoice | Time-tracking vendors and many free converters | Yes, many | Hard | No |
| RFI log | Construction vendors led by Procore. In Australia the phrase also means a buying request | Yes: Xenmark | Hard | No |
| Who is on what | General template sites. "who is working on what spreadsheet" finds help on who has a file open | Yes: a general planner | Hard | No |
| Job to paid | Paid practice software | None seen | Hard: a demo is not what they are looking for | No |

**What it means**
- Aim at the exact job, not at "template excel". The best three phrases are "drawing register from file names", "drawing
  review comments template" and "engineering fee proposal template Australia".
- **Xenmark is the rival to know.** Its register maker is free, needs no account and sends nothing away. It reads the PDFs
  themselves; ours reads names and dates only. Its own page says it cannot open an existing register. Ours can: it adds the
  next issue to the Excel register a practice already keeps. The page leads with that.
- Xenmark's comment tool can open an existing list, but it keeps nothing when the tab closes, and its page describes no
  carrying of open comments to the next revision. Ours does both. We never write "the only tool that".
- The variations tool already makes a notice to the client, to copy or print. Its page leads with the notice.
- People who type "template" want a file. So each page offers one real output file, made by the tool from sample data.

**What could not be measured.** How many people search for any of these: no page seen stated a number, so none is given.
Also the order on Google Australia, the ads and AI answers shown there, and how strong each rival site is. The tool misread
two phrases (it took "practice management" as medical). Four page opens failed. The rivals' tools were read about, not run.

**Where this argues against the direction.** You said yes to one page for each tool. The evidence supports four. Six more
would be thin pages, which `studio/docs/seo.md` tells us not to add. The other half of the direction holds: pages on the
main site, tools on their own address.

## 2. Names and addresses

### Your question: demos or tools?
You are right, and the name is wrong. **Nine are tools and one is a demo.**
- **Demo:** Job to paid. It runs on a made-up practice and keeps nothing when the page closes.
- **Tools:** the other nine. The register reads your own file names. The other eight take your own entries.

They were called demos because the first two were made to be shown in a talk, and the address was named for them. The eight
others came later the same day.

**The limits, honestly**
- Entries live in one browser on one device. There is no account, no sharing and no backup.
- Clearing the browser's data deletes them. Safari's published rule also deletes what a page stored after seven days of
  using Safari without touching that site. We have not tested this.
- The way to keep work is to save the file or print it. The register can open its own saved record again. Do not promise
  that for the others.
- They were built in one day. They have been tried in Chrome on a PC at phone and desktop widths. Nobody has opened one on
  a real phone or in Safari, and nobody from a practice has used one.
- So they suit one job or one afternoon. They are not a practice's main record, and the pages say so.

### What things are called

| Thing | Name | Address |
|---|---|---|
| The hub | "Free tools for practices" | `cavies.studio/practices/tools` |
| Register page | "Drawing register and transmittal" | `cavies.studio/practices/tools/drawing-register` |
| Comments page | "Drawing review comments" | `cavies.studio/practices/tools/drawing-review-comments` |
| Fee page | "Fee proposal builder" | `cavies.studio/practices/tools/fee-proposal` |
| Variations page | "Variation register and notice" | `cavies.studio/practices/tools/variations` |
| The working tools | the same names | `tools.cavies.studio/register/` and so on; folder names stay |

The pages sit under `/practices` because that says who they are for. Games and business websites are other departments.

### Moving the address
Move now. Browser storage is tied to the exact address. The risk today is small but not zero: `/practices` already links
the register, and it keeps a record of issues. The other tools with storage are not linked from the site.

1. Add a DNS record for `tools` and a route for it on the same Worker. A new hostname is an agent's step.
2. Check all ten pages at the new address.
3. Point the two links on `/practices` to the new address and check them live.
4. Remove the old address, with no redirect: its route on the Worker and its DNS record. Meow, 25 Dec 2026: "i haven't sent
   the link out to anyone anyway so just clean up the old demos link no need for redirect." This replaces the redirect rule
   this plan first proposed.

### Why the tools stay on their own address
A page's stored entries can be read by any script running on the same address. If an ad tag is ever added to cavies.studio,
it cannot read what is stored at `tools.cavies.studio`. The tools also send a rule to the browser that blocks every outside
script and connection. Keep that rule. Keep `no-transform` too: it stops Cloudflare adding its visit counter there.

## 3. What one tool page holds

| Part | Spec |
|---|---|
| Title and description | One of each per page, through `pageMetadata`. The title says the job in a searcher's words. Drafts are below |
| Opening | The name, one sentence on the job it does, and the button "Open the tool" |
| Picture | One real screen of the tool on sample data, whole and flat, with "Sample data" in the caption. Taken after the new look is in. No film at first |
| How it works | Three or four short steps in the words a practice uses |
| What you get | A picture of the output, and one file to download, made by the tool from sample data and marked as a sample |
| What it does not do | Two or three plain lines. For example: "It reads file names and dates. It does not open your drawings" |
| Your entries | "What you type stays in this browser, on this device. We cannot see it. There is no account and no backup, so save the file when you finish." |
| Enquiry | "Want this built around how your practice works?" and the button "Send us one job" |
| Links in | The hub, `/practices`, the sitemap, and one related tool page |
| Links out | The tool, the hub, `/practices` and `/contact` |
| Data for search engines | Breadcrumb and WebPage, as on `/practices`. No rating, no price, no FAQ markup |

**Draft titles**
- Hub: "Free tools for engineering and design practices"
- Register: "Drawing register from file names, free in your browser"
- Comments: "Drawing review comments, tracked to the next revision"
- Fee proposal: "Engineering fee proposal: hours by stage to a one-page letter"
- Variations: "Consultant variation notice and register"

**Rules for the words.** Short and honest. "Businesses" and "practices", with no size word. No invented numbers, prices,
logos, endorsements or claims. "Free" is true and may be said. You approved "such as Microsoft 365" for `/practices` only,
so these pages do not use that name. The register tool and Job to paid each use it in one line today. Both lines are in your
read.

**The hub** lists all ten in one plain list: a name, one line, and one link. Four lead to their page. Five open the tool.
Job to paid is last and is marked "Demo on sample data".

**The enquiry route.** Every button goes to `/contact` with the service already picked, plus one new part in the link that
names the tool. The form then starts with a line the visitor can see, change or delete: "I was looking at the drawing
register tool." No tracking and nothing hidden. The same link goes in the bar at the top of each tool. It is needed there
because the tools send no referrer, so today we cannot tell that someone came from one.

**Changes to pages that exist**
- `/practices`: "Two demos you can open and use. Both run on sample data." becomes a line that calls the register a tool.
  A link to the hub goes below it.
- `/privacy`: one sentence saying the tools keep entries in the visitor's browser and send none of them to us.

## 4. What is indexed

| Page | Indexed | In the sitemap |
|---|---|---|
| `/practices` | Yes, as today | Yes |
| `/practices/tools` and its four tool pages | Yes | Yes, each with its picture |
| Everything at `tools.cavies.studio` | No | No |
| `demos.cavies.studio` | Gone: removed with no redirect (Meow, 25 Dec 2026) | No |

The tools stay out of search because their pages have almost no words without JavaScript, and they would compete with our
own pages.

**One fault to fix first.** The tools send "noindex", but their `robots.txt` also tells crawlers to stay away. A crawler
that stays away never reads the "noindex", so the bare address can still be listed. Drop the `Disallow` and keep the
"noindex". This is already a row in this repository's `docs/FEEDBACK.md`.

## 5. The bar before any of this is public

1. **The look.** Your yes on the pictures from the `brand-look` branch, and that look live on all ten.
2. **Three open faults** in the tools' `docs/FEEDBACK.md`, each with a check that failed and now passes:
   - "1 date could not be read" shows while a date is still being typed;
   - "8 Marc 2027" is read as March;
   - the calendar beside a date box can keep its earlier day.
3. **Two more faults from the same file.** They can cost a stranger their work, which matters once the pages are public:
   - damaged or old entries leave a blank page;
   - the same tool open in two tabs, where the last to save overwrites the other (review comments already handles this).
4. **Devices.** Agents run all ten walks in Chrome, Firefox and WebKit through Playwright, and four tools in Chrome on the
   Android emulator. All are installed on this PC. WebKit on Windows is Safari's engine, not Safari.
5. **A person's phone.** Only this shows the real keyboard over a date box, picking files and photos, print and share,
   whether entries are there after closing the browser, and whether it feels right under a thumb.
6. **One review.** The `reviewer` (Opus 5.6) reads the pull request with the new page structure and the change to the
   enquiry form once, as the studio's rules require. A finding that blocks is fixed before the merge.

The other rows in that file stay follow-ups. They do not hold the ship.

**Your ten minutes, on the phone**
1. Open the register, choose a few of your own files, save the Excel file.
2. Open the fee proposal, clear the sample, type two stages and a date, then print or share the letter.
3. Close the browser, open the fee proposal again, and see if your entries are there.
4. Say what annoyed you.

## 6. Ads, later

**No tag is planned.** This is what would be ready on day one without one.
- **A place to land.** Each tool page is about one job, so an ad for that job has an honest page to open.
- **Clicks.** The ad platform reports its own clicks and cost.
- **Visits.** Cloudflare Web Analytics counts visits to each page and shows the site a visitor came from. It does not record
  the part of an address after a question mark, so the usual campaign labels are lost. Ads would need a landing address of
  their own, kept out of search. A visitor with a blocker, or in the EEA, UK or Switzerland, is not counted.
- **Enquiries.** The ad's landing page would put its own name in the enquiry link, as the tool pages do. That gives cost
  per enquiry by simple division, with no tag.
- **Not counted at all:** how many people press "Open the tool", or what they do inside it. We accept that.

**What a tag would need, all of it your decision**
- A change to the site's own rule: "No other analytics, tag or tracker is added".
- A new privacy page. Today it says we use no advertising or tracking pixels, and do not use your information for ads.
- A choice about consent, checked against the law at that time.
- The tag on cavies.studio only, never on the tools.

There is a middle way: keep the ad click's ID with the enquiry and upload it by hand. Google's help pages suggest this can
work without a tag, but do not say so outright. It would still change the privacy page. Ad spend itself is always yours.

## 7. Ship date, number and stop rule

| | |
|---|---|
| **Ship date** | Friday 8 January 2027: the hub and the register page, live. The other three pages by Friday 15 January. If your yes on the look comes after 4 January, both dates move by the same number of days |
| **The one number** | **Enquiries from practices that name a tool or came from a tools page. Target: 2 by 30 April 2027** |
| **Stop rule** | None by 30 April: no more tool pages and no more tool features. The pages stay up, since they cost nothing. If a tool loses someone's entries and it is not fixed within a day, its button comes down at once |

**How the number is read.** Every enquiry arrives by email in the studio mailbox. An agent reads it once a week, looks for
the line that names a tool, and adds one row to the weekly numbers in `studio-os/growth/metrics`. Our own tests and people
selling to us are not counted. It will miss someone who deletes the line or writes directly, so the first reply asks how
they found us.

**Two helper readings, never the goal.** Page visits, and Search Console impressions for the five pages. They tell "nobody
came" from "people came and did not write". On 28 February, check only that Google has indexed the five pages.

The target is a judgement. I found no past count of enquiries to base it on. The tools' own plan
has a different number, for tools shown in a talk (2 calls by 28 February 2027). It stays, and one enquiry is counted in
one place only.

## 8. Slices

Each lands by itself. Time boxes are for the agent doing it; at twice the box it stops and reports.

| # | Ships | Judge, and what they look at | Builder and why | Box | Meow's |
|---|---|---|---|---|---|
| 1 | **The address.** `tools.cavies.studio` live, `demos.` redirecting, `robots.txt` fixed, "demo" wording corrected in the tools, `/practices` links updated | The conductor: ten old links each land on the right new page | Sonnet 5.6: every step is listed here | 60 min | Pick 1 |
| 2 | **The five faults** of section 5 | The conductor: five checks that failed and now pass | Opus 5.6: shared date and storage code that has already needed several fix rounds | 90 min | None |
| 3 | **The device check** on the new look | The conductor: one table of tool by browser. Then Meow, on a phone | Sonnet 5.6: the walks exist; it runs them in more browsers | 60 min | Look approved first; pick 4 |
| 4 | **The hub and the register page**, the enquiry line, the sitemap, the `/practices` and `/privacy` words | Meow: the words and pictures, phone and desktop. The `reviewer`: the pull request | Opus 5.6: new page structure, and it touches the enquiry form | 2 h | Picks 2 and 3 |
| 5 | **Review comments and fee proposal pages** | The conductor: pictures at both widths, and the word rules | Sonnet 5.6: copies slice 4's pattern | 60 min | None if the pattern holds |
| 6 | **The variations page** | The conductor: the same | Sonnet 5.6: the same | 45 min | None |
| 7 | **The weekly reading**, as a scheduled task | The conductor: the first row is there and is right | Haiku 5.5: it reads and counts | 30 min | None |

**Order.** Slice 1 starts as soon as pick 1 is in, and does not wait for the look. Slice 2 can run beside it on its own
branch, and lands second. Slice 3 waits for the look to be live. Slice 4 can be built meanwhile, but goes live only after
slice 3 and your yes. Production deploys follow the site's rules: gate, deploy, smoke check, and roll back on a failure.

**Not in this plan:** new tools, new features, films, accounts, a server, an ad tag, ads, and pages for the other six.
Deliverables due is the first to look at again, if the four pages bring enquiries.

## Settled here, without asking
- The file name follows the brief. This repository names no convention for a second plan.
- The register counts as a tool, because it reads a visitor's own files.
- `/practices/tools`, not `/tools`: it says who the tools are for.
- The tools stay out of the site's menu, as `/practices` does.
- This plan answers the open line in the growth `PENDING.md` that asks "link" or "leave" for the ten tools: link, through
  the hub, after the bar in section 5.

## Sources
Read on 25 Dec 2026. Practice-demos: `CLAUDE.md`, `docs/PLAN.md`, `docs/HANDOFF.md`, `docs/FEEDBACK.md`, `docs/SHOW.md` and
the code for storage and headers. This repository: `CLAUDE.md`, `studio/README.md`, `studio/docs/seo.md`,
`studio/docs/enquiry-delivery.md`, `studio/lib/practices.ts`, `studio/lib/project-scope.ts`, `studio/lib/studio-privacy.ts`.
- Rivals: [Xenmark register](https://xenmark.app/tools/drawing-register-generator/),
  [Xenmark comments](https://xenmark.app/tools/drawing-comment-register-generator/),
  [Xenmark RFI log](https://xenmark.app/tools/rfi-log-generator/),
  [Zensets](https://zensets.com/calculators/project-proposal-creator),
  [contrat.io](https://contrat.io/blog/design-review-comment-tracker-template),
  [CircleInspect](https://circleinspect.com/t/checklists/building-defect-report),
  [Blink Brief](https://blink-brief.com/inspection-report)
- Search: [Google on noindex and robots.txt](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
- Visits: [Cloudflare Web Analytics FAQ](https://developers.cloudflare.com/web-analytics/faq/),
  [its dimensions](https://developers.cloudflare.com/web-analytics/data-metrics/dimensions/)
- Safari storage: [WebKit, Tracking Prevention](https://webkit.org/tracking-prevention/)
- Ad clicks: [Google Ads, offline conversions](https://support.google.com/google-ads/answer/7012522)
