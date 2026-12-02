# "One press": the Cavies automation film

A 90 second film (26 shots, every cut on a beat of the music; animatic pass 2 of 2 Dec 2026) drawn in three.js and rendered frame by frame. Nothing here is part of the site build:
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
screenshots to ffmpeg. About 2,713 frames (90.43 s at 30 fps); 0.17 s a frame on 2 Dec 2026 (7.9 minutes for the whole film, RTX 4090).

The sound: the music is "Stylin'" (JMHBM, CC BY 4.0) from 9.0 s into the track, under the house effects:

```
ffmpeg -ss 9 -i <path>/01-stylin.mp3 -ar 48000 -ac 2 out/stylin-from-9s.wav
node sound.mjs --launch --bedfile out/stylin-from-9s.wav --video out/one-press.mp4 --out out/one-press-sound.mp4
```

`sound.mjs` pads the mix and cuts it to the picture's own length, so the sound file keeps every frame (until pass 2 it
muxed with `-shortest`, and the mix, a few hundredths of a second short, cut the last frames).

## How it is put together

- `src/shots.js`: the cut, as whole beats of the music, and the beat grid it was measured from (2 Dec 2026). A shot
  can have an inner cut (`mid`): its second half is the view `name:2`, with its own set and camera.
- `src/day.js`: the owner's day (the treatment of 2 Dec 2026): the owner's desk (O), home (K), outside (P), the
  end photo (Z), the in-tray, calendar and post at station A, their cameras, light and clock times.
- `src/family.js`: STAND-INS for the family (clay loaves with dot eyes and stick arms; the owner has glasses, the
  partner a scarf, the child is small; a puppy) and the owner's paw for the press. Placeholders for the Blender
  family; `src/tex3.js` draws the child's drawing, the photos, the phone, the clock and the calendar.
- `src/main.js`: the set, the camera path and the timeline. `update(t)` sets everything from `t` alone, so
  any frame can be drawn on its own.
- `src/kit.js`: easing, materials and the props (cards, folders, the cavy, the pointer, lamp, mug, plant).
- `src/tex.js`: every piece of text and interface in the 3D scene, drawn on canvases.
- `src/overlay.js`, `src/style.css`: captions, the checklist and the end card, as HTML over the canvas. No frame is
  type alone: a caption can be held across several shots (the opening line over the three before shots).

## Rules

- The firm, people, address and numbers are made up (Fernhill & Co, Dana Whitlock, 14 Harbour Lane, P-0412,
  J-0188). Nothing from a client goes in: no names, wording, screenshots or documents.
- Every action shown is one Cavies has built. No number of hours saved, no client named.
- All geometry and textures are made in code. The only image files are the studio's own mark
  (`public/`, copied from `studio/public/brand/`).

## The Blender cavies in the film

The cavies with real hair (`blender/`, accepted 2 Dec 2026) are rendered in Blender and joined with the
browser film by depth, one shot at a time. Four steps, all from this folder. Since the recut of 2 Dec 2026 'munch' is frames 553 to 689 (4.57 s, 137 frames;
it was 333 to 464); the shot's own timing is unchanged, the last five frames are a longer hold.

```
# 1. browser: the set without the cavies, its depth, the captions, a mask of the browser cavies, the state
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- node passes.mjs --shot munch --only plate,overlay,depth,mask,state,film
# 2. Blender: the cavies alone, one EXR a frame, 128 samples by default (under the GPU lock; keep each call under about 20 minutes)
python C:/Users/Meow/oo-ml/gpu_lock.py --who "cavies-film blender" -- "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P blender/cavy_film.py -- --state out/munch/state.json --out out/munch/blender --from 553 --to 619
#    then the contact shadows (smooth, so half size and 16 samples, in a run of their own):
...  blender.exe -b -P blender/cavy_film.py -- --state out/munch/state.json --out out/munch/contact --layer contact
#    optional: --calib (the floor seen by the Blender camera, to measure exposure); --nofur (bare bodies, for alignment)
# 3. join and encode (in the job slots: about 2 s a frame)
uv run --with numpy --with pillow --with scipy --with OpenEXR python blender/join.py --dir out/munch --check --mp4 out/munch.mp4    # --cavy-blur 0.3 is the default
# 4. review pictures and checks
uv run --with numpy --with pillow --with scipy --with OpenEXR python blender/sheets.py --dir out/munch --frames 560,580,600,620,650,680 --compare out/compare.jpg --align out/align.jpg --align-numbers --verify --mp4 out/munch.mp4
```

- `src/passes.js` adds `film.pass(t, mode)`, `film.read()` and `film.state()` to the page. In the plate the cavy
  materials draw no colour and no depth but still cast their shadows; the pile shells are hidden. The depth pass
  is the set without cavies and without the floor (the floor can never be in front of a cavy), as float32
  camera-axis distance, bit for bit, at the render size (twice 1920x1080). Blender's Z pass is the same measure.
