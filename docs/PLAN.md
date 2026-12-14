# The site revamp: plan (second version, 10 Dec 2026)

Written by the showcase seat. Meow said yes to the first version on 10 Dec ("0a 1a 2a 3a 4a 5a 6a
but let's try to ship ASAP") and in the same message changed its shape: the site as departments,
a doubt about the live stage as the landing page, three references to study. His words are at the
end, in full. This version is revised to them. The first version is in git (c03fd8ed).

Facts: `Cavies Studio/output/showcase-2026-12/revamp/site-survey.md` (the site as it is),
`site-now.jpg` (its picture), `references.md` and `ref-huyml.jpg`, `ref-sites-1.jpg`,
`ref-sites-2.jpg`, `ref-lists.jpg` (his references, opened and captured).

## The goal, in his words

"i am planning to revamp our website entirely so that it matches the new "interactive" and
"showcase" direction" (9 Dec).

"our website should be revamped into almost like a company organization structure where it has
different departments ... in each department we will showcase our capabilities within each of
them" (10 Dec).

"a "studio" design must obviously be cool and out of this world" and, in the same message, the
worry that a live page as the landing page "might be a bit overwhelming for clients who are
unfamiliar with technology aka hard to navigate" (10 Dec).

## The shape: a lobby and three departments

| Department (his words) | What it shows | Its live centrepiece | Address (working) |
|---|---|---|---|
| Implementation consulting: work for outside clients | The twelve fields, the five films of a whole job, how a job runs | The stage that is live at `/in-action` | `/consulting`; `/in-action` stays |
| Games | The studio's four games, Oddly Orderly's pages, playable ads as this department's service | A game played on the page (the playable demos exist) | `/games` becomes a real page; `/playable-ads` stays |
| Front-end engineering and apps | Websites, product interfaces, the studio's own products | Real interfaces a visitor can press | `/apps`; `/services/business-websites` stays |

- **The home page is the lobby.** Its first screen asks one thing: which department. Under it, one
  large card for each department with a live window into its centrepiece, then the work reel,
  plans, and "Let's talk". Plain scrolling and ordinary links all the way down.
- **The stage is not the landing page.** It shows one department (ten of its twelve fields are
  work for outside clients), so as the front door it would bury games and apps. It stays whole
  as the consulting department's showcase, one press from the lobby.
- **Where the games go:** their own department page. Today `/games` only jumps to a section of
  the home page.
- **The labels are his to pick.** "Implementation consulting" may mean little to a client new to
  this. The target page tries plainer labels beside his.
- **The first line.** He picked "We build the systems. You make the calls." (1a) before he named
  the departments. It fits consulting well and games poorly. The target page shows it on the
  lobby and on the consulting page so he can judge where it sits.

## The style the seat suggests: an editorial lobby with live windows

What the references show (the seat looked at every sheet):

- **A live scene you operate** (Active Theory, Messenger): the most "out of this world", and the
  hardest to find your way in. The first screen gives no word of what is sold. This is what
  `/in-action` already is, and it is his worry.
- **An editorial studio page** (Hello Monday, Cuberto, Shed): a light ground, big type, plain
  scroll, the kinds of work as large cards or tags. Cuberto's numbered service cards that stack
  as you scroll are the nearest thing to departments.
- **A product story** (Daylight, Sunday, TwelveLabs): one object or film told down the page.
  Plain to use, but 37 to 47 MB and built for one product.
- **huyml.co's "Selected Work"**: a stack of tilted project pictures that fly past as the wheel
  turns, one project in focus with its name, a big counter "01 /20", and every project also a
  plain link. One gesture, one thing in focus. It has the wow of a live scene and the ease of a
  list.

The suggestion takes the second kind as the frame and huyml's reel as the showpiece:

1. **Ground and type stay the studio's own:** paper, ink, wine and lime, Manrope and the serif
   italic. His references are light pages, the site is already one, and the dark stage then reads
   as a window into another room. It also means the old pages do not clash while the new ones
   ship, which is the fastest honest way to "ASAP".
2. **Bold in one place a page, calm everywhere else.** The lobby's showpiece is the three
   department cards with live windows. Each department page has its centrepiece. The work page
   has the reel.
3. **The work reel, after huyml.co:** the 31 projects as a stack that moves with the scroll, one
   in focus, a counter, a filter by department. It is a section of a scrolling page, not the whole
   page, so the wheel is never taken away. Without JavaScript or with reduced motion it is the
   plain list of links.
4. **One rule he would be changing.** The site's own rule says screenshots are never tilted,
   overlapped or cropped. The reel tilts and overlaps pictures in passing. The suggestion: the
   project in focus settles flat and whole; only those passing tilt. His yes on the target page
   settles it.
5. **Offered, not planned:** the two cavies of the film "One press" as the site's small host
   (huyml.co and Hello Monday each have a drawn figure). New pictures of them are key art and his.
   On 10 Dec he agreed to a host and found the film's cavies too "AI" (his words are at the end).
   So the host is its own art goal, run by the conductor beside the slices: a direction sheet
   drawn by code first, his pick, a target page, then rounds (`ROUNDS.md`, goal 2). It never holds
   a slice.

Not suggested: the whole site as a live scene (his worry, and no client finds "Let's talk"
faster for it); film-led pages (weight, and there is no new footage); a dark site (it throws
away a look that is the studio's and makes every old page clash on day one).

## Page by page

| Page | What happens |
|---|---|
| `/` | Rebuilt as the lobby |
| `/consulting`, `/games`, `/apps` | New department pages (addresses and labels are working names) |
| `/in-action` | Unchanged; it is the consulting page's centrepiece |
| `/work` and 31 case studies | The reel on `/work`; each project gets its department; the case study pages keep their layout |
| `/services/business-websites`, `/playable-ads` | Stay at their addresses, linked from their departments |
| `/workflow` and five film pages | Listed on the consulting page ("Watch a whole job"), indexable (his 4a) |
| `/contact`, `/privacy`, the Oddly Orderly pages | Unchanged |
| Menu and footer | The three departments, Work, "Let's talk" |

Small faults from the survey ride along where a slice touches them: two dead product links,
Emberline's card (three calculators where there are four), an em-dash in the default social card,
a font error logged on `/contact`, stale words in `studio/docs/enquiry-delivery.md`.

## What a revamp must keep

- No address moves. Real 404s. The sitemap and canonical addresses stay right. `/games` changes
  from a redirect to a page (the SEO doc already calls the redirect temporary).
- The enquiry form keeps working through every deploy (`ENQUIRY_FORM_ENABLED=true
  ENQUIRY_DELIVERY_VERIFIED=yes`). No test enquiry goes to production.
- Every page reads without JavaScript, with reduced motion and by keyboard.
- Copy: short and honest. "Businesses". No prices, no invented numbers, logos or endorsements.
  Sample data is labelled. No client's job appears.
- Weight: the lobby's first load under 800 KB before lazy pictures; a live window loads only when
  it comes into view; 60 frames a second on a laptop, 30 on a phone slowed four times.
- `studio/docs/portfolio-motion.md` and `hero-motion.md` are the old motion rules. The accepted
  target page replaces what it contradicts, and the docs are rewritten in the last slice.

## Slices

Each slice is one PR: built on the test Worker, a sheet at four sizes read by the conductor at
twice its size, one review (public page structure), landed with `land.py`, deployed by the rules,
smoke checked.

0. **The target.** A working page on the test Worker, phone and laptop: the lobby's first screen,
   one department card with its live window, and the work reel. The three things hardest to
   picture. His yes, or up to three rounds. Box: 1 day a round.
1. **The lobby** (the new home page, menu and footer). Tried on a real iPhone in Safari and a real
   Android phone before it ships. Box: 3 days.
2. **The three department pages.** Box: 3 days.
3. **The work reel** on `/work`, departments on the projects. Box: 2 days.
4. **The films' row, the docs, the small faults.** Box: 1 day.

## Ship date, the number, the stop rule

- **Ship date** (his "ASAP"; the earliest the slices honestly allow if the target is accepted by
  its second round): the target's first round to him by Sat 12 Dec; the lobby live by Fri 18 Dec;
  the department pages by Wed 23 Dec; the rest by Fri 8 Jan 2027.
- **The one number** (his 5a): enquiries through the site's form in the 30 days after the lobby
  ships, against the 30 days before. The count before is one search of his mailbox, his to give.
  Search Console's clicks are read beside it. No tracking was added with the plan; on 11 Dec
  he picked cookieless visit counts (Cloudflare Web Analytics, his 13a), read beside the number
  from then on. The counts are small, so the number is a floor, not a proof.
- **Stop rule:**
  - The target is not accepted in three rounds: the work stops and he gets the three sheets, why
    each failed and the choices.
  - A slice passes twice its box: its builder stops and reports.
  - The lobby fails its weight or speed on a real phone: it ships with stills in its windows on
    phones, and that goes to him as a choice.
  - Thirty days after the lobby ships, enquiries are below the count before and Search Console's
    clicks are down by a third or more: he is asked whether the old home goes back.
  - Not all live by Fri 15 Jan 2027: what is done stays, the rest goes to him as a list.

## Who builds

The revamp's own thread, its conductor (Fable 5.2, effort high; seat file
`growth/showcase/revamp/SEAT.md`). It briefs Opus 5.5 builders and the reviewer, Sonnet 5.5 for
content passes and sheets, Haiku 5.5 for checks. It moves this plan to cavies-homepage
`docs/PLAN.md` when slice 1 starts. The showcase seat builds none of it. Nothing is paid for.

## Not in this plan

New scenes or fields for the stage, new films, new case studies, on-site analytics beyond the cookieless visit counts of his 13a (11 Dec), any change to prices or to how the enquiry form works.

## Not verified

No real phone, Safari or Firefox has run the stage. Nothing measures visits today. Awwwards
refused the reference pass (its list came from a web search), and Inspora stopped it after 16
entries. Two of the eight sites opened (Cuberto, Active Theory) were the surveyor's own picks,
not from the galleries. The dates assume the target is accepted by its second round.

## Meow's answer, 10 Dec 2026 (word for word)

"0a 1a 2a 3a 4a 5a 6a but let's try to ship ASAP

where will our games go?

So I feel like our website should be revamped into almost like a company organization structure
where it has different departments. So one department would be the works that we have been doing
for external clients. Basically we call it implementation consulting. And then there's a gaming or
game development department and then there's a department for I guess front-end engineering or
building apps and the apps. Something like that. And then in each department we will showcase our
capabilities within each of them. I'm not sure if it's a good idea to build the rebranding website
as a live interactive site like what we have done for the in-action page. Let me know what you
think.

there's a lot of cool designs on https://www.inspora.design/?category=Web and
https://www.awwwards.com/websites/interaction-design/

the "Selected Work" by Huy Phan here is super cool as well: https://huyml.co/
pls investigate and suggest which style you think might fit us best

the worry is that the interactive page (like https://cavies.studio/in-action) as the landing page
might be a bit overwhelming for clients who are unfamiliar with technology aka hard to navigate.

maybe i'm overthinking it though, a "studio" design must obviously be cool and out of this world,
so it's probably ok to go crazy without worrying too much?"

How the first version's picks stand after this: 0a yes; 1a the line, placed on the target page
for his eye; 2a replaced by the lobby (his doubt and the seat's view); 3a kept in spirit (plain,
fast pages; the ground stays light); 4a the films listed and indexable, on the consulting page;
5a the number; 6a the dates, pulled in.

## Meow's answer on the style, 10 Dec 2026 (word for word)

Put to him by the showcase seat with the style suggestion: (1) the reel tilts screenshots in
passing and the project in focus settles flat and whole, which changes the site's rule; (2) the
first line is shown on the lobby and on the consulting page for his eye; (3) a host for the site,
offered only: the two cavies of the film "One press".

"1. agree
2. agree
3. agree, but they still look too "AI" imo, we could try and generate more samples or draw
something cool by code?"

He raised nothing against the style, the lobby, the reel or the light ground. So: 1 and 2 are
settled as written above. 3 is a yes to a host and a no to the film's fur cavies as they look
now. The host is a new look and his to accept on a sheet: drawn by code first (the showcase
seat's view: from the logo mark, in SVG, two or three directions on one sheet), generated samples
second. Passed to the revamp's conductor on 10 Dec.

## Meow's answer on round 1 of the target, 10 Dec 2026 (word for word)

Put to him on `picks/2026-12-10-target-round-1.html`.

"0a 1b 2a 3a 4a 5a 6a
for projects, let's remove: dexpaid, loosecoins, replyguy, detourist, launchreceipt
i think we should re arrange the projects:
Beigman - Reai - Emberline - all of our games - Amoeba vpawhook tyche etc"

What it settles:

- The look of the target is accepted (0a). Slice 0 is done in one round.
- The departments are named "Business systems", "Games" and "Websites and apps" (1b). Where this
  plan says "Implementation consulting" and "Front-end engineering and apps", read those names.
- "We build the systems. You make the calls." is the lobby's headline (2a).
- The lobby shows a short cut of about eight projects. The whole reel is on `/work` (3a).
- The five workflow films are the entries of the first department in the work list (4a).
- "Websites and apps" ships with pictures of real work. A live centrepiece is its own slice after
  the launch (5a).
- The host is direction A, the ink line, with a lime fill on dark grounds (6a): `host/TARGET.md`.
- Five projects leave the site: DexPaid, LooseCoins, Reply Guy, Detourist, LaunchReceipt. Their
  addresses go to `/work`. So "no address moves" above now reads: no address breaks.
- The work list's order: Beigman Engineering, Reai, Emberline, the studio's games, Amoeba, vPawHook,
  Tyche, then the rest as they were. The count is 26 projects, not 31.

## Meow's answer on the phone test and the host, 11 Dec 2026 (word for word)

Put to him on `picks/2026-12-11-slice-1-phones.html` and `picks/2026-12-11-host-round-1.html`.

"yep 7a 8a (however there's text underneath the "All work" button at bottom left corner, which is
not readable) 9a"

What it settles:

- The host is accepted (7a). It is placed on the site next, on the test address first.
- The lobby ships (8a) with the one-degree tilt of two card pictures kept (9a). It went live on
  11 Dec 2026 as production version `2b6d7a63`, after two phone fixes: the text under "All work",
  and "Enter the department" cut off on the cards in a short phone window (the second found by the
  builder, not by him).
- The thirty days of the one number run from 11 Dec 2026 to 10 Jan 2027.
- The count before, the 30 days to 10 Dec 2026: 0 enquiries through the form (Meow, 12 Dec 2026,
  from his mailbox: "1. zero"). The 30 days after cannot fall below it, so the stop rule's
  enquiry half cannot trip; the 11 Jan read reports the count after as it is.

## The seat's calls for slice 2, 11 Dec 2026

- The department pages' addresses are `/business-systems`, `/games` and `/apps`. `/consulting` was
  a working name from before he named the department "Business systems". Each address is one
  constant in the code. His to overrule before the pages ship.
- The films' row stays in slice 4. The Business systems page ships without it.

## Meow's answers on slice 2 and the host, 11 Dec 2026

His words, after the three department pages went live, with a picture of the "Selected work." grid
on `/apps`: "mostly good, but the /apps page could use some better alignment here [the picture]
pick 11: host face: i don't like any of them, let's just remove the host, the website doesn't need
one imo. pick 12: 12c"

- The department pages stand. One fault: the work grid's cards do not line up (four picture
  heights, so the words under them step up and down). Fixed as pass b of slice 2
  (`briefs/slice-2b-apps-align-brief.md`).
- There is no host. Every mention of a host figure in this plan is void. Nothing of it is on the
  site.
- No line about AI-generated art is added to the site (12c).

## The seat's calls for slice 3, 11 Dec 2026

His to overrule before the page ships. Each is one list in the code.

- **Which department a project is in, for the filter on `/work`.** Business systems: the five
  films (his 4a), then Emberline and Reai. Games: Oddly Orderly, Butterpaw, All Brain No Luck, the
  browser games and Schlong (his order puts it with the games). Websites and apps: every other
  project, with Beigman Engineering, Reai and Emberline first; the two past collaborations sit
  here, last, and keep their "Past collaboration" label. Reai and Emberline are in two.
- **Where the films sit under "All".** His order names no film, so no film comes between the
  names he gave: Beigman Engineering, Reai, Emberline, the games, Schlong, Amoeba, vPawHook, Tyche,
  then the five films, then the other products, then the past collaborations. 31 entries.
- **The department pages' work grids do not change.** They keep their own short lists
  (`departmentWork`). The filter reads a list of its own that covers every project.
- **The film pages stay noindex and out of the sitemap until slice 4.** Slice 3 only links them
  from `/work`. The In action page links them already.
- **The filter is in the address** (`/work?department=games`), so a link can open the page
  filtered. No other page's link is changed to use it in this slice.

Slice 3 went live on 11 Dec 2026 as production version `bca7a9eb`. The count under Websites and
apps is 21.

## The seat's calls for slice 4, 11 Dec 2026

His to overrule before the pages ship.

- **The films' row** sits on `/business-systems` between "How a job runs." and "Selected work.",
  under the heading "Watch a whole job." Five cards, posters only, each to its film's page.
- **The film pages become indexable in this slice** (his 4a of 10 Dec), with `/workflow`, and go
  into the sitemap.
- **The picture rule is rewritten as it now stands,** not loosened: a picture is whole and flat
  in focus in the reel, on case study pages and as the large pictures on `/apps`. It may tilt and
  overlap in passing in the reel (his "1. agree", 10 Dec), and it is cut to one frame shape in
  the department pages' work grid (his words on alignment, 11 Dec).
- **Not built:** links from the department pages into a filtered `/work`. Offered to him after
  the slice.

Slice 4 went live on 11 Dec as production version `baaf8c01` (PR #72, main at `951a035`). One
more call of the seat in it: the fire film is titled "One fire engineering job, start to
finish", as the other four name their field. The four slices of this plan are live.

The open items went live on 11 Dec as production version `ac530a21` (PRs #73 and #74, main at
`bb9a1f2`). The seat's calls in them: the three links' words ("All work in Business systems",
"All work in Games", "All work in Websites and apps"), colons and a bar where the em-dashes
were, `20 / 26` for the project number line. His picks of 11 Dec: 13a (visit counts with
Cloudflare Web Analytics, the privacy page changed first) and 14a (a Search Console property
for `cavies.xyz`, read only).

The plans section changed on 12 Dec, on his word of 11 Dec ("feel like we should update this
part too to match with the new narrative") and his picks "15a 16a" and "17a 18a": production
version `6e54fc0d` (PR #77, main at `a00835d`). The section is "Work with us.", one card for
each department's offer: Business systems and Websites and apps ("Monthly, tailored quote"),
Playable ads ("Fixed price, quoted in a day"). The scope builder's first row and the enquiry
form's list are those three and "Not sure yet". Security audit is no longer offered on the
site. The home page's title is "Cavies Studio | Business systems, games, websites and apps".
No price was added, and how an enquiry is delivered did not change. The seat's calls in it:
the cards' words (he read them on the test address), the Worker still accepting the three old
service names unseen, "Ways to work with us" for the links at the foot of `/apps` and
`/business-systems`, "Work with us" in the footer.

## After the four slices: clearer words, from a reference (Meow, 12 Dec 2026)

His words, in the seat's fourth thread, on https://www.booleanandbean.com/: "just found this
... it's very very cool imo. What do you reckon anything we could learn?" He was offered four
things and what to leave. Then: "all of them please, thanks! i like it. Their writing and
structure are very very clear."

The bar is the clarity of their writing and structure, not their look. Stills and the page's
text: `Cavies Studio/output/showcase-2026-12/revamp/ref-booleanandbean/` (look at `d1.jpg`,
`d4.jpg`, `d6.jpg`, `d8.jpg` and read `text.txt` before a brief). Left alone, as he was told:
their loud flat colour and slab type, a metaphor carried through the whole site (a new look
needs a target page and his yes), their lines and their coffee idea. They sell one thing; we
have three departments.

Four more slices, each inside the present look, each one PR, each read by him on the test
address before it ships, because the words are new and public:

5. **A "Proves" line on our work.** Each of the 31 pieces on `/work` gets one sentence that
   says what it shows we can do for the next buyer. True of the work as it was, from the
   repo's own records; our part only where the work was advisory or a past collaboration. No
   pick needed. Box: 2 hours.
6. **What happens after you enquire.** The contact block says what the form asks, how long it
   takes to fill in and when a person replies. Waits on his pick 24 (the reply time he will
   keep). The form and how an enquiry is delivered do not change. Box: 2 hours.
7. **A smaller first step.** The "Work with us." section opens with it. Waits on his pick 25
   (what the step is, and that it is free). No price goes on the site. Box: 2 hours.
8. **House rules, true or false.** "You make the calls" becomes a short list of what we do
   and do not do. Waits on his pick 26 (which lines are true of how he works). Box: 2 hours.

Slices 6, 7 and 8 change public page structure: one `reviewer` read each. Slice 5 is read
once too if it adds a row to the reel or the case study pages.

- **Ship date:** slice 5 on the test address by Sun 13 Dec; all four live by Fri 18 Dec 2026
  if his picks come by Tue 15 Dec.
- **The one number:** unchanged. Enquiries through the form in the 30 days from 11 Dec,
  against 0 before, read on 11 Jan 2027.
- **Stop rule:** a slice's words are not accepted in three reads: it stops and he gets the
  three versions and the choices. A slice passes twice its box: its builder stops and
  reports. Not all live by Wed 23 Dec: what is live stays, the rest goes to him as a list.
- **Not in this:** a new look, a booking tool or any new account, a price on the site, a
  change to how an enquiry is delivered, a promise the site cannot show is true.

His picks, 12 Dec 2026, in the seat's fifth thread (pick page
`picks/2026-12-12-clear-words.html`): "24a 25a 5 true, drop 6." 24a: "A person replies within
one business day." 25a: the smaller first step is a free first reply in writing, through the
enquiry form as it is. 26: the house rules are lines 1 to 5 of the pick page, with "You own
the code and designs we make for you" true on his word; line 6 (account managers) is
dropped. The seat's call: slices 5 to 8 go in one PR, so he reads all four once on the test
address.

His later words, 12 Dec 2026. In the seat's fourth thread, three minutes after "24a 25a":
"within 24h" and "i think a call or quick demo for free should do." Asked which of the two
answers stands (pick 27) and shown the 31 lines (pick 28, pick page
`picks/2026-12-12-proves-lines.html`), in the sixth thread: "28a 27a". So the 31 "Proves"
lines stand as written. The smaller first step is both together: a free first reply in
writing, and a free call or a quick demo if the visitor wants one, asked for in the message
or when we reply; no booking page, no new field in the form. The reply time stays "within
one business day": he did not say "within 24 hours" holds on weekends. The seat's reading
of "quick demo": we show a working example close to the visitor's job; the site says "a
quick demo" and no more.

Shipped, 12 Dec 2026. He read the three blocks' words on the test address (pick 29, pick
page `picks/2026-12-12-clear-words-built.html`) and said "29a": the words and the 31 lines
go live as built. Slices 5 to 8 landed as one PR (#81, `9fd8192`) and are live, ahead of
the date of Fri 18 Dec. He was offered a shorter rule 5 and the form first on phones, and
told the playable ads card says "Quoted in a day"; he asked for none of them.

Then, 12 Dec 2026, in the sixth thread, with a picture of the live section: "let's delete
the House rules section, it looks a bit out of place." Slice 8 comes off the home page;
slices 5 to 7 stay.

Then he asked, 12 Dec 2026: "have we adopted what we could from booleanandbean?" He was told
what was left (their questions block, the steps of a job with real lengths, a ladder of sizes,
the who-did-what table) and that the seat would take the questions block next. His answer:
"agree, please og" and "go*". Item 10: a questions block on the home page, under "Work with
us.", titled "Good questions.", six answers made from lines the site already says, in the
look of the block on `/services/business-websites`. The words are his to read first (pick 30,
pick page `picks/2026-12-12-home-questions.html`); he sees one picture of the built block
before it goes live. The other three are not planned: lengths and a paid middle step are his
to give, and the seat advised against the table.

He read the six answers (pick 30) and said "30a". The block was built as drafted and he was
shown three pictures of it on the test address (pick 31, pick page
`picks/2026-12-12-home-questions-built.html`): "31a". Item 10 landed as PR #83 (`5151075`),
12 Dec 2026.

## The top and the voice (Meow, 13 Dec 2026)

In the seat's seventh thread he asked what was still open, then: "yep go. also do you think
it's worth "aussie"-fy our website? nothing crazy, just in some wording/text so that it's less
boring. i also like their top section that goes straight into the point [a picture of the top
of booleanandbean.com with its "Ways to start" card] potential clients can just get straight
into it. perhaps we should do sthg like that or switch thinsg around a wee bit."

Item 11, the top of the home page. Under the headline: one sentence ("Business systems, games,
websites and apps, for businesses in Australia and worldwide. Tell us what you need and a
person replies within one business day."), "Send what you have" to `/contact`, "See the work"
to `/work`, and a card "Ways to start, smallest first": a written reply, free ("What we would
build first, and why."); a call or a quick demo, free ("Ask for one in your message."); a
scoped job, quoted up front ("The scope and the fee are agreed before kickoff."). Then the
three department rows, unchanged. Their structure, our look; every word is a line the site
already said; no price.

Item 12, a light Australian voice. Only where a person is talking; not in the facts, the case
studies or the legal pages; no word an overseas buyer has to look up. The site says "in
Australia and worldwide" and names no city.

He was shown the top as built on the test address and the voice lines before and after (picks
32 to 34, pick page `picks/2026-12-13-top-and-voice.html`) and said "32a 33a 34a". So: the top
ships as built and "Start small." stays under "Work with us."; the light set of lines goes
in ("No worries.", "Too easy.", "reckon", "have a chat", "Cheers,", "No dramas.", and one pass
so every page spells the Australian way), without the three louder ones; the footer says
"Made in Australia.". He sees the voice lines on the test address before they go live.

## Colour at the top, and a dark theme (Meow, 13 Dec 2026)

In the seat's seventh thread, with a picture of the live home page's top: "can we add some
style/colour here instead of just plain white background? let's also add a dark mode for our
website, so that it follows user's system default depending on who visits the site".

Items 14 and 15, one design. He was shown three tops, each in light and dark, and the dark
theme on five pages, as built on the test address (picks 38 and 39, pick page
`picks/2026-12-13-colour-and-dark.html`) and said "38a 39a". So:

- Item 14: the top of the home page sits in a wine panel, the device of the Games card.
  "You make the calls." and "Send what you have" are lime; the "Ways to start" card stands
  off the wine. The words, the links and the sizes do not change.
- Item 15: the site has a dark theme that follows the visitor's system setting, with no
  switch. A warm dark made from ink and wine, paper words, a rose for wine's words, lime
  buttons. Screenshots of work keep their own colours. This replaces "Not suggested: a
  dark site" above only so far as a visitor's own system asks for dark; light stays as it is.
- The seat's calls, his to overrule: the top ships first, in light. The dark theme lands in
  the code switched off for the live site, is finished page by page on the test address,
  and goes live in one release when every page is done, after his look. `/in-action` is
  dark already and is not changed.
- Ship date: the top live on Sun 13 Dec or Mon 14 Dec 2026; the dark theme on the test
  address, whole, by Wed 16 Dec; live after his look. Stop rule: a slice passes twice its
  box, its builder stops and reports; not live by Wed 23 Dec, what is done stays switched
  off and the rest goes to him as a list. The one number is unchanged.
- His looks as built, 13 Dec 2026: "38a 39a" on the wine top and the dark look, "40a 41a"
  on the whole site in dark (switch it on; the Oddly Orderly pages stay light). Both live
  on 13 Dec (PR #88, #89, #90).
- Item 16, 13 Dec 2026: "on light/darkmode, we should add a small button/toggle so users
  can switch/choose no? nothing too fancy". This replaces "with no switch" of item 15. On
  it as built: "42a 43a": one icon button in the header only, and privacy policy version
  6 naming the two choices kept in the browser. Live on 14 Dec (PR #91).
- Item 17, 14 Dec 2026: the studio's new mark on the site, from the mark seat's brief
  after his "rollout: yes, go. / icon: tile / image search: yes". On it as built: "44a
  45a": the smaller lockup on a phone with the switch in the menu, and live with the
  link preview card. Live on 14 Dec (PR #92), two days before the Wednesday he picked,
  because he said "now" to the social pictures the same day.
