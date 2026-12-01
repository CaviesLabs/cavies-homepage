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

## The Blender cavies in the film

The cavies with real hair (`blender/`, accepted 2 Dec 2026) are rendered in Blender and joined with the
browser film by depth, one shot at a time. Four steps, all from this folder:

```
# 1. browser: the set without the cavies, its depth, the captions, a mask of the browser cavies, the state
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- node passes.mjs --shot munch --only plate,overlay,depth,mask,state,film
# 2. Blender: the cavies alone, one EXR a frame (under the GPU lock; keep each call under about 20 minutes)
python C:/Users/Meow/oo-ml/gpu_lock.py --who "cavies-film blender" -- "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P blender/cavy_film.py -- --state out/munch/state.json --out out/munch/blender --from 333 --to 399 --samples 256
#    and once, the floor seen by the Blender camera, for the exposure:   ... cavy_film.py -- --state ... --out ... --calib
# 3. join and encode
uv run --with numpy --with pillow --with scipy --with OpenEXR python blender/join.py --dir out/munch --check --mp4 out/munch.mp4
# 4. review pictures
uv run --with numpy --with pillow --with scipy --with OpenEXR python blender/sheets.py --dir out/munch --frames 340,360,380,400,430,460 --compare out/compare.jpg --align out/align.jpg
```

- `src/passes.js` adds `film.pass(t, mode)`, `film.read()` and `film.state()` to the page. In the plate the cavy
  materials draw no colour and no depth but still cast their shadows; the pile shells are hidden. The depth pass
  is the set without cavies and without the floor (the floor can never be in front of a cavy), as float32
  camera-axis distance, bit for bit, at the render size (twice 1920x1080). Blender's Z pass is the same measure.
- `blender/cavy_lib.py` builds the cavy for both `cavy_still.py` and `cavy_film.py`. `cavy_film.py` builds each
  cavy once and moves it per frame (the fibres are fixed to the body; hop, squash and the chewing wobble are the
  root's transform). Its header lists which parts of the state it honours.
- `blender/join.py`: cavy over set where the cavy is nearer (compared at twice the size, then averaged, so fur
  edges over a prop stay soft), the film's tone mapping, tilt-shift and vignette applied to the cavy layer, then
  the captions on top.
- Coats: film cavy 0 (teal and lilac) takes the accepted teal coat, cavy 1 (ginger) the accepted ginger, cavy 2
  (lilac and cream) the accepted lavender.
