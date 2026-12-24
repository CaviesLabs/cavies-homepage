# Motion on the site: the lobby, the reel, the cards

How the site moves, as built in the revamp of December 2026 (`../docs/PLAN.md`). The picture rule in `README.md` holds everywhere below; where motion sets it aside, this says so.

Brand: paper `#f7f7f2`, ink `#39292d`, muted `#68615f`, wine `#69313e`, line `#deded5`, lime `#dcf59b`; Manrope for body text and the display type already in use. Game art supplies the extra colour. No second animated hero, no particles that keep running, no cursor replacement, no forced scrolling, no decorative counters, and no device mockups that hide an interface.

## The lobby (`/`, `components/lobby/`)

- **The headline and the directory.** On load the names rise out of their lines, and the rules draw, in about a second (`.rise`). The three department rows are an index (Meow's 36a, 13 Dec 2026): a number, the name and a round arrow, with no sentence and no picture, since the card under them says each once. On hover or focus the row floods wine and its arrow turns. A row is as tall as its name with even room around it.
- **The department cards** (`card-stack.tsx`). Three sticky cards, one per department. As the next card covers one, the one below sinks back and dims. The stills on the Games and Websites and apps cards lean about one degree (Meow's pick 9a).
- **The live window** (`live-window.tsx`). The Business systems card shows the real stage of `/in-action` drawn live in a dark pane: a floor plan, five room names, a lamp walking the rooms, a slow camera and a lean with the pointer. three.js and the scene are fetched only when the card nears the screen. Drawing stops when the pane leaves the screen, when the next card covers it, or when the tab is hidden. No sound.
- **The work reel** (`reel.tsx`, `#work`), below.

The leaning stills are not portfolio pictures in focus, so the picture rule does not cover them; they are noted here so no one reads them as a third exception.

## The work reel (the lobby's `#work` and `/work`)

A section of the page, never the whole page. The wheel always scrolls the page. While the section passes, its stage is pinned and the scroll drives it, one step per entry, then it lets go.

- The picture in focus sits flat and whole at its own shape and links to its page (a case study, or on `/work` a film). While it is held it drifts a few pixels.
- The entries before and after pass as tilted cards: in from above on the right, flattening into focus, then tilting away to a pile beside the big counter, two deep. This is the first exception to the picture rule (10 December 2026). Their lane keeps clear of the title, the facts and the names. On a laptop or desktop the box in focus is also kept narrow enough that the pile and the cards at rest never cross the text.
- On a phone the cards pass level with the picture, in from the right edge and out by the left. Each hangs from the line the pictures' tops share and is never taller than the room above the names, so a passing card never crosses the kind label.
- When the scroll stops, the reel comes to rest on one entry. The scroll itself is never moved. The counter rolls to the new number.
- Pictures are fetched only near focus, once within half a screen of the stage.
- Only transforms and opacity change in the frame loop. At rest the card in focus is written exactly at `translate(-50%, -50%)`.
- On `/work` the reel carries chips under its title. A press swaps the entries for that department's, and the counter, names, cards and the length of the pinned scroll follow. A visitor inside the reel is put back on its first entry: the one time the reel moves the scroll. The filter is kept in the address. "All work as a list" leads to the plain list below.
- On `/work` the plain list below is what a screen reader and the keyboard meet. The reel's names, like its cards, are hidden from assistive technology and out of the Tab order there, so each entry is met once. The chips and "All work as a list" stay.
- On `/work` the HTML is All's, and a filter in the address is known only in the browser. A small script in the page runs before the first paint and marks the document: with the department in the address, and, where the reel will go live, that it is about to (`lib/work.ts`). Styles follow the marks. The list shows that department's rows, in its order and numbered from 01, and its chip is drawn as the one chosen. The reel's band has the live reel's height and shape from the first paint, so nothing moves when the reel goes live. The app takes the marks away in the commit that draws the same. Reached by a link inside the site (a department page's "All work in ..."), the page reads the address once the router has written it, before its first paint, so no frame shows All. An unknown value shows All.
- Where the page's scripts cannot run, or fail (a script that does not load, or no live reel eight seconds after the page's own script ran, whether or not the page has loaded), the band is only as tall as its title and chips, so the plain page does not start with an empty screen. When the band then grows, a visitor who came to an anchor further down (for example `/work#collaborations`) is put back on that heading once.

Without JavaScript, or with reduced motion, the reel is the plain list of links in the page's own order, rendered on the server.

## The department pages (`/business-systems`, `/games`, `/apps`)

- **`/games`** has no work grid and no motion of its own: every picture is whole at its own shape (25 December 2026).

- **The work grid.** Every picture sits in one 16:10 frame, and a taller one is cut from its foot. On a phone, in one column, each is whole again. This is the second exception to the picture rule (11 December 2026). The grid has no motion beyond hover and focus. At its foot one link leads into the department's cut of `/work`: "All work in Games" opens `/work?department=games`, the address the chip there makes.
- **The films' row** (`#films` on `/business-systems`). Five cards, each a whole poster with no motion. Posters load lazily. Films play only on their own pages under `/workflow`.
- **The live window** on `/business-systems` is the lobby's, fetched at once there because it is the first screen's largest picture.

## Scope builder (`/#scope`) and the contact ticket

Under the cards of "Work with us", three option rows (help with, stage, timing) compose "We need [a new system for our business], [starting as soon as possible]." Each row is a native radio group with a wine indicator that slides to the choice, and the lime chips settle into the new phrase with `MorphText`. The sentence is a polite live region, so the result is announced after each choice. "Discuss this scope" links to `/contact?help=…&stage=…&timing=…`; `lib/project-scope.ts` holds the options and the mapping, and `tests/project-scope.test.mjs` checks them. A link with a choice from before 11 Dec 2026 lands on the nearest new one (`website` and `product` on Websites and apps, `audit` on Not sure yet).

On `/contact`, a complete scope from the address shows as a stub above the form, preselects the service and prefills the first line of the brief until the visitor edits it. After the server confirms delivery, an enquiry ticket feeds out from under an "Enquiry sent" slot with a summary of what was sent, held in memory only. "New enquiry" clears the form.

The idea of decisions becoming chips in one sentence, and of the flow ending on one object the visitor can read back, came from a reel in [D's 10 October 2026 post](https://x.com/domdosu/status/2108608112345100455). Its controls, scenery, branded assets and trading theme are not copied.

## Motion rules

- Transitions last 180 to 760 ms on the site's ease-out curve. The letter settle takes 220 to 460 ms, by length.
- Reduced motion: the global rule in `app/globals.css` stops every animation and transition. The reel becomes the plain list. The cards stop sinking and dimming. The live window shows a still. The sliding indicators, the letter settle and the ticket feed are off, and content appears at once.
- Everything a visitor reads, and every link, is rendered on the server. Without JavaScript each page reads in full, and the scope builder's link still opens the contact page with the default scope.
- `MorphText` renders the final text on the server, animates only after a visitor's change, writes to the page inside animation frames, keeps the real text in a visually hidden span for screen readers, and leaves that span out of copy.
- WebGL (the live window and `/in-action`): request frames only while something moves or is on screen; draw nothing hidden, covered or off screen; cap the pixel ratio at 2; with reduced motion, no WebGL 2 or a lost context, show the still; on cleanup remove observers and listeners and dispose of geometry, materials, textures and the renderer.
- Check a change in a real browser: its look, its pointer and keyboard response, reduced motion, a phone, and the state without JavaScript or WebGL.

See `portfolio-sources.md` for where every picture came from.
