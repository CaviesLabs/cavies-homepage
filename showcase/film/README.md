# "One press": the Cavies automation film

A 57 second film drawn in three.js and rendered frame by frame. Nothing here is part of the site build:
`studio/` does not read this folder. The target, the pitch and the round log are in the studio repo,
`growth/showcase/`.

## Run it

```
pnpm install
pnpm dev            # http://localhost:5199  space pauses, arrow keys step a second, ?t=20 starts at 20 s
node render.mjs --stills 9,20.9,41    # out/still-<t>.png, to check a moment
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- node render.mjs --out out/one-press.mp4
```

The render opens the page in Edge (headless, on the GPU), calls `film.render(t)` for each frame, and pipes
screenshots to ffmpeg. About 1,700 frames.

## How it is put together

- `src/main.js`: the set, the camera path and the timeline. `update(t)` sets everything from `t` alone, so
  any frame can be drawn on its own.
- `src/kit.js`: easing, materials and the props (cards, folders, the cavy, the pointer, lamp, mug, plant).
- `src/tex.js`: every piece of text and interface in the 3D scene, drawn on canvases.
- `src/overlay.js`, `src/style.css`: captions, the checklist and the end card, as HTML over the canvas.

## Rules

- The firm, people, address and numbers are made up (Fernhill & Co, Dana Whitlock, 14 Harbour Lane, P-0412,
  J-0188). Nothing from a client goes in: no names, wording, screenshots or documents.
- Every action shown is one Cavies has built. No number of hours saved, no client named.
- All geometry and textures are made in code. The only image files are the studio's own mark
  (`public/`, copied from `studio/public/brand/`).