- `blender/cavy_lib.py` builds the cavy for both `cavy_still.py` and `cavy_film.py`. `cavy_film.py` builds each
  cavy once and moves it per frame (the fibres are fixed to the body; hop, squash and the chewing wobble are the
  root's transform). Its header lists which parts of the state it honours.
- `blender/family_still.py`: the family (owner, partner, child) as big plush cavies at a breakfast table, with the
  three helpers from `cavy_lib.py` on the table, as one still (family goal, round 2; target in studio-os
  `growth/showcase/family/TARGET.md`). It uses `cavy_lib.py` without changing it. About 75 s on the RTX 4090
  (about 32 s building, 42 s rendering at 256 samples). For trials: `--quick` (960x540, 48 samples, a quarter of
  the fibres), `--nofur`, `--only owner,child`, `--view owner` (one character's head, arms and what it holds),
  `--nohelpers`, `--noprops`; `--el`, `--dist`, `--fov`, `--ty`, `--tz` move the camera.
  `python C:/Users/Meow/oo-ml/gpu_lock.py --who "cavies-film blender" -- "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P blender/family_still.py -- --out out/family.png`
- `blender/join.py`: cavy over set where the cavy is nearer (compared at twice the size, then averaged, so fur
  edges over a prop stay soft), the film's tone mapping and vignette applied to the cavy layer, a share of its
  tilt-shift (below), then the captions on top.
- `--cavy-blur` (0 to 1, default 0.3): the share of the plate's tilt-shift blur radius that the cavies receive.
  The plate (the set with the cavies' shadows) is blurred at full strength by the browser. The cavies sit above the
  sharp band, so at full strength they lose the fine fibres. At 0.3 the fur keeps its fibres and still sits in the
  scene. The cut where a prop hides a cavy uses a matte blurred at the plate's full strength, so a cavy is never
  sharp over a blurred card edge and there is no halo. `--cavy-blur 1` is the first join (the whole cavy layer,
  cut and all, blurred at full strength); `0` leaves the cavies unblurred. `--comp <dir>` writes the joined frames
  somewhere else, to compare settings. `sheets.py --strip` cuts the same full-size box from several pictures.
- Coats: film cavy 0 (teal and lilac) takes the accepted teal coat, cavy 1 (ginger) the accepted ginger, cavy 2
  (lilac and cream) the accepted lavender (lavender on both sides, as accepted; the film's cream side goes).
- What the Blender cavy takes from `film.state()`: place, heading, hop, the pop jump, squash and breathing, the
  chewing wobble (scale and roll), the face (open, happy arcs while eating, hopping or blinking, sleeping arcs) and
  eating: the front paws lift, eased over about six frames, and hold the card being eaten, one at each side of it
  where it goes into the mouth, just under its plane, following its width (the state's `bite`, half the held card's
  width, smoothed over nine frames) and nibbling with the chewing wobble (`cavy_lib.EAT` and `eat_paw`; `--eat
  y=0.375,grip=0.03` tries other values); on the floor otherwise. While a card is in the mouth the "w" lips are
  hidden. The still keeps its own holding pose, `cavy_lib.PAW`. It ignores the
  film's coat colours, the browser cavy's six legs, ear and tuft shapes, and the night lighting (`night` is in the
  state but the Blender light does not change yet).
- Light: the still's soft rig (sun 1.75 with a 26 degree disc, fill and rim area lights, warm sky), with the sun
  turned to the film's sun direction and warmth and the fill and rim turned with the camera. Exposure 1.0 keeps
  the accepted coats. Matching the Blender floor to the browser floor asks for about 1.5, which washes the coats
  out (`join.py --calib` prints it).
- Shadows: the sun's shadow is the browser's (in the plate). The soft contact shadow under each cavy is Blender's,
  from a catcher floor the sun does not light, so nothing is drawn twice.
- The film's tilt-shift blurs everything outside the middle band of the frame (from 36 to 64 percent of its height
  is sharp). The cavies take only a share of it (`--cavy-blur`, above), so their fur stays near the still's.
- Measured on munch (3 cavies about 230 px tall, RTX 4090, 132 frames): browser passes 1.05 s a frame, Blender cavies
  6.4 s a frame at 128 samples (5.8 s in one run, 7.1 s in the other, the second had more fur in view; 10.4 s at 256
  earlier, with no difference you can see at this size), contact 1.7 s, join 2.7 s with `--check` (about 2 s without).
  The 128 sample default was set on 2 Dec 2026.
- `--cavies <dir>` (join.py) reads the Blender frames from somewhere else: used to try a paw pose on one frame.
  `cavy_film.py --frames 380,400` renders only those frames.
- Eating: `feed()` in `src/main.js` aims every eaten card at the Blender cavy's mouth (`MOUTH`, 0.7 forward and
  0.405 up in the cavy body's own frame: the middle of the "w" lips, 0.1 under the nose's middle), through the posed
  body, so the card follows the chewing wobble. The browser cavy's mouth is drawn elsewhere; the Blender one counts.
