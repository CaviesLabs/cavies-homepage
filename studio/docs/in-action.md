# /in-action: how a scene is put together

The page shows the studio's real work as live 3D, one scene at a time. Round 2 has one scene, "A marked-up drawing becomes a report", from Emberline's opening review pilot. The target is `studio-os/growth/showcase/page/TARGET.md`. The page is noindex, not in the sitemap and linked from no page until Meow accepts it.

## The files

- `app/in-action/page.tsx`: the route. It reads the recording's step labels at build time; with no recording files there is no "Watch the real tool" button. Below the stage, the scene's steps as text (for screen readers, and for anyone without the 3D).
- `lib/in-action.ts`: every word on the stage and the made-up data (the openings, the reviewer, the messages). Change words here, not in the components.
- `components/in-action/stage.tsx`: the shell. The line, the step's name, the ticks, Back and Next (buttons, arrow keys, space bar, a swipe), the presses that ride on the cards, the messages, the recording panel and the fallback. It loads `scene.ts` with a dynamic `import()` only when motion is allowed and WebGL 2 is there, so three.js loads on this page alone, and not for the fallback. It takes only types from `scene.ts`: one value imported from there would put three.js in the page's first scripts.
- `components/in-action/scene.ts`: the three.js scene, its camera, light and post pass (shallow focus, vignette, grain).
- `components/in-action/textures.ts`: every paper in the scene, drawn on a canvas.
- `components/in-action/kit.ts`: helpers copied from the showcase film's `showcase/film/src/kit.js` (easing, canvas textures, rounded slabs).

## One number drives a scene

The scene is a function of one number, `p`, from 0 (the opening card) to 6 (the end card). Stop `k` is `p = k`. Moving from `k - 1` to `k` plays step `k` over `DURATION[k]` seconds; Back plays it in reverse at three times the speed. Each object's pose is a chain of mixes between key poses, each mix eased over its own window of `p` (`tw(p, a, b)`). Nothing keeps its own clock, so Back, a quick double press and a resize all land in the right place. The other state is what the visitor did: the approvals, the card forward (`setFront`) and the paper brought close (`setClose`). Those ease toward where they point, frame by frame.

Each object has two layouts, wide and tall (`layout(tall)`), switched when the stage is narrower than 0.9 of its height. The camera fits a rectangle per stop (`shots`) inside the stage, leaving room for the line above and the controls below (and, at the visitor's step and Out, for a press, a message and the recording's button), and blends between stops. Each shot also sets the focus depth, the blur and the dim. A paper raised off the desk looks a little larger than its shot says, so check the framing with a picture.

Details must read at their real size: about 12 px or more on the screen at 390 x 844, and the thing that matters at about 60 percent of the stage's height or more at 1440 x 900. On the phone the In step rests close on the openings (the sheet's edges leave the screen), and the card faces draw their numbers large. When a step holds more than fits, show one thing large and the rest waiting in view, or let the visitor bring each one close.

Paper text changes (rows that fill, checks that tick) redraw a canvas only when the count changes, never every frame. The shadow map updates only while something moves.

## The visitor's press

A press is a real `button` over the card, at least 44 px, placed each frame from the card's corners on screen (`cardRect`); the nearer card's button lies on top. Presses show only when the step has arrived. One card is forward at a time, large, with its pill: the first complete card not yet approved, then the stopped one last. The others wait on the left, the approved ones on the right; pressing one brings it forward. Approving the card forward brings the next one forward, and keyboard focus follows it. Next is held at the visitor's step until the three complete openings are approved; pressing it says why. The stopped opening's press says why it cannot be approved.

## Papers to read

At Out each of the four papers (cover, table, register, record) has a `button` over it (`paperRect`), in that order for the keyboard, with a small corner mark. A press brings that paper close and sharp over a dark veil; a second press or Escape puts it back. Changing step puts it back too. While one is close, the other papers' buttons hide.

## Adding a scene

1. Facts first: the workflow's block in `output/showcase-2026-12/page/work-survey.md`, and the real tool. Say nothing the tool does not do.
2. Words and data in `lib/`, papers in a textures file, a `layout` and `shots` per stop, and the poses as functions of `p`.
3. Keep the shell: one serif line, the step names, the ticks, the press, the made-up line.
4. Check it at 1440 x 900 and at 390 x 844, with reduced motion, and by keyboard.

## Where it cannot run

Reduced motion, no WebGL 2 or a lost context: the line, a still (`public/in-action/still-wide.webp` and `still-tall.webp`, taken from the running scene's last step) and the link to `/contact`. Without JavaScript the same block shows through a `noscript` style, and the stage grows to hold it. The still carries the made-up line, so every view says it once. The steps as text are always below the stage.

## Keyboard

When the control pressed goes with its step (Start, Next at the end, Back to the opening card, Watch again), focus goes to the new step's own control: Next, the end card's link, or Start. Only after a key, so a mouse or a touch shows nothing new. While the recording is open, everything else on the page is `inert`. `tests/site-smoke.test.mjs` checks the fallback, the page without JavaScript and the keyboard walk in a headless Chrome or Edge (`tests/browser.mjs`).

## The recording

`public/in-action/pilot-how-it-works.mp4` (1280 x 800, no audio), its poster and its JSON of step labels come from the recording worker (`output/showcase-2026-12/page/rec/`, with its own `PROVENANCE.md`). It loads only when asked (`preload="none"`), never plays by itself, is marked "Recording of the real tool, sample data", shows the current step's label under it and closes back to the scene (Escape too). `public/_headers` caches `/in-action/*` media for a day.
