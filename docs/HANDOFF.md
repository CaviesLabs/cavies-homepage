# Cavies Studio website: handoff log

Newest first. This file is how the next session, or the owner, learns what happened without reading the whole thread.

No earlier handoff file exists in this repo. Before this file, history is in `git log`, in the "Updated" notes of `studio/docs/portfolio-sources.md`, and in `studio/README.md`.

## How to add an entry
<!-- Keep this note in the file. -->
- Add a new section at the top, under this note, headed `## <Title>: <D Month YYYY>`.
- Fill the five fields below. Write "none" rather than deleting a field.
- Plain English, short sentences. Name files, PR numbers and commit hashes.
- Record decisions the owner made, with the date, and decisions you made without them, labelled as yours.
- Never put secrets, tokens or account ids in an entry.
- One entry per milestone or merged PR. Do not edit old entries; add a new one that corrects them.

---

## "One press": the animatic's pass 4 on Meow's notes, and the Cavies rep in fur as a still, put to Meow: 5 December 2026 (evening)

**What shipped**
- Nothing on the site. Meow and his partner watched the animatic of 5 Dec (`-r3`) and sent notes, 5 Dec: the dinner table and the photo as one split frame; the opening line must name the pain; "done for the day / home for dinner" must prove the benefit ("no more late nights", "no more skipped dinner"); the end card as "We build the systems. You make the calls.", then "Get your time back now" as a highlight, then cavies.studio; the rep as a big cavy in the mark's colours: "good". His words are in studio-os `growth/showcase/TREATMENT-3.md`, "Pass 2".
- The story cut is changed in place by one Opus 5.5 worker (55b346c to 77554cd): 18 shots, 115 beats, 1,976 frames, 65.87 s. New shot `split` (the home at night on the left half, the photo on the right) in place of `home-wait` and `photo`. Captions: `all-night` "Work piling up?" then "Life on hold?"; `call` "It starts with one call."; `done` "No more late nights."; `dinner` "No more skipped dinners."; the photo of `photo-end` "No more photos without you."; the end card as he asked. In `all-night` the clock steps (quarter hours in the first and last hour, hours between), the moon is larger and a patch of window light crosses the floor.
- The Cavies rep is in the Blender family (8ffdf3d, 1dada2b: role `rep`, the mark's coat, a handshake grip and a case grip). One still at the handshake framing.
- Output, in `Cavies Studio/output/showcase-2026-12/`: `one-press-story-animatic-r4.mp4` (137 cues or so, -15.7 LUFS), `-r4-sheet.jpg`, `-r4-changes.jpg`; `one-press-rep-fur-still-r1.jpg`, `-r1-sheet.jpg`. Put to Meow as row 5 of goal 7 (its third round) and row 1 of the rep's look.

**Open**
- Meow's verdict on the animatic and on the rep's still. No fur shot before his yes on both. PR #53 stays a draft.
- For the fur: each half of `split` renders alone with `--half left|right` and its state carries the crop and the place; the join for it is planned in the README and not built. The window light of `all-night` is not in the state's lamps yet, so a fur render would miss it. The plates of `night-desk`, `press-one`, `send-one`, `dinner` and the photo part of `photo-end` are identical to the last pass, so their frames in `out/final-story/` can be used again (the pass 4 frame numbers are 51 lower than pass 3's for the same pictures).
- Small faults left: in `done`, 1532 to 1609, the leaving owner passes partly behind the helpers; in the rep's still the far rim of the owner's glasses stands past the face at that angle; `press-one`, the paw rests on the label (kept for its fur).

**How to verify**
- `showcase/film/README.md`, the pass 4 section: the render, the checks, the halves of the split, the rep's still and the sound, as run.

**Disk**
- The worker removed its scratch and working folders (about 280 MB) and a compare worktree. Kept: `out/final-story/` 2.5 GB, `out/story/` 153 MB, `out/final/` and the rest 3.8 GB. The `-r3` film was deleted from the output folder and its sheets moved to `old-rounds/`. C: 847 GB free.

**Models and what was not verified**
- Fable 5.2 (the seat) wrote the captions and the plan and checked the sheet and the still. Opus 5.5 built both. No agent has watched the film at speed or heard it. The rep is one frame, not a moving shot. The split has not been joined in fur.

## "One press": the story cut in fur not accepted; the reworked cut as an animatic, put to Meow: 5 December 2026

**What shipped**
- Nothing on the site. Meow and his partner watched the story cut in fur. Not accepted, 5 Dec: "the storyline still needs more works or reworks". His nine notes, in his words, and the seat's new plan are in studio-os `growth/showcase/TREATMENT-3.md`.
- The story cut is changed in place to that plan, as an animatic with stand-ins, by one Opus 5.5 worker (9d6824a to 0d752b8): 19 shots, 116 beats, 1,993 frames, 66.43 s. New shots: `home-wait`, `all-night`, `call`, `handshake`, `handover`, `go`, `overnight`. Out: `one-more`, `morning-desk`, `pop-up`, `eat`, `night-desk-2`. The list shots are 4 beats each and the eating is inside them. The corner clock shows on shots 1 to 5 and 18 only. The end card has two lines. The old story cut is at 2b62868. The old 26-shot cut is still the default and its stills are identical.
- Output, in `Cavies Studio/output/showcase-2026-12/`: `one-press-story-animatic-r3.mp4` (with the sound, 137 cues, -15.7 LUFS), `-r3-sheet.jpg`, `-r3-pairs.jpg`, `-r3-new.jpg`. Put to Meow as row 4 of goal 7.

**Open**
- Meow's and his partner's watch of the animatic. No fur before his yes. PR #53 stays a draft.
- The seat's fault list for the next pass, held for his notes: `all-night`, a drawer handle reads as a dash after "work" in the caption, the clock is a blur in the small hours, and the moon and sun are small; `call`, the caption's end over the forearm; `go`, the ginger helper's face hidden; `done`, the small "Overnight runs" screen hidden; `press-one`, the paw rests on the label (kept so its fur can be used again).
- The Cavies rep is a clay stand-in. Its look in fur is new: Meow's yes on the look first, then a `Member` in `blender/family_lib.py`, then one still at the handshake framing.
- Fur after his yes: `home-wait`, `all-night`, `call`, `handshake`, `handover`, `go`, the five list shots, `overnight`, `done`. The worker measured the plates of `night-desk`, `photo`, `press-one`, `send-one`, `dinner` and the photo part of `photo-end` as unchanged (within 1 of 255), so their frames in `out/final-story/` can be used again. `photo` is one frame longer (frame 312 has no fur frame).

**How to verify**
- `showcase/film/README.md`, the story cut's sections: the render, the checks (`check-reach.mjs --cut story`, worst 1.345 against 1.35) and the sound as run.

**Disk**
- The worker removed its scratch (169 MB), a silent film, a duplicate and a wav (87 MB). Kept: `out/final-story/` 2.5 GB (the fur frames of the old story cut, for the kept shots), `out/story/` 153 MB, `out/final/` and the rest 3.8 GB (the old cut, for the clips). C: 878 GB free.

**Models and what was not verified**
- Fable 5.2 (the seat) wrote the plan and checked the three sheets. Opus 5.5 built the animatic. No agent has watched the film at speed or heard it. Motion between the sampled frames, the sound's sync and readability at half size are unchecked.

## "One press": the story cut whole in fur with the sound, put to Meow: 4 December 2026

