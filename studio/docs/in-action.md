# /in-action: how a scene is put together

The page shows the studio's real work as live 3D, one scene at a time. Round 2 has one scene, "A marked-up drawing becomes a report", from Emberline's opening review pilot. The target is `studio-os/growth/showcase/page/TARGET.md`. The page is noindex, not in the sitemap and linked from no page until Meow accepts it.

## The files

- `app/in-action/page.tsx`: the route. No site header on this page: the stage is the whole screen, and the studio's mark on it links home. It reads the recording's step labels at build time; with no recording files there is no "Watch the real tool" button. Below the stage, the scene's steps as text (for screen readers, and for anyone without the 3D), then the site's footer.
- `lib/in-action.ts`: every word on the stage and the made-up data. Each step has its big line in three parts (`say`: before, the accent word, after) and its small line (`detail`). Change words here, not in the components.
- `components/in-action/stage.tsx`: the shell. The mark and the step top left in small mono type, the big serif line and its small line bottom left, Back bottom left, the ticks at the foot, one round Next bottom right (it fills lime once the step has landed and nothing holds it), the presses that ride on the panes, the messages (they take the small line's place), the recording and the fallback. It loads `scene.ts` with a dynamic `import()` only when motion is allowed and WebGL 2 is there, so three.js loads on this page alone, and not for the fallback. It takes only types from `scene.ts`. It loads the upright DM Serif Display for this page (the site loads only the italic).
- `components/in-action/scene.ts`: the story. The world, the poses as functions of `p`, the camera's shots and flights.
- `components/in-action/fx.ts`: the light. The drawing whose lines catch the light, the panes of dark glass (`glassMaterial`: a faintly see-through slab, what is drawn on it glows, a thin rim with a second line inside it for the thickness, and a glint that runs along the edge), the pages (`glowPaperMaterial`: a paper face, a rim and a wipe that forms it), the threads (a ribbon along a cubic curve, drawn in the vertex shader), soft glows (lamps, the seal's ripple, haze, pools), the sheet of light, the column and the dust. Every material keeps its own fog.
- `components/in-action/post.ts`: the lens. The frame is drawn into a half-float target with its depth; then shallow focus (a gather blur from the depth) and motion blur (each pixel's movement since the last frame, from its depth reprojected through the last frame's camera); then bloom (five half-size targets down and back up); then colour fringing toward the edges, a vignette, the dim for the cards, ACES tone mapping, a grade (cool shadows) and grain.
- `components/in-action/textures.ts`: everything drawn on a canvas. Before Out everything is light on dark: the drawing and its markups (a value is light on a gap in the lines, never a box), the export, and the panes (black canvas, the crop in the drawing's own light, the numbers as figures in amber, lime once approved, wine where stopped). The pages at Out are ink on paper, and they are the first paper-white things in the scene; their type is large enough to read on a phone at rest.
- `components/in-action/kit.ts`: helpers copied from the showcase film's `showcase/film/src/kit.js` (easing, canvas textures, rounded planes).

## One number drives a scene

The scene is a function of one number, `p`, from 0 (the opening card) to 6 (the end card). Stop `k` is `p = k`. Moving from `k - 1` to `k` plays step `k` over `DURATION[k]` seconds; Back plays it in reverse at three times the speed. Each object's pose is a chain of mixes between key poses, each eased over its own window of `p` (`tw(p, a, b)`). Nothing keeps its own clock, so Back, a quick double press and a resize all land in the right place. The other state is what the visitor did: the approvals, the pane forward (`setFront`, shown 0.45 s later so the seal lands before the pane swings away), a refused press (`refuse`, a shudder) and the paper brought close (`setClose`).

## The camera travels

Each stop has a shot per layout (wide, and tall when the stage is narrower than 0.9 of its height): the subject's centre, the camera's direction to it (yaw and pitch), the subject's size, and the rectangle of the screen it must fill (left, top, right, bottom as fractions). On the laptop the words sit bottom left, so a subject sits right of them or above them; on the phone it sits above the words. The camera's distance comes from the fit; the look point is shifted so the subject lands in its rectangle. Each step is a flight from the last shot to the next over its own share of the step (`FLIGHT`), eased, with a swoop through a point (`via`) or an arc. The words fade while the camera moves and come back when it lands (`data-settled`). At rest the camera breathes and leans with the pointer.

One subject at a time: the shot's focus is on the subject, and its aperture (`ap`) sets how soft the rest is. At Read the panes hang in a line going away (`line(k)`), the nearest large and sharp; at Check EL-004 comes out of the line to the front (`flag`) in wine and the others fall back dim; at the visitor's step the pane forward is in front and the line moves up one place at each approval. At Out the report (cover and table) is the subject, the register and the record sit back and soft, and the column of light goes down once the pages have formed so nothing washes their print. On the phone the line goes out to the side, not behind the subject, because the glass shows a little of what is behind it. Only the markup that matters is bright; the others stay faint until their turn. Bright things glow through the bloom: keep a paper's gain near 1 so its print stays readable, and let rims, lamps, threads and the column carry the light.

The words never sit on the work: each rest puts its subject up and to the right on the laptop and above the words on the phone, the words have a soft darkness behind them, and they fade while a paper is brought close (`data-close`).

Details must read at their real size: about 12 px or more on the screen at 390 x 844, and the subject at about 60 percent of the stage's height at 1440 x 900. At the visitor's step the pane's numbers are the biggest thing on the screen.

## The visitor's press

A press is a real `button` over the pane, at least 44 px, placed each frame from the pane's corners on screen (`cardRect`); the nearer pane's button lies on top. Presses show only when the step has arrived, and a pill shows only once its pane has come forward (`forward()`, `data-forward`). One pane is forward at a time, large, with its pill: the first complete pane not yet approved, then the stopped one last. The others wait on the left, the approved ones on the right, turned away; pressing one brings it forward. Approving the pane forward lands a lime seal with a ripple, then brings the next one forward, and keyboard focus follows it. While the next pane is still coming, its press already sits where the pane will land (the scene's `cardRect` gives the front slot), its pill shows dim, and a press there is held and lands a moment after the pane arrives. The stopped pane, pressed, shudders and the small line says why. Next is held at the visitor's step until the three complete openings are approved; pressing it says why. The stopped opening's press says why it cannot be approved.

## Papers to read

At Out each of the four papers (cover, table, register, record) has a `button` over it (`paperRect`), in that order for the keyboard, with a small corner mark. A press brings that paper close and sharp in front of the camera over a dark veil (the veil hangs on the camera); a second press or Escape puts it back. Changing step puts it back too. While one is close, the other papers' buttons hide.

## Adding a scene

1. Facts first: the workflow's block in `output/showcase-2026-12/page/work-survey.md`, and the real tool. Say nothing the tool does not do.
2. Words and data in `lib/`, papers in a textures file, a `layout` and `shots` per stop, and the poses as functions of `p`.
3. Keep the shell: one big serif line with one accent word and one small line, the mark and the step in mono, the ticks, Next and Back, the press, the made-up line on the cards.
4. Check it at 1440 x 900 and at 390 x 844, with reduced motion, and by keyboard.

## Where it cannot run

Reduced motion, no WebGL 2 or a lost context: the mark, the line, a still (`public/in-action/still-wide.webp` 1380 x 550 and `still-tall.webp` 780 x 940, taken from the running scene's Out step with the words hidden) and the link to `/contact`. Without JavaScript the same block shows through a `noscript` style, and the stage grows to hold it. The still carries the made-up line, so every view says it once. The steps as text are always below the stage.

## Keyboard

When the control pressed goes with its step (Start, Next at the end, Back to the opening card, Watch again), focus goes to the new step's own control: Next, the end card's link, or Start. Only after a key, so a mouse or a touch shows nothing new. While the recording is open, everything else on the page is `inert`. `tests/site-smoke.test.mjs` checks the fallback, the page without JavaScript and the keyboard walk in a headless Chrome or Edge (`tests/browser.mjs`).

## The recording

`public/in-action/pilot-how-it-works.mp4` (1280 x 800, no audio), its poster and its JSON of step labels come from the recording worker (`output/showcase-2026-12/page/rec/`, with its own `PROVENANCE.md`). It loads only when asked (`preload="none"`), never plays by itself, is marked "Recording of the real tool, sample data", shows the current step's label under it and closes back to the scene (Escape too). `public/_headers` caches `/in-action/*` media for a day.