**What shipped**
- Nothing on the site. The story cut is whole in fur: `Cavies Studio/output/showcase-2026-12/one-press-story-fur-r1.mp4` (17 shots, 1,633 frames, 54.43 s, 1920x1080, Stylin' from 9 s under the house effects, -16.4 LUFS), `-r1-sheet.jpg` (one frame a shot, 18 cells) and `-r1-pairs.jpg` (shots 1 and 16; 2 and 17; 3 and 4). Put to Meow as row 3 of goal 7. No verdict yet.
- Rendered in three groups by three Opus 5.5 workers, about 5 hours 50 minutes of card time: group 1 (shots 1, 2, 5, 7, 17; no code change), group 2 (the five list shots, 14, 15; 6a2cdb1, 09c3036), group 3 with the assembly and the sound (shots 3, 4, 6, 13, 16; 469b99e, 96a2a1d, b316b19).
- Staging changed on the way, the seat's calls: the list shots, each helper stands further back and faces the camera so its whole face is in frame, and the in-tray is off the desk in those five shots only; shot 13, two helpers whole at the right of the card, the paw from the left edge, the caption at the bottom left; shot 16, the three helpers side by side behind the in-tray, the lavender one asleep at the left, the result cards filed into the tray.

**Open**
- Meow's one watch of the film. Only he accepts it. PR #53 stays a draft until then.
- Small faults told to him, left as they are: shot 3 about 290 to 312, a thin gold line of the glasses' arm at the ear; shot 4 from 395, the owner's nose and mouth behind the laptop lid and the envelope across the right lens; shot 7 at 585, the envelope's words upside down as it is lifted; shot 12 about 934 to 943, the ginger helper hides the "Invoices" folder in its hop; shot 13, 947 to 958, the half-shut lid shows before the card arrives, and a lime sliver of the laptop's logo under the card at the press; shot 14 about 1098 to 1104, the owner's glasses over the lid as it closes; shot 16, the teal helper's hops cover the ginger one's ear.
- Each assembly logs one browser "404 Not Found" while the page loads; not traced, every frame is written.
- After the accept: the page and the clips (studio-os `growth/showcase/page/TARGET.md`, `clips/TARGET.md`), which use the old cut's shots in `out/final/`, and the credit line for Stylin' wherever the film is posted (`docs/PROVENANCE.md`).

**How to verify**
- In `showcase/film/`: `python assemble.py --cut story --check` (17 shots, 0 faults), `python assemble.py --check` (the old cut, 0 faults). `python assemble.py --cut story`, then the story sound command in the README, makes the film again from `out/final-story/` in minutes.

**Disk**: `showcase/film/out/final-story/` 2.5 GB (the 1,633 finished frames, no captions on them), `out/story/` 153 MB (the silent film, the film with sound, the mix), `out/final/` and the rest of `out/` 3.8 GB (the old cut, kept for the clips). The workers removed their scratch. In the output folder the animatic's pass 2 film was deleted (34 MB; cc91ab5 renders it again) and its sheets and the trial sheets moved to `old-rounds/`. C: has 915 GB free.

**Models and not verified**: Fable 5.2 (the seat: the film's sheet, the pairs, the fixes sheets, the strips of ten shots), Opus 5.5 (three workers, all of the build and the renders). The workers compared each frame with the one before it and stepped through all 34 cut frames. Nothing was simulated; the renders ran in real time on the card. No agent has watched the film at speed or heard it.

---

## "One press": the fur pipeline for the story cut, and a trial sheet: 4 December 2026

**What shipped**
- Nothing on the site. The fur pipeline takes the story cut (6674e9c to 40ae212): `render_shot.py --cut story` writes finished frames with no captions and no clock to `out/final-story/<shot>/` (scratch in `out/story-work/`); `assemble.py --cut story` checks frames 0 to 1632, has the browser draw the overlay again and lays it on, so a change of wording costs an assembly and no Blender. The old cut is the default of every tool and `out/final/` was not touched.
- Blender side: each helper has a standing height in the state (`ground`, 2.6 on the office desk), used by the contact catcher and the join; `family_film.py` reads the owner's `ears`; `join.py --matte-fill` (story cut only) takes a faint dark fur line off props below the sharp band; the bounce lamp of shot 16 moved past the desk's front edge.
- Staging: shot 13, the ginger helper wholly in frame; shot 6, all three faces clear at the end; shot 7, the teal helper eats the envelope in view.
- The trial: 19 frames in fur at final quality, one or two a shot, in `Cavies Studio/output/showcase-2026-12/one-press-story-fur-trial.jpg` and `-trial-crops.jpg`. Shown to Meow.

**Open**
- The shots in three groups, about 6.5 hours of card time (extrapolated from single frames): group 1, shots 1, 2, 5, 7 and 17; group 2, the five list shots, 14 and 15; group 3, shots 3, 4, 6, 13 and 16. Then `assemble.py --cut story` (its mp4 encode has not run yet) and the sound.
- The seat's fixes from the trial, to go in before their shots render: shot 13, the pressing paw crosses two helpers and the ginger one sits under the card; shot 16, the ginger helper is hidden behind the teal one and the lavender one reads dark violet; the list shots, a helper's face cut at the eye by the left edge.
- Small faults left: shot 3 at 300, a thin gold line of the glasses' arm at the ear; shot 7 at 585, the envelope's words upside down as it is lifted; the paw check flags shots 5 and 13 against the stand-in's mask (nothing shows).
- PR #53 stays a draft until Meow accepts a film.

**How to verify**
- In `showcase/film/`: `python assemble.py --cut story --check` (the frames there so far), `python assemble.py --check` (the old cut: 0 faults), `node check-reach.mjs --cut story` (worst reach 1.345 of 1.35).

**Disk**: `out/final-story/` holds 30 MB (19 frames); it will reach about 3.6 GB. `out/final/` and `out/story/` kept. The worker removed 337 MB of scratch. C: has 917 GB free.

**Models and not verified**: Fable 5.2 (the seat: both trial sheets), Opus 5.5 (one worker, all of the build). Proofs by the worker: the overlay laid at assembly differs from the old path by at most 1 of 255; two old-cut frames rendered again are within 6 of 255 of `out/final/`. Not verified: whole-shot runs and the story cut's encode. Nothing was simulated. No agent has watched the film at speed or heard it.

---

## "One press": the story accepted as the plan; the animatic's pass 2: 4 December 2026

**What shipped**
- Nothing on the site. Meow, 4 Dec, on the story cut's animatic (the entry below): "the story is good now, and the joins are also better, ending line is also good, please proceed with your recommendations and updates, thanks!" The cut, the captions, the clock and the third end line ("Get your evenings back.") are settled.
- Pass 2 of the animatic, the seat's seven staging fixes (8bb66ea to cc91ab5): shot 16, the chair stands empty where the owner sat, the phone and the pile are gone, a small "Overnight runs" screen at the front left, the helpers lit by a warm bounce of the lamp (in the state as the lamp `office desk lamp bounce`), the sleeper's z's over its own head; shot 3, the new enquiry is a teal envelope marked "New enquiry", the same item on top of the pile in shots 4 to 6 and the first thing eaten in shot 7, and the owner slumps further with drooping ears (`ears` in the state); shot 13, no "New proposal" button in frame, the caption at the bottom right; shot 6, each helper pops on its own arc to its own spot; shot 12, the invoice's heading whole; shot 4, the owner's look in the state (`look.at`), the stand-in's eyes follow; shot 2, no pile at the left edge. Same cut: 17 shots, 54.43 s, 1,633 frames.
- Files: `Cavies Studio/output/showcase-2026-12/one-press-story-animatic-r2.mp4`, `-r2-fixes.jpg` (pass 1 beside pass 2), `-r2-sheet.jpg`, `-r2-pairs.jpg`. Shown to Meow.

**Open**
- The fur for the story cut, about 1,650 frames and about six hours of card time (extrapolated from 3 Dec). First the pipeline: joined frames kept without captions and the captions and clock laid on at assembly; the helpers on the office desk (their contact shadows on the desk top, the office light, the bounce lamp); `family_film.py` does not read the owner's `ears` yet. A trial sheet of a few frames before the groups.
- Small faults left in the animatic: shot 13, the ginger helper cut by the left edge; shot 6, the lavender helper's face partly behind the ginger one at the end; shot 16, a warm spot on the desk under the screen, and the screen's stem near the caption at the close end.
- PR #53 stays a draft until Meow accepts a film.

**How to verify**
- In `showcase/film/`: `pnpm dev`, then `http://localhost:5199/?cut=story&t=45`. `node check-reach.mjs --cut story` (777 frames, worst reach 1.328 of 1.35). `python assemble.py --check` (the old cut: 0 faults).

**Disk**: `showcase/film/out/story/` holds 76 MB (pass 2 silent and with sound, the mix, the cues). `out/final/` and the rest of `out/` (3.8 GB) kept for the clips. In the output folder the pass 1 film was deleted (35 MB; aee39b9 renders it again) and its two sheets moved to `old-rounds/`. The worker removed about 117 MB of scratch.

**Models and not verified**: Fable 5.2 (the seat: the fixes sheet, the sheet, the pairs), Opus 5.5 (one worker, all of the build). The old cut's four stills are the same to the pixel before and after. Nothing was simulated; the render took six minutes. Sound unchanged but three landing cues: -16.4 LUFS, measured. No agent has watched the film at speed or heard it.

---

## "One press": the fur film not accepted; a new story cut as an animatic, put to Meow: 4 December 2026

**What shipped**
- Nothing on the site. Verdict on the whole film in fur (the entry below), Meow, 4 Dec, his partner's notes: "it's not coherent"; the joins between the owner's day and the helpers' work are sudden; "clients don't really care about the 'how it works' stuffs"; the lunch break and the breakfast are out of place; "the pictures frames are good though". Meow: "pls think hard about the plot as the director, and replan it and rebuild it". Goal 6 closed; goal 7 is the film as one story (studio-os `growth/showcase/TREATMENT-2.md`, `TARGET.md`, `ROUNDS.md`).
- The story cut as an animatic with the stand-ins and the sound (1ba20c6, aee39b9): 17 shots, 95 beats of Stylin', 54.43 s, 1,633 frames. One evening, lost and given back; one clock in the corner of every shot; the helpers on the owner's own desk in the office set; the work said once as a list of five words; 9:47 PM twice. Chosen by a flag: `?cut=story` on the page, `--cut story` on `render.mjs`, `passes.mjs`, `sound.mjs` and `check-reach.mjs`. Files: `Cavies Studio/output/showcase-2026-12/one-press-story-animatic-r1.mp4`, `-sheet.jpg`, `-pairs.jpg`. Put to Meow as round 1 of goal 7. No verdict yet.
- The old 26-shot cut is the default and unchanged: six stills the same before and after (one differs by one level in 61 pixels in two of three renders of the same code), the old mix bit for bit the same, `python assemble.py --check` 0 faults.

**Open**
- Meow's watch of the animatic, and his word on the third end line ("Get your evenings back." in place of "Get your day back."). No fur is rendered before his yes. PR #53 stays a draft.
- The seat's fault list for the next pass, by how much each hurts the story: shot 16 (the mirror), the "Overnight runs" screen covers the empty chair and the photo, the helpers are dark and the phone is a black slab; shot 3, the new enquiry is a white card on a white pile; shot 13, the "New proposal" button sits under the paw that presses Send; shot 6, the helpers pass through each other in flight; shot 12, a folder covers the invoice's heading; shot 4, the look is a head turn, the eyes do not move; shot 2, a sliver of the pile at the left edge that shot 17 does not have.
- After the accept of the story: the fur (about 1,650 frames, about six hours of card time, extrapolated from 3 Dec), with the captions laid on at assembly. Then the page and the clips, which use the old cut's shots.

**How to verify**
- In `showcase/film/`: `pnpm dev`, then `http://localhost:5199/?cut=story`. `node render.mjs --cut story --stills 2,9,45`. `node check-reach.mjs --cut story` (worst reach 1.328 of 1.35, shot 14).

**Disk**: `showcase/film/out/story/` holds 78 MB (the animatic silent and with sound, the mix, the cue list), kept until the verdict. `out/final/` and the rest of `out/` (3.8 GB, the old cut in fur) kept for the clips. The worker removed about 21 MB of scratch.

**Models and not verified**: Fable 5.2 (the seat: the plan, the sheet, the pairs, 18 frames at half size), Opus 5.5 (one worker, all of the build). Nothing was simulated; the render took about six minutes. Sound: -16.4 LUFS, cue times measured against frame times, the music fades over the last four beats. No agent has watched the film at speed or heard it.

---

## "One press": the whole film in fur with the sound, put to Meow: 3 December 2026

**What shipped**
- Nothing on the site. The film is whole in fur: `Cavies Studio/output/showcase-2026-12/one-press-fur-r1.mp4` (2,713 frames, 90.43 s, 1920x1080, Stylin' from 9 s under the house effects, -16.0 LUFS) and `one-press-fur-r1-sheet.jpg` (one frame a shot, 28 cells). Put to Meow as the round of goal 6 (studio-os `growth/showcase/ROUNDS.md`, row 4). No verdict yet.
- Group C rendered `money`, `wide`, `night` and `end` (550 frames, 7.5 to 10.8 s a frame). `assemble.py` checks that frames 0 to 2712 are each there once in the right shot folder and encodes the silent film (2d449ef); `sound.mjs --launch --bedfile` lays the sound, unchanged.
- Two staging fixes, the seat's calls, told to Meow: the paper plane in `yes` takes off above the fur heads (0314060; frames 1038 to 1047 rendered again); a filed card comes up from behind the helper's head (342676c; `enquiry` 742 to 754 and `inbox` 1470 to 1475, 1505 to 1510 rendered again). Four plain stills in other shots are identical before and after.

**Open**
- Meow's one watch of the film. Only he accepts it. PR #53 stays a draft until then.
- Small faults told to him, left as they are: after each press the paw rests over a word of the next card's small line (`send` 988 to 1010, `won` 1164 to 1184, `report` 1638 to 1653); `everyday`, the caption crosses the ginger helper's feet and the fur trails the room's light by about eight frames; `money` about 1860, a tuft over "INV-0231" at the top of a hop; `end` 2683 to 2688, the ginger helper's tuft under the cavies.studio pill; `yes` 1038, the plane appears at full size; `wide`, the helpers small and close together; `won`, a very faint outline of the helper behind the card; the family faults of group 3's entry.
- After the accept: the page and the clips (studio-os `growth/showcase/page/TARGET.md`, `clips/TARGET.md`), and the credit line for Stylin' wherever the film is posted (`docs/PROVENANCE.md`).

**How to verify**
- In `showcase/film/`: `python assemble.py --help`, then the two sound commands in the README. `python render_shot.py --shot <name> --mp4 x.mp4` remakes a shot's clip from its finished frames.

**Disk**: `showcase/film/out/` holds 3.8 GB, kept until Meow's verdict: `final/` (2,713 PNGs, 3.6 GB; about seven hours of card time to make again), the silent film, the mix and `stylin-from-9s.wav`. The worker removed 247 MB of scratch. In the output folder the 26 per-shot clips, their strips and four fix sheets moved to `fur-shots/`; `one-press-sets-r3.mp4` (47 MB, superseded) deleted.

**Models and not verified**: Fable 5.2 (the seat: the film's sheet, the fixes sheet, three frames at full size, ffprobe and loudness), Opus 5.5 (three workers, groups A to C). Most frames were seen only in strips. Nothing was simulated; the renders took about seven hours of real card time. No agent has watched the film at speed or heard it.

---

## "One press" in fur, group B: yes to the spreadsheet, and the in-tray fix: 3 December 2026

**What shipped**
- Nothing on the site. Rendered in fur: `yes`, `won`, `job`, `everyday`, `inbox`, `report`, `sheet` (737 frames, about 2 hours 25 minutes; 7.5 to 22.6 s a frame). Clips and strips: `one-press-fur-<shot>*` in `Cavies Studio/output/showcase-2026-12/`.
- The `arrive` fault is fixed at its cause (70e8064, `blender/join.py`): a depth tie near a prop goes to the fur only where the prop faces up; on a wall the fur must be 0.07 in front (`--wall-lead`). Seven `arrive` frames rendered again; proof in `one-press-fur-arrive-fix.jpg`. `munch` 620, 655 and 673 come out the same under the old and the new rule. README times for group B (4bfabf1).

**Open**
- Four shots left, 550 frames: `money`, `wide`, `night`, `end`; then the film assembled from `out/final/` with the sound.
- Two staging fixes, the seat's call, for group C: `yes` 1038 to 1044, the paper plane's wing passes through the teal helper's head; `enquiry` 742 to 750 and `inbox` 1470 to 1472 and from 1505, a filed card leaves through the top of a helper's head with the tuft across it (`one-press-fur-groupB-faults.jpg`).
- Small faults left to weigh on the whole film: after the press the paw rests over a word of the next card's subtitle (`won` 1164 to 1184, `report` 1638 to 1653, `send` 988 to about 1010); `won`, a very faint outline of the helper hidden behind the card; `inbox` 1461, the lips' ends above the card in the mouth; `everyday`, the fur trails the wall by about eight frames as the light comes up.

**How to verify**
- `python render_shot.py --shot won --mp4 x.mp4` in `showcase/film/` (it skips finished frames).

**Disk**: `showcase/film/out/final/` holds 2,163 finished PNGs of 22 shots (3.1 GB), kept until the film is assembled. The worker removed about 2.1 GB of scratch.

**Models and not verified**: Fable 5.2 (the seat: all seven strips, the two sheets, one frame at full size), Opus 5.5 (the worker). Most frames were seen only in strips. No agent has watched the film or a clip at speed, or heard it.

---

## "One press" in fur, group A: the pile to Send, eight helper shots: 3 December 2026

**What shipped**
- Nothing on the site. The seat moved to a new thread (studio-os `growth/showcase/SEAT.md`, "The third handover").
- Rendered in fur: `pile`, `press`, `arrive`, `munch`, `enquiry`, `board`, `draft`, `send` (737 frames, 2 hours 5 minutes of wall time; 3.8 to 15.4 s a frame, the helpers' shots are quicker than the 16 s guessed). Clips and strips: `one-press-fur-<shot>*` in `Cavies Studio/output/showcase-2026-12/`.
- Three fixes by the worker: Blender renders an empty corner when nobody is in view, as in `pile` (67a78c8); the join hides fur more than 0.1 under the floor, and with no family member in view the helpers keep their old floor rule for the contact shadow, which ends light saw teeth along card edges (b47112a). README timings (1da090e, 932de7f).
- The new `munch` against the accepted clip: `one-press-fur-munch-vs-r2.jpg`. The seat's read: the same eating, a touch lighter.

**Open**
- 11 shots left, 1,287 frames: group B (`yes`, `won`, `job`, `everyday`, `inbox`, `report`, `sheet`), group C (`money`, `wide`, `night`, `end`), then the film assembled from `out/final/` with the sound.
- A fault to fix in group B: `arrive` 500, 501, 507, 508, a rising helper's nose and lips (a tuft at 507) show through the in-tray's front (`one-press-fur-arrive-faults.jpg`).
- Small faults left, the seat's to weigh on the whole film: `enquiry` 742, 749, 750, a card leaves through the top of the head with the tuft's fibres across it; `send` 988 to about 1010, the paw rests over "Fee" on the Sent card; `press` 433, the paw covers the label one frame before it lands.
- The new contact-shadow rule would change the empty-chair part of `after-lunch` only if it were rendered again. It was not.

**How to verify**
- `python render_shot.py --shot munch --mp4 x.mp4` in `showcase/film/` (it skips finished frames).

**Disk**: `showcase/film/out/final/` holds 1,426 finished PNGs of 15 shots (2.2 GB), kept until the film is assembled. The worker removed 249 MB of scratch.

**Models and not verified**: Fable 5.2 (the seat: all eight strips, the two sheets, two frames at full size), Opus 5.5 (the worker). Most frames were seen only in strips. No agent has watched the film or a clip at speed, or heard it.

---

## "One press" in fur, group 3: the drawing held at the chest, the ball, the glasses, four shots again: 3 December 2026

**What shipped**
- Nothing on the site. The seat's restage: the child holds the drawing at chest height inside the arm's reach, paws on its side edges, lifts it to the chin and lets it sink (9453c39, 79cbff4). The ball is a held prop while a paw has it (e8a8340). In a forward tip the head keeps its face within 35 degrees of the camera, which ends the stretched glasses (666192d). README lines for the `held` pass and `join.py`'s options (66a6432, de6a6bb).
- Rendered again in fur with the clean join: `before-morning`, `after-dinner`, `after-morning` and the bench part of `after-lunch`. Clips and strips replaced in `Cavies Studio/output/showcase-2026-12/`.

**Open**
- The helpers' shots: 19 shots, 2,024 frames, about nine hours of card time, in two groups; then the film assembled from `out/final/` with the sound.
- Small faults left, the seat's to weigh: after-lunch 2034, the ball a dark disc inside the paw's fur for one frame; 2035 to 2043, the feet off the bench's front edge; 2036 to 2041, the far arm of the glasses across the cheek; after-evening 2174 to 2180, the lamp shade over the owner's head.

**How to verify**
- `python render_shot.py --shot before-morning --mp4 x.mp4` in `showcase/film/` (it skips finished frames); `node check-reach.mjs` (passes, 1.328 of 1.35).

**Disk**: `showcase/film/out/final/` holds 689 finished PNGs of seven shots (1.2 GB), kept until the film is assembled. The worker removed 354 MB of scratch.

**Models and not verified**: Fable 5.2 (the seat), Opus 5.5 (the worker). No agent has watched the film or a clip at speed, or heard it. Background jobs stop at two hours; one job per shot.

---

## "One press" in fur, group 2 of 4: the join at held props, the office shots and the bench: 3 December 2026

**What shipped**
- Nothing on the site. The join at held mugs and bowls is clean (a71c271, 3e29a4a): the depth test near a prop uses the fur's surface, a held prop wins a tie against family fur, a new browser pass `held` hides fur inside a vessel, and the contact shadow stays off held vessels. Proof: `one-press-fur-join-fix.jpg`.
- Rendered in fur: `before-lunch`, `before-night`, `after-lunch` (the empty chair and the bench) and `after-evening` (395 frames). Clips and strips: `one-press-fur-<shot>*` in `Cavies Studio/output/showcase-2026-12/`.

**Open**
- The child's drawing still floats: the paws cannot come in front of the paper inside the arm's reach (tried in 1a5f7b9, reverted in c7a3b78). The seat's call.
- The three home shots hold the old ragged edge and need a re-render (294 frames, about two hours).
- Faults listed by the worker: the ball mottled with fibres while held (frames 2011 to 2020); the glasses stretch as the head tips in the throw (2035 to 2041); a foot off the bench (2035 to 2038); the lamp shade over the owner's head in the exit (2174 to 2180).
- The README has no lines yet for the `held` pass and the new `join.py` options.
- Groups 3 and 4: the helpers' shots, then the film assembled with the sound.

**How to verify**
- `python render_shot.py --shot after-evening --mp4 x.mp4` in `showcase/film/` (it skips finished frames).

**Disk**: `showcase/film/out/final/` holds 690 finished PNGs (1.2 GB, seven shots), kept until the film is assembled. The worker removed about 455 MB of scratch.

**Models and not verified**: Fable 5.2 (the seat), Opus 5.5 (the worker). 13 to 18 s a frame for these shots. No agent has watched the film or a clip at speed, or heard it.

---

## "One press" in fur, group 1 of 4: the driver, the photos, the three home shots: 3 December 2026

**What shipped**
- Nothing on the site. Meow, 3 Dec, on poses round 2: "good, please go ahead, i like it". Every look is accepted; the whole film is now being rendered in fur, in four groups.
- Group 1 (8812ab3 to b9a2374): `film.state()` gives each hand a `wave` amount and `family_film.py` no longer guesses a wave; `blender/photo_stills.py` makes the frame's two photos (`public/photo-old.jpg`, `public/photo-new.jpg`; row in `docs/PROVENANCE.md`); `render_shot.py --shot <name>` renders a shot end to end, resumes, and keeps finished frames in `showcase/film/out/final/<shot>/`; `family_film.py --layer both` renders fur and contact in one call.
- Rendered in fur: `before-morning`, `after-dinner`, `after-morning` (294 frames). Clips and strips: `one-press-fur-<shot>*` in `Cavies Studio/output/showcase-2026-12/`.

**Open**
- Groups 2 to 4: the office shots with the owner and the bench; the helpers' shots; then the film assembled with the sound.
- Faults listed by the worker, for the seat: a ragged edge where paw fur meets a held mug or bowl; the child's paws not seen on the drawing; the owner in profile from frame 2423 of `after-morning`.

**How to verify**
- `python render_shot.py --shot after-morning --mp4 x.mp4` in `showcase/film/` (it skips finished frames); `node check-reach.mjs`.

**Disk**: `showcase/film/out/final/` holds 294 finished PNGs (637 MB) and is kept until the film is assembled; EXRs and plates are deleted frame by frame. The worker removed 240 MB of scratch.

**Models and not verified**: Fable 5.2 (the seat), Opus 5.5 (the worker). About 24 s a frame for the home shots. No agent has watched the film or a clip at speed, or heard it.

---

## "One press": sets round 3, five staging fixes in the stand-ins: 3 December 2026

**What shipped**
- Nothing on the site. Five fixes the seat owed from its read of poses round 2, all in the stand-ins' movement (ee1d103, 963d3da, 652916b, b1769e4, b6039a3, a8e3f60): the paws on Send and the sign-off come from below again, so the card's heading stays readable; the owner keeps its face at breakfast (the body turns 0.06 rad, the look does the rest); the throw is with the paw on the camera's side and the ball never crosses the face; the desk lamp sits further left in every office shot, off the owner's face in the wave; the owner leaves by turning on the chair and leaping toward the door.

**Open**
- Meow's verdict on poses round 2 is still open; these fixes are not yet rendered in fur.
- `family_film.py` reads a high, empty paw as a wave (open palm, head half-turned), so the owner's paw does that for about five frames after the throw's release. The state should say "wave" outright.
- The exit's last frames: the owner's head passes behind the lamp, and the turn peaks at about 12 degrees a frame. To judge in fur.

**How to verify**
- `node render.mjs --stills 32.77,54.4,81.33,67.6,71.53,72.6` and `node check-reach.mjs` in `showcase/film/` (the reach check passes; the furthest hand is 1.328 of 1.35).

**Disk**: the worker cleared 142 MB from `showcase/film/out/`. In the output folder the seat deleted `one-press-sets-r2.mp4` (replaced by `one-press-sets-r3.mp4`) and filed round 2's sheets in `old-rounds/`.

**Models and not verified**: Fable 5.2 (the seat), Opus 5.5 (the worker). Single frames of the clay stand-ins only. No agent has watched the film at speed or heard it.

---

## "One press": the family in fur in the film's own frames, poses round 2 put to Meow: 3 December 2026

**What shipped**
- Nothing on the site. Meow, 2 Dec: "puppy: accept / poses: go ahead, thanks! / sets: good, thanks!".
- Sets round 2 in three.js (39de421, 8ce14f5, a2f38a2, 00d1b42, 277f6a6): the wave and the throw as whole-body moves; a floor lamp in place of the pendant; the stand-ins at the Blender bodies' sizes; `check-reach.mjs` keeps every hand inside the Blender arm's reach (1.35 from the shoulder's root).
- Blender (a436426, 68beadb, 86c86ad, 80af953, 8d7e51e, cf75ff7, 1788d22, f4bb006): `blender/family_film.py` draws everything with fur in one scene from `film.state()`, in the set's own light, lamps and night included; `join.py` lays contact shadows on up-facing surfaces only; the press paw in fine fur.
- Made: 11 joined film frames (`family-poses-r2-*`) and three clips in fur (`one-press-breakfast-r1.mp4`, `one-press-wave-r1.mp4`, `one-press-throw-r1.mp4`), in `Cavies Studio/output/showcase-2026-12/`.

**Open**
- Meow's verdict on poses round 2 (round 2 of 3).
- Owed in three.js: the paws on Send and the sign-off come from below again (from the top they cover the card's heading); the owner turns less at breakfast so its face stays; the ball's arc clear of the owner's face; the lamp shade off the owner's face in the wave.
- Then every shot in fur: about 25 s a frame for family shots, about 4 hours of GPU for the 600 family frames (extrapolated from three clips).

**How to verify**
- The README's Blender section: `passes.mjs` for a shot, `family_film.py` under the GPU lock, then `join.py`; `node check-reach.mjs` in `showcase/film/`.

**Disk**: the workers cleared `showcase/film/out/` (16 GB of plates, EXRs and frames) and their scratch. In the output folder the seat moved 32 old sheets to `old-rounds/` and deleted seven superseded renders (154 MB), on Meow's word.

**Models and not verified**: Fable 5.2 (the seat), Opus 5.5 (both workers). No agent has watched the film or any clip at speed, or heard it. The stills other than breakfast and the bench were joined before the contact-shadow fix.

---

## "One press": the real sets, the family library, the puppy and the poses, all put to Meow: 2 December 2026

**What shipped**
- Nothing on the site. Meow, 2 Dec: "family still - accept, thanks. animatic pass 2 - good now, btw the 'new proposal' should be centered in the button". The cut (26 shots, 90.43 s) is now the plan; the family's look is accepted.
- Sets round 1 in three.js (66ac117, b782100, 6a2b8e7, e5d6494, be41376): the real home, office and bench; the label centred on the button; every press a paw from the frame edge; stand-ins sized from the Blender family; `film.state()` gains `family` and `light`; the stand-ins are treated in plate, depth and mask as the helpers are. The contract is the README section "The family's state".
- Blender (61bb853, c5cc852, 6141b15): `blender/family_lib.py` builds each member once and poses it by parameters (the accepted still comes out 0.464 of 255 from the original); the puppy (`puppy_still.py`), round 1; nine poses (`family_poses.py`), round 1.

**Open**
- Meow's verdict on three sheets in `Cavies Studio/output/showcase-2026-12/`: `one-press-sets-r1*`, `puppy-blender-r1*`, `family-poses-r1*`. The seat's read: the wave and the throw do not read, and the press paw's fur is coarse close up.
- To settle before a shot is rendered: the arm's reach (the contract says 1.12 from the shoulder's surface, the library clamps at 1.25 from its root) and the puppy stand-in's size (longer than the Blender puppy).
- Then `family_film.py`: read the state, render one breakfast shot, join it to the set, and put the clip to Meow.

**How to verify**
- `node render.mjs --stills 3,14,74` in `showcase/film/`; the Blender stills by the commands in the README's Blender section (under the GPU lock).

**Disk**: the workers removed about 340 MB of scratch from `showcase/film/out/` and their temporary folders. Left: an empty folder `C:/out/fam` (a Blender path slip; the removal check refuses it). Kept: the 16 handback files in the output folder.

**Models and not verified**: Fable 5.2 (the seat), Opus 5.5 (both workers). No agent has watched the film at speed or heard it. The join of the Blender family with the three.js sets has not been tried. Timings: all three at the table about 23 s a frame at 128 samples, the owner alone about 11 s, the puppy about 6 s.

---

## "One press": animatic pass 2 and the family still round 2, both put to Meow: 2 December 2026

**What shipped**
- Nothing on the site. Meow agreed the seat's comments on pass 1 of each and asked for round 2 of both.
- Animatic pass 2 (ca1647e, 05ab356, 5cb032b, 2f63082): 26 shots, 90.43 s, 2,713 frames, every cut on the beat. The evening is two shots (`after-evening`, `after-dinner`), the lunch break is uneven (2 beats on the empty chair, 5 outside), `end` opens close on the photo frame, the opening caption sits on clear wall, one paw does every press, `sound.mjs` pads the mix to the picture's length (no `-shortest`). Munch is still frames 553 to 689.
- The family's look, round 2 (b655996, fac9899): `blender/family_still.py` with the muzzle and cheeks in the body's shape, one-piece arms, a real knit scarf, a dressed table framed tight; new trial flags `--view`, `--only`, `--nohelpers`, `--noprops`. `cavy_film.py`'s usage line no longer names a frame range (ae59587).

**Open**
- Meow's verdict on both (files `one-press-animatic-r2*` and `family-blender-r2*` in `Cavies Studio/output/showcase-2026-12/`). The family goal is at round 2 of 3.
- Then: the puppy's look, the real sets, and the family in motion (arms and poses), none started.

**How to verify**
- `node render.mjs --stills 66.6,71.4,74.1,85.5` in `showcase/film/` (empty chair, the wave, the dinner, the photo); the family still by the command in the README's Blender section.

**Disk:** both workers removed their scratch and `showcase/film/out/`. Added to `output/showcase-2026-12/`: about 55 MB. Models: Fable 5.2 directed; Opus 5.5 built both. Simulated or waited: nothing waited on. Not verified: the animatic watched at speed or heard by anyone; `cavy_still.py` was not rendered again this round (its library file is byte-identical).

---

## "One press": the new cut as an animatic (the owner's day); the family as big cavies, first still: 2 December 2026

**What shipped**
- Nothing on the site. Meow, 2 Dec: the family are big cavies ("yep let's go with A"), "shot list - agree", and a third line on the end card (the seat chose "Get your day back.").
- The new cut, rough, in the film's own code (60051d3, 2b0c569, 8e471f3, 2f81684, 83a6c84): 25 shots, 88.17 s, every cut on a beat of Stylin' (105.0 bpm measured; the grid is in `showcase/film/src/shots.js`). New: `src/family.js` (clay stand-ins for the owner, partner, child and puppy), `src/day.js` and `src/tex3.js` (the owner's desk, the home table, the bench outside, clock, phone, photo frame), scenes in place of the three type cards, the paw on the button, `sound.mjs` cues for the new shot names. Files: `one-press-animatic-r1.mp4`, `-sheet.jpg`, `-pairs.jpg` in `Cavies Studio/output/showcase-2026-12/`.
- The family's look, round 1 (65afe25): `showcase/film/blender/family_still.py`, an upright body with the helpers' fur at 2.2 times the scale; `cavy_lib.py` untouched. Files: `family-blender-r1*.png/jpg`.

**Open**
- Meow's verdict on both. The seat's own notes for the next pass are in studio-os `growth/showcase/SEAT.md`.
- The munch shot is now frames 553 to 689 (137 frames). The usage line in `blender/cavy_film.py` still says 333 to 465. The Blender passes were not run on the new cut.

**How to verify**
- `pnpm dev` in `showcase/film/`, `?t=` to jump; `node render.mjs --stills 2,4.8,7,68.8,71.5,80.6` for the before and after pairs.

**Disk:** both workers removed their scratch and `showcase/film/out/`. Added to `output/showcase-2026-12/`: 52 MB (the animatic, its sheets, the family pictures). Models: Fable 5.2 directed; Opus 5.5 built the animatic and the family still. Simulated or waited: nothing waited on (the render ran at 0.17 s a frame). Not verified: the animatic watched at speed or heard by anyone; the gate on these commits until this push.

---

## "One press": the munch shot and the music accepted; the story is being reworked: 2 December 2026

**What shipped**
- Nothing on the site. Meow, 2 Dec: "munch shot - good now" (goal 5 accepted at round 2) and "i like stylin'. let's lock it in" (goal 4 accepted). The track's licence and credit line are in `docs/PROVENANCE.md`.
- No code changed since the last entry.

**Open**
- The film's target has changed (goal 6): one day shown twice, before and after, with the owner and family as characters and scenes in place of the three type-only cards. Treatment, shot list and the family's three directions: studio-os `growth/showcase/TREATMENT.md`. Waiting for Meow's yes to the shot list and his pick of the family's look. Nothing is built before it; the whole-film Blender render waits for the new cut.

**How to verify**
- Nothing new to run.

**Disk:** removed the rejected music (ACE-Step takes and stems, 0.95 GB; four films of rounds 5 and 6; the two films and seven tracks not picked, about 0.3 GB). `output/showcase-2026-12/` is now 140 MB. Models: Fable 5.2 directed; a Haiku reader found references; ChatGPT's image tool made three roughs. Not verified: the film watched at speed or heard by an agent.

---

## "One press": munch shot round 2 (paper to the mouth, paws that hold it); music laid under the film: 2 December 2026

**What shipped**
- Nothing on the site. Meow on round 1 (2 Dec): "cavy fur and legs look better now but agree the eating paws look a bit weak"; "the paper is going into their nose instead of mouth".
- Round 2 (b9131f2, 962c98c): `feed()` in `showcase/film/src/main.js` aims every eaten card at the Blender cavy's mouth through the posed body, and the state carries the held card's width (`bite`); `blender/cavy_lib.py` and `cavy_film.py` put a paw at each side of the card, following its width, and hide the lips while a card is in the mouth. The still and `PAW` are unchanged. Files: `one-press-munch-blender-r2.mp4`, `one-press-munch-r2-eat.jpg`, `one-press-munch-r2-compare.jpg` in `Cavies Studio/output/showcase-2026-12/`.
- Music: Meow shortlisted tracks 1 (Stylin'), 7 and 8. Each is laid under the old picture with `sound.mjs --launch`: `one-press-r7-*.mp4` (no code change; Stylin' cut to start at 9 s).

**Open**
- Meow's verdict on round 2 and his pick of the track. Meow and his partner want the film to show what the owner gets (time, family), not only what the system does: a new target, being agreed in the seat's thread; the whole-film Blender render waits for the new cut.
- For the whole film: the enquiry shot's email is wider than the paws' spread; the sheet shot's number tape keeps its own aim; `sheets.py --align-numbers` needs a `nofur/` render.

**How to verify**
- The four steps in `showcase/film/README.md`, then `sheets.py --verify` (132 of 132 frames; centroid offset mean 8.25 px, max 9.5).

**Disk:** the worker removed its 6.3 GB in `showcase/film/out/`. Added to `output/showcase-2026-12/`: three films with music, 105 MB (the two not picked go when Meow picks). Models: Fable 5.2 directed; Opus 5.5 made round 2. Simulated or waited: nothing. Not verified: the clip watched at speed by anyone; any sound heard by a person; the other eating shots with the new card aim.

---

## "One press": the Blender cavies joined into one shot ('munch'), put to Meow: 2 December 2026

**What shipped**
- Nothing on the site. Meow accepted the cavy still (goal 3, round 3, 2 Dec: "yep, looks good now").
- The pipeline that puts those cavies in the film, proved on the 'munch' shot (132 frames, 4.4 s): `showcase/film/passes.mjs` and `src/passes.js` (the set without cavies, depth, captions, mask, state), `blender/cavy_lib.py` and `blender/cavy_film.py` (the cavies alone with depth, 128 samples), `blender/join.py` (join by depth, tone mapping, a 0.3 share of the tilt-shift for the cavies, captions, encode), `blender/sheets.py` (sheets and checks). Commands: `showcase/film/README.md`, "The Blender cavies in the film".
- For Meow, in `Cavies Studio/output/showcase-2026-12/`: `one-press-munch-blender.mp4`, `one-press-munch-compare.jpg`, `one-press-munch-fur.jpg`, `one-press-munch-align.jpg` (goal 5, round 1 of 3; target and log in studio-os `growth/showcase/`).

**Open**
- Meow's verdict on the shot, and his pick of a music track. Known weak point: the eating paws sit under the mouth and do not grip the paper.
- After his yes: the whole film in Blender (about 3 to 4 hours of GPU at 128 samples, extrapolated from 6.4 s a frame over 1,746 frames), the night shot's light, the wide and end shots, the cut moved to the beat. The browser cavy in `src/cavy.js` still has six legs (it is only a mask now).
- Draft PR #53 stays a draft. No provenance rows yet: nothing is picked or shipped.

**How to verify**
- The four steps in `showcase/film/README.md`; `sheets.py --verify` prints the alignment numbers (with fur: centroid offset mean 7.2 px, max 9.6 px over 385 cavy-frames; captions within 2 of 255 of the film's).

**Disk:** the worker removed its 7.2 GB of passes and EXRs from `showcase/film/out/` (a change to the shot means rendering it again, about 25 minutes). Left: `output/showcase-2026-12/` about 220 MB, `C:/Users/Meow/ai/outputs/cavies-film/music` 0.96 GB (until Meow picks), worktree `node_modules` about 150 MB. Models: Fable 5.2 directed (two seats); Opus 5.5 built the pipeline; Sonnet 5.5 made the sharper join and the eating pose. Simulated or waited: nothing waited on. Not verified: the clip watched at speed by anyone (checks were 30 stills, the sheets, and two frame pairs measured for flicker); any sound heard by a person. The still was rendered again after `cavy_lib.py` changed and matches the accepted one (mean difference 0.03 of 255).

---

## "One press": fur placed fibre by fibre and accepted; legs and eyes fixed (round 3); music search: 1 December 2026

**What shipped**
- Nothing on the site. Meow on the first Blender still (1 Dec): "it's getting there, about 40% ... finer, fluffier". On the two cosy beds: "still not great, i think it needs to have a 'launch video' vibe", closest to the Claude Design film.
- `showcase/film/blender/cavy_still.py` rewritten: the fur is no longer Blender particle hair (it only grows straight out) but about 1.4 million fibres a cavy placed in code, flowing away from the nose, in clumps, with patch colours by fibre, a crest, and fuzz on ears and paws. About 40 s a still. Sheets for Meow: `Cavies Studio/output/showcase-2026-12/cavies-blender-r2-vs-concept.jpg` and `cavies-blender-r2-close-vs-concept.jpg` (goal 3, round 2 of 3).
- Meow on round 2: "yep the fur looks decent now"; the smiling eyes "look unattached"; each cavy had six legs. Round 3 (same file): four legs (front feet on the floor, or lifted to hold the paper; hind feet behind), closed eyes as a soft seam lying in the fur, smaller open eyes. Sheets: `cavies-blender-r3-vs-concept.jpg`, `cavies-blender-r3-close.jpg`.
- `sound/moods.json`: two launch moods (104 bpm G major, 120 bpm D major), written from the measured Claude Design soundtrack. `sound.mjs --launch` mixes a beat-led bed. Films for his ear: `one-press-r6-launch-104.mp4`, `one-press-r6-launch-120.mp4` (goal 4, round 1 of 3). Meow: "both aren't super great"; he asked for open-licence recorded tracks instead. A Sonnet agent searched and measured; its shortlist is in `output/showcase-2026-12/music-candidates/`.

**Open**
- Meow's verdict on round 3 (the last round of goal 3) and his pick of a track. A yes to the still starts the composited shot (plan in studio-os `growth/showcase/SEAT.md`). The browser cavy in `src/cavy.js` still has six legs.
- Agreed by Meow, not done: move the cut to the picked track's beat grid at the re-render; the interactive film on the site and the short clips (draft targets in studio-os `growth/showcase/page/` and `clips/`, waiting for his yes).
- Draft PR #53 stays a draft. No provenance rows yet: nothing is picked or shipped; prompts and seeds are in `sound/moods.json`.

**How to verify**
- `python C:/Users/Meow/oo-ml/gpu_lock.py --who "cavies-film blender" -- "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P showcase/film/blender/cavy_still.py -- --out <file.png> [--only teal --camx -1.75 --dist 4.4]`.

**Disk:** removed the raw takes and stems of the two rejected cosy moods (about 0.75 GB), the test renders and the downloaded reference videos. Left: `C:/Users/Meow/ai/outputs/cavies-film/music` 0.96 GB (four launch takes, until Meow picks), `output/showcase-2026-12/` 214 MB, worktree `node_modules` about 150 MB. Models: Fable 5.2 directed and built; ACE-Step 1.5 made the beds. Not verified: any sound heard by a person; the film watched at speed.

---

## "One press": real-hair cavies in Blender (first still), two new music beds; the seat handed over: 1 December 2026

**What shipped**
- Nothing on the site. Meow (1 Dec): "agree with 1. for real hair in blender go ahead"; "let's try to replace the music bed itself, the humming is quite painful still".
- `showcase/film/blender/cavy_still.py`: the film's cavy shape with real particle hair in Blender 5.2 (Cycles), coat patches as separate hair systems, plush ears, a tuft, modelled eyes, nose, mouth and paws. One still, `Cavies Studio/output/showcase-2026-12/cavies-blender-r1.png`, to judge against `concepts/a-plush.png` (goal 3, round 1).
- Two beds made for the film with ACE-Step 1.5 (MIT), prompts and seeds in `showcase/film/sound/moods.json`, written to have no held notes; cut to 77 and 87 s and laid under the picture with `sound.mjs --bedfile`: `one-press-r5-guitar.mp4` and `one-press-r5-musicbox.mp4`. Measured: their steadiest tones are 4 to 13 dB below the old bed's hum.
- The seat moved to a fresh thread with `growth/showcase/SEAT.md` (studio repo) as its brief.

**Open**
- Meow's verdict on the Blender still and his pick of the bed. If the still is a yes: the film's cavies re-rendered in Blender and joined to the browser frames by depth (plan in `SEAT.md`).
- His link to someone else's artifact could not be opened here; he was asked for a description or screenshots.
- Draft PR #53 stays a draft.

**How to verify**
- `python C:/Users/Meow/oo-ml/gpu_lock.py --who "cavies-film blender" -- "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P showcase/film/blender/cavy_still.py -- --out <file.png> --quick`.

**Disk:** worktree `cavies-homepage-wt-film` kept (`node_modules` about 150 MB); `C:\Users\Meow\ai\outputs\cavies-film\music` about 0.5 GB (raw takes and stems of four takes; kept until Meow picks a bed); outputs about 175 MB in `output/showcase-2026-12/`. Models: Fable 5.2 directed and built; ACE-Step 1.5 made the beds. Not verified: any sound heard by a person; the film watched at speed.

---

## "One press": the fur stopped after three rounds; the hum taken out of the mix: 1 December 2026

**What shipped**
- Nothing on the site. Meow on round 3 of goal 2 (1 Dec): "i like warm version"; "the background huum/humm(?) is quite hurtful to the ears"; "the fur is still not great. Cant we achieve what's shown in a-plush.png concept?"
- The hum, measured: the bed `cosy-92/take0` holds a pad note at about 196 Hz and 250 Hz for 90% of its length, and the first warm mix lifted the low end under it. `sound.mjs --cosy --notch 196,250` takes those two notes out of the bed, drops the low lift and turns the bed down 3 dB. In the new mix the 120 to 250 Hz band is 7.7 dB lower and those notes are no longer among its steady tones. Output: `Cavies Studio/output/showcase-2026-12/one-press-r4-warm.mp4` (replaced).
- The fur: three rounds on goal 2 with no accept, so the work on it has stopped (Art rounds) and Meow has the choices in the thread: real hair rendered in Blender and composited in (recommended, starting with one still against `concepts/a-plush.png`), picture-tool cut-outs as sprites, the camera kept further back, or the smooth toy of concept D.

**Open**
- Meow's choice for the fur. Everything else in the picture is accepted in his words ("rest looks good to me", 1 Dec); the warm mix needs his ear on the hum.
- Then the cavies.studio page and the short cuts. Draft PR #53 stays a draft.

**How to verify**
- `cd showcase/film && node sound.mjs --video <picture.mp4> --bed cosy-92/take0 --cosy --notch 196,250 --out out/x.mp4`.

**Disk:** worktree `cavies-homepage-wt-film` kept (`node_modules` about 150 MB); outputs about 105 MB in `output/showcase-2026-12/`; the slower-bed version and scratch wavs removed. Models: Fable 5.2. Not verified: the mix heard by a person; the film watched at speed.

---

## "One press", goal 2 round 3: velvet-pile cavies and a warmer mix, waiting for Meow: 1 December 2026

**What shipped**
- Nothing on the site. Meow on round 2 of goal 2 (1 Dec): "the fur still looks too spiky, it's not very plushy" up close; the cosy bed "is quiet close, i think it needs to be even cosier"; "rest looks good to me". Then, between a slower bed and a warmer mix: "warmer mix".
- Fur, a change of method (spiky failed twice): `src/cavy.js` now draws a velvet pile (40 shells, fibres about 150 to the unit, blunt, nearly straight out) with a sheen, plush ears and tuft, and a modelled nose and mouth on top of the pile. `PAGE=char.html` with `--q "&zoom=1"` draws the close-up.
- Sound: `sound.mjs --cosy` softens the bed's top end, lifts its low end and turns the sharp effects down.
- Output in `Cavies Studio/output/showcase-2026-12/`: `one-press-r4-warm.mp4` (bed `cosy-92/take0`, warm mix; Meow's pick of direction), `one-press-r4-warm-slower.mp4` (bed `cosy-76/take0`, same mix), `one-press-r4-silent.mp4`, `one-press-r4-sheet.jpg`, `cavies-r4-closeup.png`, `one-press-r4-warm.cues.json`.

**Open**
- Meow's verdict on the fur and the mix. This is round 3 of 3 on goal 2: if the fur is still not accepted, the work stops for one message with the choices (Art rounds).
- Then the cavies.studio page and the short cuts. Draft PR #53 stays a draft until a round is accepted.

**How to verify**
- `cd showcase/film && pnpm install && node render.mjs --page char.html --q "&zoom=1" --stills 0`; `bash sheet.sh 13.6 34.0 50.6 71.2`.

**Disk:** worktree `cavies-homepage-wt-film` kept while rounds run (`node_modules` about 150 MB); outputs about 140 MB in `output/showcase-2026-12/`; round 3's three films removed (its sheet is kept). Models: Fable 5.2 directed and built. Not verified: the film or its sound heard or watched at speed by a person; a phone.

---

## "One press", goal 2 round 2: plush cavies, the Won sequence, a sign-off, first sound: 1 December 2026

**What shipped**
- Nothing on the site. Meow on the round 3 draft (1 Dec): fur concept A (plush); the pace "looks good"; show the "client says yes, you press Won" moment in more detail; the end line should say "boring"; the report beat should read as consulting work with a sign-off.
- In `showcase/film/`: plush details from concept A (tuft, bigger ears, pink paws); a `won` shot (the reply lands, a Won card, the press, confetti, the tile moves to Won) and chips that tick in the job shot; the report is an assessment report that the person signs off; the end card reads "We build the systems that do the boring work. You make the calls."; 20 shots, 72.6 s.
- First sound: `sound.mjs` lays a house-library bed and 138 effect cues under a rendered picture, timed from `src/shots.js`, at -16 LUFS. Two versions for Meow's ear: `one-press-r3-playful.mp4` (bed `playful-104/take0`) and `one-press-r3-cosy.mp4` (bed `cosy-92/take0`); the cue list is `one-press-r3-playful.cues.json`. All in `Cavies Studio/output/showcase-2026-12/`.
- Sound provenance: beds by ACE-Step 1.5 (MIT), effects by Stable Audio 3 small-SFX (Stability Community License), all from `studio-os/design/library`, picked or kept by Meow on 8 and 9 Nov 2026. The mix is accepted by nobody yet: no agent can hear it, and the music is Meow's to accept.

**Open**
- Meow's verdict on the picture, his pick of the bed, and whether the effects sit right. Then the cavies.studio page and the short cuts.
- A sound-model check of 1 Dec found nothing to switch to; MMAudio (sound that follows a silent video) is worth a trial once its licence is settled. The pitch wording and the words dropped are in the studio repo, `growth/showcase/PITCH.md`.
- Draft PR #53 stays a draft until a round is accepted.

**How to verify**
- `cd showcase/film && pnpm install && bash sheet.sh 33.4 38.9 50.6 70.6`; `node sound.mjs --video <picture.mp4> --bed cosy-92/take0 --out out/x.mp4`.

**Disk:** worktree `cavies-homepage-wt-film` kept while rounds run (`node_modules` about 150 MB); outputs about 135 MB in `output/showcase-2026-12/` (rounds 1 to 3, two sound versions, four concepts); the draft and work-in-progress files of round 3 removed. Models: Fable 5.2 directed and built; a Haiku 5.5 reader did the sound-model check; ChatGPT's image tool made the four concepts. Not verified: the film or its sound heard or watched at speed by a person; a phone.

---

## "One press", goal 2 round 1: fur, eating, everyday work; waiting for Meow: 1 December 2026

**What shipped**
- Nothing on the site. Meow on round 2 (1 Dec): slightly too fast now; make the cavies fluffy and happy; they should eat the work ("nom nom"); show everyday work too (documents and emails, reports, spreadsheets, invoices). The target changed, so the round log starts goal 2.
- In `showcase/film/`: fur as shells (`src/cavy.js`), happy arch eyes, a `feed()` that slides paper into a cavy's mouth (`src/main.js`), four new stations in a second row (`src/tex2.js` holds their textures), stations drawn only in their own shots and the closing wide shot, 19 shots (`src/shots.js`), 66.9 seconds. Picture only.
- Four concept pictures from ChatGPT's image tool for Meow's pick of the fur (plush, long fluffy, felt, smooth toy): `Cavies Studio/output/showcase-2026-12/concepts/`, each with its brief and sidecar. The film's fur is short plush as a stand-in until he picks.
- Output: `output/showcase-2026-12/one-press-r3-draft.mp4`, `cavies-r3-wip.png`. Round log and target: studio repo `growth/showcase/`.

**Open**
- Meow's pick of the concept (A to D), his verdict on the draft, and his pick of the one-line pitch. Then sound, the page and the short cuts.
- Known in the draft: the two cavies in the send shot are cut by the right edge.
- Draft PR #53 stays a draft until a round is accepted.

**How to verify**
- `cd showcase/film && pnpm install && bash sheet.sh 13.6 39.5 44.4 47.6` (the eating and three everyday beats); `PAGE=char.html bash sheet.sh 0` (the cavies alone).

**Disk:** worktree `cavies-homepage-wt-film` kept while rounds run (`node_modules` about 150 MB); outputs 66 MB in `output/showcase-2026-12/` (three films, sheets, four concepts at 2 MB each). Models: Fable 5.2 directed and built; ChatGPT's image tool made the four concepts (provenance in their sidecars). Not verified: the film watched at speed by a person; any sound; a phone.

---

## "One press", round 2: new cavies and a faster cut, waiting for Meow: 1 December 2026

**What shipped**
- Nothing on the site. Round 1 was rejected by Meow (1 Dec): the cavies "look like rats", the film "feels a bit slow", and no dizzy moves. He liked the idea.
- Round 2 in `showcase/film/`: the cavy rebuilt as a guinea pig (`src/cavy.js`: a chubby loaf, blunt face, low petal ears, the mark's teal and lilac split; two more coats) and the film recut like a launch film (`src/shots.js`: 14 shots, hard cuts, one slow push per shot, three type cards, words arriving one at a time). 36 seconds, down from 57. Picture only.
- Output: `Cavies Studio/output/showcase-2026-12/one-press-r2.mp4`, `one-press-r2-sheet.jpg`, `cavies-r2.png`. Round log: studio repo `growth/showcase/ROUNDS.md` (2 of 3).
- Decisions, mine as director: cuts in place of the long tracking take; captions move to the top left where the action needs the bottom; the "Won" press became a card line ("You press Won.").

**Open**
- Meow's verdict on round 2 and his pick of the one-line pitch. Then sound, the cavies.studio page and the short cuts.
- Draft PR #53 stays a draft until a round is accepted.

**How to verify**
- `cd showcase/film && pnpm install && bash sheet.sh 1.6 8.9 15.6 23.6 33` writes `out/sheet-1.jpg`, `sheet-2.jpg`; `PAGE=char.html bash sheet.sh 0` draws the cavies alone.

**Disk:** worktree `cavies-homepage-wt-film` kept while rounds run (`node_modules` about 150 MB); four reference videos (14 MB) in the session scratchpad only; outputs 29 MB in `output/showcase-2026-12/`. Models: Fable 5.2 directed and built. Not verified: the film watched at speed by a person; any sound; playback on a phone.

---

## "One press", the automation film: round 1 made, waiting for Meow: 1 December 2026

**What shipped**
- Nothing on the site. A new folder `showcase/film/` (its own pnpm package; `studio/` does not read it) holds a 57 second film drawn in three.js and rendered frame by frame: a made-up firm, one enquiry, one press, and three cavies doing the numbering, filing, drafting, job set-up and overnight runs. Branch `showcase/automation-film`, draft PR.
- Round 1 (picture only, no sound): `Cavies Studio/output/showcase-2026-12/one-press-r1.mp4` and `one-press-r1-sheet.jpg`. Target, pitch drafts and round log: studio repo `growth/showcase/` (`TARGET.md`, `PITCH.md`, `ROUNDS.md`).
- Decisions, mine as director (Meow, 1 Dec: "approved all, you are the director"): the made-up firm and names; the end line "We build the systems that do your paperwork."; code-built props, no model files, no generated pictures.

**Open**
- Meow's verdict on round 1 and his pick of the one-line pitch. Then sound, the closing shot, the cavies.studio page and the short cuts.
- The PR stays a draft until a round is accepted.

**How to verify**
- `cd showcase/film && pnpm install && node render.mjs --stills 9,20.9,41` writes three stills; `pnpm dev` plays it at http://localhost:5199.

**Disk:** worktree `cavies-homepage-wt-film` with `showcase/film/node_modules` (about 150 MB), kept while rounds run; render scratch removed; the film and its sheet (18 MB) in `output/showcase-2026-12/`. Models: Fable 5.2 directed and built; two Haiku 5.5 readers gathered the facts. Not verified: the film watched at speed by a person; any sound; playback on a phone.

---

## Video ranges answered from the Cache API: PR #52 merged and live: 28 November 2026

**What shipped**
- The ranges of the previous entry cost 7 to 110 ms of Worker CPU (median 32 ms) against the Free plan's 10 ms, rising with where the range starts. PR #52 merged as `c4a4f60` (head `02f61ed`): a video request asks `caches.default` first, which cuts a range natively (Cloudflare, Workers Cache API and "Range request behavior"); a miss cuts the bytes as before and `ctx.waitUntil` puts the whole file in the cache. Key: path plus the Worker version id (a new `version_metadata` binding in the configs), so a deploy never serves the old file. Only plain ranges reach the cache; `If-Range` is kept when the copy's strong ETag is the validator; the cache's `416` is made like the slicer's. No other service was enabled. Details in `studio/docs/cloudflare-workers.md`, "Video byte ranges".
- Deployed: production `8245fb88-4245-46f4-a8f3-73eff53dbe02` at 21:21 UTC on 27 Nov (04:22 on 28 Nov by this PC's clock), `ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`, after `gate.py run --full` on `c4a4f60` (all `same` as the passes on `02f61ed`, its tree). Previous version `35987eaf-5310-433e-899d-5f4cd924329e`.
- CPU on production (`wrangler tail`): before 7 to 110 ms, median 32 ms (37 requests); after, warm, 0 to 2 ms, median 0 (41 requests); cold (the first request, a miss that fills the cache) 19 ms, wall 604 ms. Every request outcome `ok`; responses carry `CF-Cache-Status: HIT`.
- Smoke check of https://cavies.studio: the trailer `bytes=0-1` 206 `bytes 0-1/14033943`; a middle range, the last 1,000 bytes and an open range 206 and byte-identical to the repo file; `14033943-` 416 `bytes */14033943`, `no-store`; no range 200, `Accept-Ranges`, 14,033,943 bytes, byte-identical; `HEAD` 200, `HEAD` with a range 206; a matching `If-Range` 206, a stale one 200, two ranges 200; a query string still 206; a missing video 404; `/`, the game page, press kit, `/contact`, `/privacy` and the capsule 200; the picture with a `Range` still 200 (static asset); `GET /api/enquiry` 405. No enquiry or email was sent.
- Supervisor (Haiku) and reviewer (Opus 5.5) read PR #52: nothing blocking; the reviewer's two "should fix" points and the cheap ones are in the PR's second commit.

**Open**
- No one has played the trailer on an iPhone or iPad yet.
- The cache is per data centre and may drop a copy early: the first range in a data centre, after an eviction, or after a deploy is one cold request (about 19 ms CPU, slow to start) before the cache serves.
- The cold request's 19 ms is above the Free plan's stated 10 ms; if errors (1102) ever show on a cold request, the next step is an explicit warm-up after a deploy or the file in R2 (not enabled; Meow's call).

**How to verify**
- `curl -s -D - -o /dev/null --max-filesize 1000 -r 0-1 https://cavies.studio/games/oddly-orderly/oddly-orderly-trailer.mp4` shows 206, `Content-Range: bytes 0-1/14033943` and `CF-Cache-Status: HIT`. `cd studio && npm run test:workerd` (29 tests: every video assertion through the cache and with it off).

**Disk:** worktrees `cavies-homepage-wt-ranges2` (with its `node_modules`, build output) and its branches (local and remote) removed after this entry; scratch files deleted. Models: Sonnet 5.5 did the work; Haiku 5.5 (supervisor) and Opus 5.5 (reviewer) read the branch before the merge. Not verified: playback on a real iPhone or iPad.

---

## The trailer answers byte ranges: PR #51 merged and live: 28 November 2026

**What shipped**
- PR #51 merged as `f594d6b` (head `74c21cc`). Workers static assets answer a `Range` request with 200 and the whole file (Cloudflare, "Billing and Limitations", "Range requests"); Safari on iPhone and iPad needs byte ranges (Apple, Safari Web Content Guide, "Configuring Your Server"). The configs now run the Worker first for `.mp4`, `.m4v`, `.mov` and `.webm` (the trailer is the only video) and `worker/video-range.ts` serves one range from the `ASSETS` binding: 206, 416, 200 with `Accept-Ranges`, `HEAD`, 304, `If-Range`. Pages, pictures and `/api/enquiry` are untouched. Details and cost in `studio/docs/cloudflare-workers.md`, "Video byte ranges".
- Deployed: production `35987eaf-5310-433e-899d-5f4cd924329e` at 20:45 UTC on 27 Nov (03:45 on 28 Nov by this PC's clock), `ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`, after `gate.py run --full` on `f594d6b` (all `same` as the passes on `74c21cc`, its tree). Previous version `ba1506dd-8ff0-42c7-bb64-3867215c4fef`. (The 27 Nov entry below gives its deploy time as 19:55 UTC on 28 Nov; the deployments list says 27 Nov.)
- Smoke check of https://cavies.studio: the trailer with `bytes=0-1` 206 `bytes 0-1/14033943`; a middle range 206 (bytes equal the file's); the last 1,000 bytes and an open range 206; `bytes=14033943-` 416 `bytes */14033943`; no range 200, `Accept-Ranges: bytes`, 14,033,943 bytes, byte-identical to the repo file; `HEAD` 200; `/`, the game page, press kit, `/contact`, `/privacy` and the capsule picture 200; a picture with a `Range` still 200 (static asset); `GET /api/enquiry` 405. No enquiry or email was sent.

**Open**
- No one has played the trailer on an iPhone or iPad yet.
- Worker CPU: `wrangler tail` over 37 range requests shows `cpuTime` 7 to 110 ms (median 32 ms), above the Free plan's 10 ms, with every request 206 and outcome `ok`. If failures (error 1102) appear, move to the Cache API or R2 (see the doc).
- A trailer play now costs a handful to about ten Worker requests (Free plan: 100,000 a day); it cost none before.

**How to verify**
- `curl -s -D - -o /dev/null --max-filesize 1000 -r 0-1 https://cavies.studio/games/oddly-orderly/oddly-orderly-trailer.mp4` shows 206 and `Content-Range: bytes 0-1/14033943`. `cd studio && npm run test:workerd` (19 tests).

**Disk:** worktree `cavies-homepage-wt-ranges` with its `node_modules`, build output and the branch (local and remote) removed; scratch files from the checks deleted. Models: Sonnet 5.5 did the work; Haiku 5.5 (supervisor) and Opus 5.5 (reviewer) read the branch before the merge. Not verified: playback on a real iPhone or iPad.

---

## Oddly Orderly's pages deployed: PR #50 merged and live: 28 November 2026

**What shipped**
- PR #50 merged as `0f8647a` (head `f2507b8`). Added before the merge, at the otters' director's ask: the game page carries the approved two-sentence art note under the platforms line, word for word as the press kit has it (the game's `GO-PUBLIC.md` says it goes on the studio's page for the game too); a smoke test holds it.
- Deployed: production `ba1506dd-8ff0-42c7-bb64-3867215c4fef` at about 19:55 UTC by this PC's clock (`ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`, after `gate.py run --full` on `0f8647a`: every check `same` as the passes on `f2507b8`, whose tree it is). Previous version `b7d1d9ee-7562-4444-a888-b5ea2043bf98`. The first try failed on a network timeout before anything was published; the second went through.
- Smoke check of https://cavies.studio: the game page, press kit, support, privacy and case study answer 200 and none says "magpie"; the eight screenshots, eighteen downloads, capsule, icon, logo, sharing image and poster (34 files) answer 200 with picture content types; the trailer answers 200 at 14,033,943 bytes; `/`, `/playable-ads`, `/contact` and `/work/emberline` answer 200; the game page and press kit carry no tester address, `cavies.xyz`, password, date or Steam link.

**Open**
- A `Range` request for the trailer answers 200, not 206 (no `Accept-Ranges`). An untouched image on the site does the same, so it is the Workers static-assets host and not the new file; the trailer is faststart, `preload="none"`, so it plays as it downloads. Not rolled back for it.
- The case study's rendered text never names the otters (its `context` line, which is not rendered, does); only its pictures and captions show them.

**How to verify**
- The five pages above on cavies.studio; `gate.py run --full` reads `same` at `0f8647a`.

**Disk:** worktree `cavies-homepage-wt-otters` with its `node_modules`, build output and branch removed after this entry; the main checkout is clean on `main`. Models: Sonnet 5.5 did the work; Haiku 5.5 and Opus 5.5 read PR #50 before the merge. Not verified: the trailer played to its end in a browser.

## Oddly Orderly's pages: the two otters in the magpie's place: 27 November 2026

**What shipped** (PR #50, branch `claude/oddly-orderly-otters`; open, not merged, not deployed)
- No page says "magpie" (a smoke test now fails if one does). Game page: the store's first eight screenshots, the store's short description and the otters' line word for word. Press kit: all eighteen screenshots, logo, icon, main capsule, the art note at the final `GO-PUBLIC.md` wording. Sharing image: the end card. Case study: its cover and one gallery picture that showed the bird are accepted screenshots.
- Trailer: the accepted 52.4 s cut re-encoded H.264 High 1080p30, two-pass 2.0 Mbps, AAC 128 kbps, 14.0 MB (under the site's 15 MB download check; 2.2 Mbps came to 15.4 MB). Poster from `thumbnail-gameplay.png`; no autoplay.
- Support: the settings as the game has them, Start over and Clear all rosettes. Left out, not checkable in the game: "Steam achievements stay earned". Privacy: the game's `privacy_policy.txt` word for word; two words differed ("the magpie" is "the otters"); the effective date is the game's own.
- Records: `portfolio-sources.md`, `docs/PROVENANCE.md`, README, seo notes; `site-smoke.test.mjs` names the new copy.

**Open**
- The director reads the PR, then says go; deploy follows the studio rules. The game page does not carry the AI disclosure (only the press kit does, as before). The trailer was not played to the end in a browser.

**How to verify**
- `cd studio && npm run build:cf`, `npx wrangler dev --port 3217`, `SITE_TEST_URL=http://127.0.0.1:3217 npm run test:smoke` (25 pass); phone and desktop screenshots of the five pages checked by eye.

**Disk:** build output and `node_modules` removed from the worktree `cavies-homepage-wt-otters` before the handoff; the worktree stays until the PR is read.

## Dependencies: Next.js 16.4.6, the audit's fixes, 21 GitHub alerts cleared: 26 November 2026

**What shipped**
- Meow asked (26 Nov) for the alerts GitHub reports to be looked at and fixed. PR #49 (`d872bc2`, merged as `16ff97f`): `next` 16.3.4 to 16.4.6 and `eslint-config-next` to match, plus `npm audit fix` (brace-expansion, minimatch, source-map-js, zod, the typescript-eslint chain; also ignore and semver). `npm audit`: 11 to 0. All 21 of GitHub's open alerts are at or above their first patched version (17 were Next.js).
- How exposed the live site was: little. It is a static export plus one hand-written Worker, with no Next.js server, image optimisation API, server actions or `use cache`. A clean-up, not an incident.
- Deployed: production `b7d1d9ee-7562-4444-a888-b5ea2043bf98` (after `gate.py run --full` on `16ff97f`). Previous version `f4554a91-1dda-4671-9151-44814ce359b9`.
- Supervisor (Haiku) then reviewer (Opus 5.5): nothing blocking. The reviewer compared the new build with a 16.3.4 build: same 2,073 files, identical head tags, JSON-LD, image attributes, robots, sitemap, headers and redirects.

**Decisions (mine)**
- Took four releases under a week old (ignore, typescript-eslint, brace-expansion, source-map-js): build-time or dev-only, no install scripts, hashes match the registry.

**Open**
- A `wrangler dev --port 3100` started from the main checkout on 24 Nov at 20:38 is still running (root process 81444) and holds the port the smoke test uses by default. Not mine, so not stopped. Until it is, run the smoke test with `SITE_TEST_URL` on another port.
- 16.4 writes the route prefetch files in a new format: a tab that was open across the deploy may do one full page load on its next in-app navigation.

**How to verify**
- `cd studio && npm audit` reads 0. GitHub's Dependabot page shows the alerts as fixed once it has rescanned main.
- After the deploy: `/`, `/contact`, `/work`, `/playable-ads`, `/games/oddly-orderly`, `/privacy`, `/sitemap.xml`, `/robots.txt` answer 200; `/games` 302; `/work/` 308; an unknown path 404 with noindex; the four security headers are present; a `/_next/static` file is `immutable`; `GET /api/enquiry` 405. In a browser, Home to Work to Contact by the in-page links: 19 prefetch files fetched, no failed request, no console error. No enquiry was sent.

**Disk:** removed the worktree `cavies-homepage-wt-deps` with its `node_modules`, `.next` and `out`. Left: nothing.

## Enquiry form: a copied-draft notice no longer keeps the error style: 26 November 2026

**What shipped**
- PR #48 (`5396c3e`, merged as `f2f9398`). After a failed send the status line is an error (red, `aria-live="assertive"`). Copy draft and Open email draft then set a new text and left the error style on: "Draft copied" in red, read out as an alert. The text and the tone were two `useState` values. They are one `Notice` value now, set only by `announce()` or `say()` in `studio/components/enquiry-form.tsx`, so the typecheck keeps it from coming back. No wording changed.
- Deployed: production `f4554a91-1dda-4671-9151-44814ce359b9` (`ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`, after `gate.py run --full` on `f2f9398`). Previous version `b271c8e3-a0cb-4e69-a769-113d345c249e`.
- Found by the studio's survey of implicit state machines (studio-os `departments/engineering/reports/state-machines-2026-11-26.md`, H1), from the studio pipeline thread of 26 Nov (Fable 5.2); supervisor (Haiku): not blocking.

**Decisions (mine)**
- Not done: the survey's wider idea, one reducer for the whole form lifecycle. It would touch every handler of a working production form for no fix beyond this one.

**Open**
- GitHub reports 21 known vulnerabilities in this repo's dependencies on main (3 critical, 3 high). Not looked at here.
- The main checkout's `studio/.env.local` (ignored) still holds a `VERCEL_OIDC_TOKEN` line from before Vercel was retired. Nothing reads it. Delete the file when next in that checkout.

**How to verify**
- https://cavies.studio/contact shows "Send enquiry" and loads Turnstile; `GET /api/enquiry` answers 405. Checked after the deploy, with `/`, `/playable-ads`, `/games/oddly-orderly` and `/privacy` (all 200). No enquiry was sent.
- The fix itself was seen on a local dev server at 1280x900 and 390x844 with `/api/enquiry` answered by a 500 inside the test browser: error after the failed send, then a normal polite notice after Copy draft.

**Disk:** removed the worktree `cavies-homepage-wt-notice` with its `node_modules`, `.next` and `out` (about 1 GB). Left: nothing.

## Enquiry form sends through Cloudflare Email Sending; Gmail token removed: 25 November 2026

**What shipped**
- Meow agreed (25 Nov 2026) to move the form off the Gmail API onto Cloudflare Email Sending, which Workers Free may use for free to the account's verified destination addresses. PR #47 (`2470e82`): the Worker hands the notification to its `send_email` binding `EMAIL` (from `Cavies website <contact@cavies.studio>`, to tin@cavies.studio, Reply-To the visitor), held to that sender and recipient in both wrangler configs. Turnstile, origins, rate limits and the messages are unchanged. Setup errors (sender or recipient not verified, malformed message) answer 503 "temporarily unavailable"; Email Sending throttling 429; other failures 502 "couldn't confirm". Only the binding's error code is logged. `scripts/authorize-gmail.mjs` removed.
- Privacy policy version 3, effective 25 November 2026 (Meow approved the wording in the thread): Cloudflare sends the enquiry on to our Google mailbox. Dated copy `docs/legal/privacy-policy-2026-11-25.md`.
- Cloudflare, by CLI: `cavies.studio` onboarded as a sending domain (`cf email-sending subdomains create`); five new records, all under `cf-bounce` (three MX, SPF TXT, DKIM TXT on `cf-bounce._domainkey`). Apex MX, SPF, Google DKIM and DMARC (`p=none`) untouched (before and after snapshots diffed). `tin@cavies.studio` added as the account's verified destination address (verify link clicked in the studio browser).
- Deployed: production `e0980f8c-cdbb-47e7-8dbc-0c187d3c93b8` (`ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`, after `gate.py run --full` on `2470e82`). Previous version `89f76a38-6629-4cba-9f22-9acd1eecb4ea`. Deleting the three secrets made version `b271c8e3-a0cb-4e69-a769-113d345c249e` (same code).
- After the test enquiry arrived: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GMAIL_REFRESH_TOKEN` deleted from `cavies-studio`, and the Gmail grant "Cavies Studio Enquiries" removed from tin@'s Google account (linked apps). Nothing else used that OAuth client (searched the workspace, `tools/outreach` uses the Gmail connector, `tools/invoicing` Apps Script).

**Test send (Meow approved it in the thread)**
- One enquiry on https://cavies.studio/contact, name "Cavies test (agent)", email contact@cavies.studio, service "Not sure yet". Meow ticked Turnstile and pressed Send. It reached tin@'s Inbox (Primary) at 16:44:54 UTC: From `Cavies website <contact@cavies.studio>`, Reply-To `contact@cavies.studio` (the address typed in the form), Return-Path `bounces@cf-bounce.cavies.studio`, SPF, DKIM (`cavies.studio`, selector `cf-bounce`) and DMARC pass.

**Decisions (mine)**
- Tested on production, not the test Worker: the test Worker would need its own secrets and the workers.dev hostname put back on the Turnstile widget. Rollback was one `wrangler rollback` while the Google secrets existed.
- The test Worker carries the same `EMAIL` binding; it sends nothing while `ENQUIRY_DELIVERY_ENABLED` is unset there.

**Mistake, fixed**
- I ran `npm run deploy:cf:xyz` from a checkout made before PR #46, which had removed that script and deleted the `cavies-xyz` Worker. It re-created the Worker (version `79c6a3b9`) for about 5 minutes; visitors still got the 308 because the Redirect Rule runs first. I deleted it again with `wrangler delete --name cavies-xyz`. Not checked by listing: that its `cavies.xyz/*` route went with it (deleting a Worker removes its routes; both cavies.xyz hosts answer 308 to cavies.studio).

**Open**
- The workerd ledger test failed once in the first gate run (all six requests 429), then passed on the three runs after. It reuses persisted Durable Object state and picks one of 200 random IP ranges per run; if it fails again, give it a fresh state directory per run.
- The Google Cloud project `cavies-studio-enquiries` and its OAuth client still exist, unused. Delete them if wanted (Meow's call; costs nothing).

**How to verify**
- `cf email-sending subdomains preview -z cavies.studio --name cavies.studio` has an empty `errors` list; `cf email-routing addresses list` shows tin@cavies.studio verified.
- `SITE_TEST_URL=https://cavies.studio npm run test:smoke` passed 24 of 24 after the deploy; `/privacy` shows "Version 3. Effective 25 November 2026."
- A POST with the right origin and a broken body answers 400 (endpoint configured), not 503.

**Disk**: removed `studio/node_modules`, `studio/out`, `.next`, `public/_img` and `.wrangler` from the worktree `cavies-homepage-wt-email`, then the worktree itself. DNS snapshots (about 20 KB) are in `review/email-sending-2026-11-25/` in the Cavies Studio workspace.

---

## cavies.xyz redirects to cavies.studio again: 25 November 2026

**What shipped**
- Meow said (25 Nov 2026) the AWS Activate credit has arrived and asked for cavies.xyz to redirect to cavies.studio again, undoing the 17 November change.
- The cavies.xyz zone's Redirect Rule (ref `cavies_xyz_to_cavies_studio`) matches `cavies.xyz` and `www.cavies.xyz` again and sends both to `https://cavies.studio` (308, path and query kept). Changed with `cf rulesets rules update`.
- The assets-only Worker `cavies-xyz` and its route `cavies.xyz/*` are deleted (`wrangler delete`), after the rule was live and checked.
- Repo: `studio/wrangler.xyz.jsonc`, the `deploy:cf:xyz` script and the `xyz` mode of `studio/scripts/deploy-cf.mjs` are removed. `CLAUDE.md`, `studio/README.md`, `studio/docs/seo.md`, `studio/docs/cloudflare-workers.md` and the comment in `studio/public/_redirects` describe the redirect.
- No DNS record changed. cavies.studio was not deployed or touched.

**Decisions (mine)**
- Deleted the Worker instead of leaving it without traffic: the rule runs before it, so it could never answer, and a stale copy of the site is one more thing to drift.
- The docs say the redirects are Cloudflare Redirect Rules, not the text from before 17 November, which still named the retired `redirect/` Worker.

**Open items**
- None for cavies.xyz. Nobody needs to run `deploy:cf:xyz` any more; it no longer exists.
- Still stale from before: `studio/redirect/` (retired Worker), the `deploy:cf:redirect` script, three lines in `studio/docs/cloudflare-workers.md` (11, 23, 51) that describe that Worker as live, and the smoke test that imports it.

**How to verify**
- `curl -I https://cavies.xyz/` and `curl -I "https://www.cavies.xyz/contact?a=1"` are 308 to the same path and query on `https://cavies.studio`.
- Checked after the change: cavies.xyz (https and http), a path with a query on both hosts, cavies.studio 200, www.cavies.studio 308, playables.cavies.xyz 200. Not checked: Search Console (the 308 is the signal it needs; nothing to do there).

**Disk**
- Nothing new kept. The worktree `cavies-homepage-wt-cf` keeps its `studio/node_modules` and `studio/out` from earlier threads.

## Gate setup step: 25 November 2026

**What shipped** (branch `chore/gate-setup`; tooling only; no page change, nothing deployed)
- `gate.toml`: `[gate] setup = "cd studio && { [ node_modules/.package-lock.json -nt package-lock.json ] || npm ci; }"`. The gate runs it once before the first check of a push, so a fresh worktree needs no hand-made install and a stale `node_modules` cannot decide a check. `npm ci` rewrites `node_modules/.package-lock.json`, so a second run finds it newer and does nothing.
  - Fresh checkout: `npm ci`, 35 to 49 s (two runs). Nothing changed: 0.03 s.
- `lint` is marked `beside = true`: eslint ignores everything the build writes (`.next`, `out`, `public/_img`, `next-env.d.ts`) and writes no file.
- `types` stays in the ordered lane: `tsconfig.json` includes `.next/types`, which the build writes, and `tsc` writes `tsconfig.tsbuildinfo`.
- `CLAUDE.md`: the verify line says to check with `python ~/.cavies/gate.py run`, never the npm scripts by hand.
- The weekly review's `python ~/.cavies/gate.py audit` no longer skips this repo.

**Decisions**
- Meow, 25 Nov 2026: add `setup` to this repo's `gate.toml` (asked in the studio-os gate review).
- Mine: only `lint` runs beside. `types`, `build` and the workerd test share `.next` or `out`, or start servers; the enquiry and scope tests are quick and I left them in the ordered lane.

**Open items**
- None.

**How to verify**
- `python ~/.cavies/gate.py audit --ref HEAD` from this repo. On 25 Nov 2026 it exited 0 for commit `7b6bc06` (all five checks fresh, 26 min, most of it waiting in the job slots), and `gate.py run` then read `same` for all five.

**Disk**
- The worktree `cavies-homepage-wt-gate` and its `studio/node_modules` (682 MB) are removed after the merge. The audit's own checkout was removed by the gate.

---

## The studio pre-push gate: 25 November 2026

**What shipped** (branch `chore/studio-gate`; tooling and one test only; no page change, nothing deployed)
- `gate.toml` and `lefthook.yml` (repo root): `git push` now runs the studio gate (studio-os `ops/machine/GATE.md`).
  - Five checks, run from `studio/`, together the verify gate: lint, types, build, the enquiry and scope tests, and the workerd test.
  - All of them skip a push that changes only Markdown or a docs folder.
  - A check that already passed on the same files reads `same`.
- `studio/tests/workerd.test.mjs`: the worker, stub and inspector ports now come from the gate's free block (`CAVIES_GATE_PORT_BASE`; 3101 to 3103 by hand). The stub's address goes to `wrangler dev` with `--var`. So two checkouts never collide on 3101 and 3102.
- `never_skip` (every check runs):
  - the gate's files, the npm, TypeScript, eslint and Next configs, and every `wrangler*.jsonc`;
  - `studio/worker/` (the enquiry endpoint and its rate-limit ledger), `studio/lib/enquiry.ts`, `studio/lib/contact.ts` and the privacy pages' sources;
  - the build, deploy and Gmail-authorise scripts, and `studio/redirect/`.
- `CLAUDE.md`: the commands say the push runs the gate, and that `lefthook install` sets it up once per clone.

**Decisions**
- Meow, 25 Nov 2026: one pre-push gate for every studio repo (studio-os `DECISIONS.md`).
- Mine: the docs folders skip every check. Code, tests and the build name them only in comments.

**Open items**
- None.

**How to verify**
- `python ~/.cavies/gate.py plan`. Or push a Markdown-only change and read the hook's lines.
- `CAVIES_GATE_PORT_BASE=20160 npm run test:workerd` from `studio/` runs the five workerd tests on other ports.

**Disk**
- Removed: this worktree's `studio/node_modules` and build output.
- Left: the worktree itself, for the daily sweep once merged.

---

## Correction: Cloudflare Web Analytics is off for cavies.studio: 25 November 2026

**What changed**
- The entry below this one (Tide Jars deploy) says automatic injection was turned off with `--auto-install=false` and that the beacon still loaded. That was right about the symptom but not the fix. `auto_install=false` alone left the zone's Web Analytics ruleset enabled and the beacon (`static.cloudflareinsights.com/beacon.min.js`) was still injected; the update also reset the site's `lite` flag from `true` to `false` (a PUT replaces the fields it is not given).
- The lead then set the site to `auto_install: true`, `enabled: false`, `lite: true` (account Dev@cavies.xyz, site tag `967c0d32...`): `cf rum site-info update <site-id> --auto-install=true --enabled=false --lite=true`. A compressed fetch with a browser User-Agent (`curl -sL --compressed -H "User-Agent: Mozilla/5.0 Chrome/130" -H "Accept: text/html" "https://cavies.studio/contact?x=$RANDOM"`) now finds no `cloudflareinsights` on `/contact` and `/playable-ads` (25 Nov, about 20:00 UTC). The first check of that day used curl without `--compressed`, so its "0 matches" was meaningless; do not trust a curl that does not decompress.
- Why: the published privacy policy (`studio/lib/studio-privacy.ts`) says the site has no analytics. The site had been created in Web Analytics on 22 Oct with automatic injection on.

**Decisions**
- Meow, 25 Nov 2026: "what do you recommend? will follow your recommendations" (the lead recommended turning it off).

**Open items**
- To turn it back on: `cf rum site-info update <site-id> --auto-install=true --enabled=true --lite=true`, and update the privacy policy first.
- Other zones in that Cloudflare account (other products) have their own Web Analytics sites with automatic injection on; not touched here.

**How to verify**
- The curl above, and `cf rum site-info list --per-page 50` with `CLOUDFLARE_ACCOUNT_ID` set to the Dev@cavies.xyz account: `auto_install: true`, `enabled: false`, `lite: true` for cavies.studio.

**Disk**
- Nothing made.

## Deploy: Tide Jars replaces Cavy Conga on /playable-ads: 25 November 2026

**What shipped**
- PR #41 merged as `a944b9c`: the third demo on `/playable-ads` is now Tide Jars (Puzzle) in place of Cavy Conga. Order: Rise & Squeeze, Lantern Burst, Tide Jars. `studio/lib/playable-ads.ts` (new entry, sea-glass poster gradient, no art), `studio/public/playable-ads/demos/tide-jars/index.html` (the `generic` build, 178,384 bytes, sha256 `bd304a50baa2b1a6a12194d33e6ebaed56725deb45674faefee35dd173011dee`; game sources at Playables commit `b78d4561`, ad bytes from the Playables PR #327 branch `ads/demo-swap`), `scripts/drop-playable-demos.mjs`, README "Playable ads demos" and the smoke tests. The two other demo files are unchanged. `public/_headers` already covered `/playable-ads/demos/*`. The old `/playable-ads/demos/cavy-conga/` URL now answers 404 (nobody links it).
- Deployed from a detached checkout of `a944b9c`. Production `cavies-studio`: version `89f76a38-6629-4cba-9f22-9acd1eecb4ea` (19:33 UTC), previous `2869cb7a-6e70-4d15-91bb-15e96dda9e5a`. cavies.xyz `cavies-xyz`: version `7776340c-e2d1-43fc-a653-5d0478b040d9` (19:35 UTC), previous `11c2500c-02a8-4ebe-94a8-689a8fa772bc`. Form flags as before (`ENQUIRY_FORM_ENABLED=true`, `ENQUIRY_DELIVERY_VERIFIED=yes` on production only).

**Decision of the lead, 25 Nov 2026**
- Cloudflare Web Analytics' automatic injection was turned OFF for the cavies.studio zone (account Dev@cavies.xyz, site tag `967c0d32...`, `cf rum site-info update <site> --auto-install=false`), because the published privacy policy says the site has no analytics. To turn it back on: the same command with `--auto-install=true`. `cf rum site-info list` (with `CLOUDFLARE_ACCOUNT_ID` set) shows `auto_install: false` for cavies.studio.

**Gate and smoke, as they ran**
- Before the merge: `lint`, `typecheck`, `build` clean; `test:enquiry` 43 of 43; `test:scope` 4 of 4; `test:workerd` 5 of 5; `build:cf`, `wrangler dev` on port 3161, `test:smoke` 24 of 24 (the old demo URL 404s locally too).
- Screenshots (not committed; kept in `studio/.tmp/screens/tide-jars/` in the PR worktree), phone 390x844 and desktop 1440x900: the page idle, Tide Jars playing mid-run, its end card, and the page after its button (scrolled to the quote form, focus on the "Ask for a quote." heading). Tide Jars looks right in the frame: both jars and the empty jar visible, the hand hint, nothing hidden by the frame or its rounded corners. The smallest text the game draws is "Moves", 11.6 px at the phone's 322 px frame and 12.7 px at 352 px (measured by hooking `fillText`), so nothing is under 11 px. The end card reads "Tide Jars" and "Learn more".
- Live, cavies.studio and cavies.xyz: `/playable-ads` is 200, `x-frame-options: DENY`, and the page text names Rise & Squeeze, Lantern Burst and Tide Jars (no Cavy Conga), the five networks and "Fixed price, quoted in a day". The three demo folders are 200 with `x-frame-options: SAMEORIGIN`, `x-robots-tag: noindex` and the sandbox CSP, and the served bytes hash to ce0421b3, 2680fd06 and bd304a50 on both domains. `/playable-ads/demos/cavy-conga/` is 404 on both. On cavies.studio: home, `/contact`, `/work/tender`, `sitemap.xml` (lists `/playable-ads`) and `robots.txt` are 200. `SITE_TEST_URL=https://cavies.studio npm run test:smoke`: 24 of 24. `SITE_TEST_URL=https://cavies.xyz npm run test:smoke`: 23 of 24, the one failure being the enquiry-endpoint test, by design.
- Chrome headless, 390x844 (touch) and 1440x900: on cavies.studio "Tap to play" on Tide Jars starts the real demo (322x702 and 352x765 canvases, drawn, played to the end card, its button scrolls to the quote form); on cavies.xyz the same start, with no console errors and no bad responses. Browser closed. No form was submitted.

**Found, not fixed: the analytics beacon is still injected on cavies.studio**
- With `auto_install: false` already set, a curl with a browser User-Agent (19:36 to 19:42 UTC, cache-busting query strings) still finds `static.cloudflareinsights.com/beacon.min.js` in the HTML of the home page, `/contact`, `/work/tender`, `/playable-ads` and the demo pages on cavies.studio. A browser then asks for `https://cavies.studio/cdn-cgi/rum`, which answers 404 (so no data is being taken in, but the script still loads on the pages and the console shows a 404). cavies.xyz has no beacon. Plain curl (no browser UA) and `sitemap.xml` / `robots.txt` show none, as before. It may be edge propagation lag, or the zone's separate Web Analytics "enabled" ruleset (`enabled: true`, `lite: false` for cavies.studio in `cf rum site-info list`) injecting regardless; I did not change any zone setting. Re-check with: `curl -sL -H "User-Agent: Mozilla/5.0 Chrome/130" -H "Accept: text/html" --compressed https://cavies.studio/contact | grep -c cloudflareinsights` (0 is the goal). Until it is 0 the privacy policy's "no analytics" line is not met on the live pages.
- Other console messages on the page are Turnstile's (a 401 from its challenge call, a blocked `data:` connect) and one "focus-without-user-activation" policy note when the demo's button moves focus to the quote heading; the scroll and focus themselves work.

**Not checked**
- A real phone held upright; a screen reader; the live form's delivery (no enquiry sent); Safari and Firefox; the other two demos played in the live browser (served and hashed only).

**How to roll back**
- From `studio/`: `npx wrangler rollback 2869cb7a-6e70-4d15-91bb-15e96dda9e5a -c wrangler.production.jsonc` and `npx wrangler rollback 11c2500c-02a8-4ebe-94a8-689a8fa772bc -c wrangler.xyz.jsonc`. Not needed.

**Disk**
- Removed `studio/.next`, `out`, `.wrangler`, `node_modules`, `public/_img` and the local wrangler log. Left `studio/.tmp/screens` (untracked, the lead wants it): it now holds only the `tide-jars` folder, 2.7 MB; the `real/` folder of the 24 November screenshots (19 MB) was not there when this thread looked, and nothing here removed it. Left the worktree `cavies-homepage-wt-ads`.

---

## Deploy: /playable-ads live on cavies.studio and cavies.xyz: 24 November 2026

**What was deployed**
- PR #37 merged as `b511162` (squash, `origin/main`). The tree deployed was a detached checkout of exactly that commit, rebuilt with `npm run build:cf`; the three demo files again hashed 5ee6ec69 (Cavy Conga), 2680fd06 (Lantern Burst), ce0421b3 (Rise & Squeeze), and `git archive HEAD studio/public/playable-ads` showed 1,575,160, 1,615,793 and 731,749 bytes.
- Production Worker `cavies-studio`: `ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`, version `2869cb7a-6e70-4d15-91bb-15e96dda9e5a` (16:17 UTC). Previous: `00925a66-07ba-41e8-82d9-67256401213b`.
- cavies.xyz Worker `cavies-xyz`: `npm run deploy:cf:xyz`, version `11c2500c-02a8-4ebe-94a8-689a8fa772bc` (16:19 UTC). Previous: `05a22ab0-93f4-43d9-8c3c-fe3e0dedf5c9`.

**Gate before the merge (24 Nov, from `studio/` after `npm ci`)**
- `lint`, `typecheck`, `build` clean; `test:enquiry` 43 of 43; `test:scope` 4 of 4; `test:workerd` 5 of 5; `build:cf`, `wrangler dev` on port 3151, `test:smoke` 24 of 24.

**Smoke results as they ran (live)**
- `https://cavies.studio/playable-ads`: 200, `x-frame-options: DENY`; the HTML names Unity Ads, AppLovin, Google App campaigns, TikTok and Meta and says "Fixed price, quoted in a day". `/playable-ads/` answers 308 to `/playable-ads`.
- `/playable-ads/demos/{cavy-conga,lantern-burst,rise-squeeze}/`: 200, `x-frame-options: SAMEORIGIN`, `x-robots-tag: noindex`, the sandbox CSP (`sandbox allow-scripts; default-src 'none'; ... connect-src 'none'`). The bytes served by curl hash to the same first eight characters as the files in the repo, on cavies.studio and cavies.xyz. (`.../index.html` answers 307 to the folder, as for every page.)
- Home, `/contact` (still shows Send enquiry), `/work/tender`, `sitemap.xml` (lists `https://cavies.studio/playable-ads`) and `robots.txt`: all 200.
- `SITE_TEST_URL=https://cavies.studio npm run test:smoke`: 24 of 24 pass (the enquiry-endpoint test passes live).
- `https://cavies.xyz/playable-ads`: 200 with the same text; the demo folder has the same headers. `SITE_TEST_URL=https://cavies.xyz npm run test:smoke`: 23 of 24; the one failure is "the enquiry endpoint is the Worker's", by design (cavies.xyz has no endpoint), as in the 17 November entry.
- Chrome headless (Playwright) against the live page at 390x844 (touch) and 1440x900: page loads (200), "Tap to play Cavy Conga" starts the real demo (a 322x702 and a 352x765 canvas inside the sandboxed frame, drawn: the grove with the conga line, a "Drag anywhere to steer" hint and the Dance button, about 225 distinct colours in the capture). No page errors. Browser closed. The enquiry form was not touched.

**Found, not fixed**
- Console noise, the same on both widths: Cloudflare's Web Analytics beacon (`static.cloudflareinsights.com`) is injected into every HTML response a browser fetches, the demo files included (curl with a browser User-Agent shows it; plain curl does not). The demo's sandbox CSP blocks it ("violates script-src 'unsafe-inline'"), so no request leaves the demo and the demo bytes in the repo are unchanged; the other messages come from the Turnstile widget on the page (a 401 from its challenge call and a blocked `data:` connect). All pre-existing zone behaviour, none from the page's code. If a clean console matters: switch the beacon's automatic setup off for the zone, or add `Cache-Control: no-transform` to the demo folder in `public/_headers` (not tried).

**Not checked**
- The page on a real phone held upright; a screen reader; the form's live delivery (no test enquiry was sent, by instruction); the other demos (Lantern Burst, Rise & Squeeze) played in the live browser session (served and hashed only); Safari or Firefox.

**How to roll back**
- From `studio/`: `npx wrangler rollback 00925a66-07ba-41e8-82d9-67256401213b -c wrangler.production.jsonc` for cavies.studio, and `npx wrangler rollback 05a22ab0-93f4-43d9-8c3c-fe3e0dedf5c9 -c wrangler.xyz.jsonc` for cavies.xyz (or `wrangler versions deploy` with the old id). Rollback was not needed.

**Disk**
- Removed after the checks: `studio/.next`, `studio/out`, `studio/.wrangler`, `studio/node_modules`, `studio/public/_img`, and the local wrangler log. Left: `studio/.tmp/screens` (19 MB, untracked, the lead wants it) and the worktree `cavies-homepage-wt-ads`. Scratch captures of the live check are in the session scratchpad, not the repo.

---

## /playable-ads: three playable demos, the five networks, the quote form: 24 November 2026

**What shipped**
- PR #37: the page `/playable-ads` (title "Playable Ads for Mobile Games | Cavies Studio"). It shows three demos of our own games in phone frames (Rise & Squeeze, Lantern Burst, Cavy Conga), each a sandboxed iframe (`sandbox="allow-scripts"`) that loads only after "Tap to play", with Replay; the line "One build, exported for: Unity Ads, AppLovin, Google App campaigns, TikTok, Meta" and "Each export follows that network's published specs, checked against each network's size limit before delivery"; how it works; "Fixed price, quoted in a day."; and the existing enquiry form with a new "Playable ads" service preselected (`lib/enquiry.ts`, `components/enquiry-form.tsx` `defaultService`; delivery, rate limit and secrets untouched). No prices, no install or performance claims, no client names.
- The demo files: `studio/public/playable-ads/demos/<id>/index.html`, the `generic` builds from the Playables repo (ad bytes built at Playables commit `308d6b90`; 731,749 / 1,615,793 / 1,575,160 bytes; sha256 in the Playables repo's `.tmp/ad-demos/<id>/SHA256SUMS`). `.gitattributes` marks them `-text` so line-ending conversion cannot change them. `npm run demos:drop -- <dist-ad folder>` replaces them (README, "Playable ads demos"). A demo's end-card button posts `{type:'cavies-ad-cta'}` to the page; the page ignores the payload's url, checks `event.source` and scrolls to the quote form.
- `public/_headers`: the demo folder alone is framable (`X-Frame-Options: SAMEORIGIN`, every other path stays `DENY`), sends `X-Robots-Tag: noindex` and a sandbox CSP that allows inline script and `data:` and `blob:` only. Sitemap entry, canonical `https://cavies.studio/playable-ads`, footer link "Playable ads", `/playable-ads/` redirects to `/playable-ads`.

**Decisions**
- Meow, 24 Nov 2026: the playable-ads test and its prices (plan: studio-os `growth/playable-ads/PLAN.md`); "fixed price, quoted in a day", no price on the site.
- Mine: the form topic became a fifth service ("Playable ads") in the shared list, so it also shows on `/contact`. The alternative was a preset "Not sure yet".
- Mine: the footer is the only link (the header has four items and the home page's two service cards sit in a two-column grid); say if it should be in the header.
- Mine: the phone frame is a plain rounded frame, 372 px wide at most, with no camera-dot overlay (it covered Rise & Squeeze's HUD). At that size the games draw 10.7 to 10.9 px at worst in Lantern Burst's tutorial hints and Cavy Conga's pick-card captions (just under the studio's 11 px label floor); Rise & Squeeze draws nothing under 11.
- Reviewer (Opus 5.5) read the page and the headers before merge: merge after fixes, all done.

**Open items**
- Not verified: the page on a phone held upright (the S24 was held sideways; the page ran there at a forced 384x693 size, which shows the frame about 716 px tall, so a visitor scrolls a little); a screen reader and a full keyboard walk (only Tap to play by keyboard); the live form delivery (off in the build; the composer shows); real network SDKs (none involved here).
- Each demo's end card needs a thumb: the demos were played by scripted touch only.
- Cavy Conga is the weakest of the three on art (the Playables handoff says why); Meow or Miu may swap a demo with `npm run demos:drop`.
- Deploy: see the next entry (written after the production deploy and smoke check).

**How to verify**
- From `studio/`: `npm run lint`, `typecheck`, `build`, `test:enquiry`, `test:scope`, `test:workerd` (all pass as run 24 Nov: 43, 4 and 5 tests), then `npm run build:cf`, `npx wrangler dev --port <free port>`, `npm run test:smoke` (24 of 24).
- Screenshots (not committed): `studio/.tmp/screens/real/` in the PR worktree: phone 390x844 and desktop 1440x900, each demo idle, mid-run, end card, after the card's button, replay.

**Disk**
- The PR worktree `cavies-homepage-wt-ads`: removed `.next`, `out`, `.wrangler`, `node_modules`, `public/_img`; left `studio/.tmp/screens` (19 MB, untracked).

## Tender case no longer links to its site: 24 November 2026

**What shipped**
- Meow took the parked Tender site offline (24 Nov 2026). PR #38 removed `liveLink` and `url` from the Tender case in `studio/lib/additional-projects.ts`; the text and pictures stay, the caption reads "Landing page · Captured while live". README link list and the smoke test (Tender must have no link) updated.
- Deployed after the merge: `npm run deploy:cf:production` (with the form flags as on 14 Nov) and `npm run deploy:cf:xyz`. Production version `00925a66-07ba-41e8-82d9-67256401213b`, cavies.xyz `05a22ab0-93f4-43d9-8c3c-fe3e0dedf5c9` (previous versions are in `wrangler deployments list`).

**How to verify**
- `/work/tender` is 200 on cavies.studio and cavies.xyz and has no tender-by-hyperflow link; `/contact` still shows Send enquiry; `SITE_TEST_URL=https://cavies.studio npm run test:smoke` passes 22 of 22.
- Not verified: a phone-width screenshot (Edge headless cannot go below its minimum window width, so the 390 px capture was cropped).

**Open**: if the Tender site returns, put the link back and revert the smoke test line.

**Disk**: removed the build output (`studio/out`, `.next`, `public/_img`) after the deploy; `node_modules` removed too.

---

## cavies.xyz serves the site again instead of redirecting: 17 November 2026

**What shipped**
- Meow asked (17 Nov 2026) for cavies.xyz to stop redirecting to cavies.studio, because the AWS Activate application needs a website on the exact domain it names.
- New assets-only Worker `cavies-xyz` (`studio/wrangler.xyz.jsonc`, zone route `cavies.xyz/*`), deployed with the new `npm run deploy:cf:xyz` (`studio/scripts/deploy-cf.mjs` mode `xyz`). Same static export as cavies.studio, direct form always off, no Worker code, no secrets, no `/api/enquiry`.
- The cavies.xyz zone's Redirect Rule now matches `www.cavies.xyz` only and sends it to `https://cavies.xyz` (308, path and query kept). It used to send both hosts to cavies.studio.
- No DNS record changed. cavies.studio, www.cavies.studio, mail records and the game subdomains were not touched.

**Decisions (mine)**
- A separate Worker instead of a second route on `cavies-studio`: the enquiry endpoint accepts `https://cavies.studio` only, so the production build's form would fail on cavies.xyz.
- Canonical tags, robots.txt and the sitemap on cavies.xyz still name `https://cavies.studio`, so search engines keep indexing the canonical site. The pages still say cavies.studio in the contact addresses and privacy policy.

**Open items**
- Run `npm run deploy:cf:xyz` after each production deploy, or the copy drifts.
- The 308 from cavies.xyz was the signal for the October domain move; with it gone, only the canonical tags tell Google which domain is the real one. Once AWS Activate is settled, Meow decides whether to put the redirect back (steps in `studio/docs/cloudflare-workers.md`, "cavies.xyz").
- The retired `redirect/worker.js` and the smoke test that imports it still describe the old behaviour.

**How to verify**
- `curl -I https://cavies.xyz/` is 200; `curl -I "https://www.cavies.xyz/contact?a=1"` is 308 to `https://cavies.xyz/contact?a=1`.
- `SITE_TEST_URL=https://cavies.xyz npm run test:smoke` passes 21 of 22; the enquiry-endpoint test fails by design (no endpoint there).
- Checked after the deploy: home, /contact (composer, no Send button), a case page, 404, sitemap, security headers with HSTS, http to https; cavies.studio 200, www.cavies.studio 308, playables.cavies.xyz 200, MX unchanged. Not checked: screenshots (the pages are the same build as cavies.studio with the form off).

**Disk**
- Nothing new kept: the build reused `studio/out` (81 MB) and `node_modules` in the existing worktree `cavies-homepage-wt-cf`.

## cavies.studio moved from Vercel to Cloudflare Workers Free: 14 November 2026

**What moved**
- cavies.studio, www.cavies.studio, cavies.xyz and www.cavies.xyz now reach Cloudflare. The four DNS records are the same CNAMEs to Vercel, switched from DNS-only to proxied (no record was deleted, so there was no gap). The Worker `cavies-studio` serves cavies.studio through the zone route `cavies.studio/*`; the Worker `cavies-studio-redirect` sends the other three hosts to https://cavies.studio with a 308, path and query kept. Mail records and every other subdomain are untouched and answered the same before and after.
- Site: a static export served as Worker static assets, plus the enquiry endpoint at `/api/enquiry` (Worker code, Durable Object ledger for the 5 per hour and 100 per day limits). Test Worker: `cavies-studio-test` (own name, ledger and address, form off, no Gmail secrets). Details and commands: `studio/docs/cloudflare-workers.md`.
- Gmail sign-in was redone (new client secret and refresh token for the same OAuth client and mailbox, piped straight into the Worker). The delivery gate passed: Meow sent one test enquiry from the workers.dev contact page and it arrived in his inbox. The enquiry form is on in production.
- Always Use HTTPS is now on for both zones. Privacy policy version 2 (14 November 2026) names Cloudflare as host (`studio/lib/studio-privacy.ts`, `docs/legal/privacy-policy-2026-11-14.md`).

**Deploy and verification**
- Production Worker deployed with `ENQUIRY_FORM_ENABLED=true ENQUIRY_DELIVERY_VERIFIED=yes npm run deploy:cf:production`, redirect Worker with `npm run deploy:cf:redirect`; records switched with `cf dns records edit`.
- Checked on the live hosts: https and http (301 to https), all main pages, 404, sitemap, robots, `/games` and `/work/seispace` redirects (with trailing slashes), the four security headers including HSTS on pages, redirects and Worker replies, `Server: cloudflare`, `/api/enquiry` rejection paths, the contact form and spam-check script, privacy v2, the trailer playing, no console errors beyond the spam widget's own messages, page heights identical to the old site. The repo smoke test passes against https://cavies.studio (22 of 22; a run now and then fails with a connection timeout from this PC to a Cloudflare address, which also happens to the unchanged emberline host).
- No real enquiry was sent during the cutover.

**Decisions (mine unless stated)**
- Zone routes plus proxying existing records instead of Custom Domains, because a Custom Domain cannot sit on a hostname that has a CNAME and deleting first would leave a gap.
- Test and production are separate Workers so a test deploy cannot overwrite the live site.
- `npm run build` is the full pipeline, so a Vercel build of `main` still produces a working static fallback instead of one with missing images.
- Meow approved the move, privacy v2 (14 Nov 2026; wording not individually reviewed) and Always Use HTTPS.

**Rollback**
- Set the record back to DNS-only: `cf dns records edit <id> --zone <zone> --body '{... "proxied": false}'` for cavies.studio (44976ad48916a47fe38c724acacce618), www.cavies.studio (ff23a53beab63817ae0d723d493d4dce), cavies.xyz (6dd3e3e8693f38b9e27b8d83a282b0ca), www.cavies.xyz (bc68edd9b9f76bd3e7306cc03077e532). Traffic returns to Vercel within minutes.
- Caveats: Vercel cannot renew certificates for a hostname while it is proxied, so rollback is safe only while the Vercel certificates are valid; once the Vercel project is deleted there is nothing to roll back to.

**Still on Vercel**
- The Vercel project `cavies/cavies-studio`, its domains and its Blob store (the old rate-limit ledger) are untouched. The Vercel project builds `main`; after this merge its build produces a static composer-only site (or fails and keeps the old deployment). Nothing serves the live domains from it.

**Open items**
- Meow retires Vercel in a few days: delete the Vercel project and its Blob store, then replace each CNAME with a proxied `AAAA 100::` placeholder. Agents do not do this.
- Check the first real enquiry that arrives, and watch the Worker for errors for a few days (`npx wrangler tail`).
- The old client secret and refresh token stay valid until Vercel is retired; revoke them then if wanted (Meow's call).

**How to verify**
- `cd studio; npm run lint; npm run typecheck; npm run test:enquiry; npm run test:scope; npm run test:workerd`, then `SITE_TEST_URL=https://cavies.studio npm run test:smoke`.

## Portfolio order of 11 November: Emberline, Beigman, Reai, Tender first; Tender, Amoeba and Tyche added: 11 November 2026

**What shipped**
- The owner's new order (PR #33). Featured: Emberline, Beigman Engineering, Reai, Tender. Selected work (05 to 08): Amoeba, vPawHook, Tyche, Seitrace. The index starts at 09 with Paperdash; the rest keep their order. `studio/lib/projects.ts`.
- New cases in `studio/lib/additional-projects.ts`, `project-galleries.ts` and `project-seo.ts`, with images in `studio/public/work/`:
  - Tender, client work for HyperFlow, linked to tender-by-hyperflow.vercel.app.
  - Amoeba, pre-launch, linked to amoeba.family.
  - Tyche, pre-launch, not linked: its only address is a preview build.
- Emberline now leads with the public calculator site (emberline.cavies.studio, linked). The two pilot images moved into its gallery.
- vPawHook:
  - The Sepolia test site is gone (404), so the copy says the game has not launched and the pool has not opened.
  - New lead, formats and hook images in the site's current look. The two outdated images (`vpawhook-hooks.webp`, `vpawhook-race-formats.webp`) were removed.
  - Linked to vpawhook.com.
- Paperdash has shut down. paperdash.xyz no longer resolves, so it has no link. It leads with the arcade, and its captions say "captured while live".
- Reai copy: in a trial, with an assistant on each agent's own number and a central AI on Reai's company number.
- Smoke tests:
  - They check the first nine positions of the order.
  - They match honesty labels against the visible page, not meta tags.
  - They check the new and changed cases and that Paperdash is not linked.
- Provenance:
  - `studio/docs/portfolio-sources.md` has an 11 November section.
  - `docs/PROVENANCE.md` notes the Amoeba mascot's AI-assisted origin.
  - `studio/README.md` describes the new order and links, and says that `context` is not rendered.

**Decisions**
- The order above. Meow, 11 November 2026.
- Paperdash is shut down and its arcade can be showcased; Reai is in a trial with a central AI and an assistant for each agent who signs up. Meow, 9 November 2026 (desk answer in studio-os `DECISIONS.md`).
- Tender names HyperFlow in its role line and search title. Their own site reads "Tender by HyperFlow", and Meow asked for Tender at the top, but no written OK from HyperFlow is on file. A studio-os PENDING line asks Meow to confirm. (mine), 11 November 2026
- Tender's lead image ends above the landing page's live price, so no savings figure sits on the homepage. The copy leaves out HyperFlow's internal operations. (mine)
- vPawHook says "has not launched" rather than "deployed on Ethereum mainnet": before the opening, the portfolio says no more than vpawhook.com does. (mine)
- Not used, though captured:
  - Tyche's token page, which showed a third-party token's market data and its creator's address.
  - Emberline's validation page, whose pass count would read as an accuracy claim.
  - Emberline's drafting-support sentence, which would be a new public offer on the studio site and is Meow's call. (mine)
- Status lines (pre-launch, shut down, in a trial) sit in `description` or `approach`, because case pages do not render `context`. (mine)

**Open items**
- HyperFlow consent: if Meow or HyperFlow says no, drop "for HyperFlow" from Tender's role line and from its search title and description. Owner: Meow.
- Launch-day refreshes. Whoever runs each launch updates the case the same day:
  - Amoeba: its copy and images say pre-launch.
  - Tyche: preview build, no draw yet.
  - vPawHook: "the pool has not opened" becomes false at the opening.
- Tender changes often. Re-run the capture script in `research/screenshots/2026-11-11/tender/` (local, outside the repo) after the next site release.
- From the growth backlog item of 9 November, still open: the Rosewater series page, and contact@cavies.studio as the one enquiry address in the site schema. This PR did only that item's role lines.
- `meowttt7/grandpaw` README and AGENTS still describe testnet.vpawhook.com as a current site, and the repo has no provenance file.

**How to verify**
- From `studio/`, all passed on the branch: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:enquiry`, `npm run test:scope`, then `npx next start --port 3123` and `SITE_TEST_URL=http://127.0.0.1:3123 npm run test:smoke`.
- Desktop (1440) and phone (390) screenshots showed no page errors. They covered the homepage showcase (with Tender selected), Selected work, /work and seven case studies.
- Production after merge:
  - https://cavies.studio/work lists Emberline, Beigman Engineering, Reai, Tender, Amoeba, vPawHook, Tyche, Seitrace and Paperdash first.
  - /work/paperdash has no paperdash.xyz link.
  - /work/emberline links the calculator site.

**Links**
- PR: https://github.com/CaviesLabs/cavies-homepage/pull/33
- Research packages (briefs, manifests, capture scripts, raw captures): `research/screenshots/2026-11-11/` in the Cavies Studio workspace, outside this repo.
- Models: Opus 5.5 integrated and wrote the copy edits. Four Fable 5.2 helpers on dev2 and dev3 made the captures and draft copy. The Opus reviewer and the Haiku supervisor checked the PR.

---

## Studio privacy policy page at /privacy: 10 November 2026

**What shipped**
- A studio privacy policy at `/privacy` (PR #32, commits `f1f8a4c`, `50013df` and this entry). Before this the site had only per-game policies and `/privacy` answered 404.
- `studio/lib/studio-privacy.ts` holds the text (Version 1, effective 10 November 2026) and a small parser. `studio/app/privacy/page.tsx` renders it in the Oddly Orderly policy page's layout and styles (it imports `app/games/oddly-orderly/game.module.css`).
- The footer has a "Privacy" link, the sitemap lists `/privacy`, and the smoke test checks the sitemap entry.
- `docs/legal/privacy-policy-2026-11-10.md` is the dated copy of the published text. The studio template (studio-os `ops/legal/PRIVACY-POLICY-TEMPLATE.md`) asks for one per published version.
- Why: Google needs a privacy policy link before the consent screen of the internal YouTube uploader ("Cavies posting", Google Cloud project `cavies-posting`) can be published, and YouTube's API audit form asks for one. The next step, adding the link on the Google Auth Platform Branding page, is done in the studio-os thread.

**Decisions**
- Operator is "Tin Tran, trading as Cavies Studio", Australia; contact contact@cavies.studio; no postal address, no ABN. Meow, 10 November 2026.
- Meow approved the full text in the thread on 10 November 2026, including three lines the brief did not ask for: "We aim to reply within 30 days", the section "If we email you first" (outreach email), and the section "Links to other sites".
- The policy points to Cloudflare's Turnstile privacy notice instead of making its own claim about what the spam check stores in the browser. (mine), 10 November 2026
- Nekonnect is not linked under "Our games": its `/privacy` answered 404 on 10 November 2026. (mine)
- The text was checked against the code on 10 November 2026: the enquiry fields and Gmail delivery (`lib/enquiry-delivery.ts`), the hashed rate-limit ledger (`lib/enquiry-rate-limit.ts`), Turnstile (`components/enquiry-turnstile.tsx`), self-hosted fonts, no analytics script, no cookies in the live site's responses, and studio-os `growth/posting/` for the YouTube section (one scope, `youtube.upload`).

**Open items**
- No adviser has read the policy. It is not legal advice. Owner: Meow.
- The data-processing terms of Vercel, Cloudflare and Google were not read (the template asks for a dated check); only their privacy pages were confirmed to load. Owner: whoever next revises the policy.
- The Vercel project still has a Web Analytics record in its settings. Nothing on the site sends to it (no script, no package). Meow declined Web Analytics on 9 November 2026.
- When the site's behaviour changes (analytics, a new provider, accounts, a new game policy), update `studio/lib/studio-privacy.ts`, bump the version and date, and add a new dated copy in `docs/legal/`. The next template review is due 8 November 2027.

**How to verify**
- From `studio/`: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:enquiry`, `npm run test:scope`; then `npx next start --port <free port>` and `SITE_TEST_URL=http://127.0.0.1:<port> npm run test:smoke`. All passed before the merge.
- Production: `https://cavies.studio/privacy` answers 200 with the title "Privacy policy | Cavies Studio", and `https://cavies.studio/sitemap.xml` lists it. The result of the check after the merge is reported in the task thread; if it had failed, a newer entry above would say so.

**Links**
- PR: https://github.com/CaviesLabs/cavies-homepage/pull/32
- Page: https://cavies.studio/privacy
- Dated copy: `docs/legal/privacy-policy-2026-11-10.md`

---

## State of the site and studio files added: 9 November 2026

**What shipped**
- This entry and the thin studio files: root `CLAUDE.md`, `docs/HANDOFF.md`, `docs/PROVENANCE.md`. Docs only; no code, config or dependency changed. The app is unchanged from `main` at `7900cfe`.
- State of the site before this change, from `git log` and `README.md`:
  - The Next.js app lives in `studio/`, deployed by the Vercel project `cavies/cavies-studio` (Root Directory `studio`, production branch `main`). Production domain is `https://cavies.studio`.
  - The old Cavies Labs site was removed from the repo root on 12 October 2026 (`11a7c43`, PR #21). Its last state is tagged `legacy-cavies-labs-site`.
  - Latest work, the Paperdash and Reai showcase, new projects and refreshed games, went in on 19 October 2026 (`548b998`, PR #22).
  - The site moved from `cavies.xyz` to `cavies.studio` on 22 October 2026 (`dfe69db`, PR #23). Enquiry notifications are sent from `contact@cavies.studio` (`171a929`, PR #25).
  - Oddly Orderly's own pages (game page, press kit, privacy policy, support) went in on 23 October 2026 (`3bc2aec`, `c814379`, `ca616bc`, PR #26). The policy text was extended on 24 October (`e9fc758`, `6b88087`, `d54f03c`, PRs #27 to #29) and on 3 November (`99af283`, PR #30).

**Decisions**
- `CLAUDE.md` is at the repo root and imports `studio/AGENTS.md` rather than copying it, because `next dev` rewrites that file's rule block. The repo's own rules are copied word for word from `studio/README.md` under "Repo rules". (mine), 9 November 2026
- `studio/CLAUDE.md` and `studio/AGENTS.md` are untouched. (mine), 9 November 2026

**Open items**
- `steamUrl` in `studio/lib/oddly-orderly.ts` is `null`. Set it when the Steam store page is public and the Steam buttons appear. Owner: Meow.
- `docs/PROVENANCE.md` has no rows yet. Rows come from the game repositories' own provenance records. Owner: whoever next touches game art.

**How to verify**
- From `studio/`: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:enquiry`, `npm run test:scope`. All pass on `main` at the time of this change.

**Links**
- PR: https://github.com/CaviesLabs/cavies-homepage/pull/31
- Docs changed: `CLAUDE.md`, `docs/HANDOFF.md`, `docs/PROVENANCE.md`
