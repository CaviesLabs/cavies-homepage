# "One press": the Cavies automation film

A 90 second film (26 shots, every cut on a beat of the music; animatic pass 2 of 2 Dec 2026) drawn in three.js and rendered frame by frame. Nothing here is part of the site build:
`studio/` does not read this folder. The target, the pitch and the round log are in the studio repo,
`growth/showcase/`.

The story cut (`--cut story`, pass 5 of 5 Dec 2026: 18 shots, 65.87 s) is described in "The story cut, pass 5" and
"The story cut, pass 4" below; the Cavies rep's first fur still is under pass 4. Getting it into fur (the trial of
5 Dec 2026, the split's join, the kept frames, the render plan) is "The story cut in fur, pass 5's trial"; round 2's
changes and the first group of shots in fur are "The story cut in fur, round 2"; Meow's four notes of 6 Dec 2026 (no corner clock, the sound, `overnight` cut: 17 shots, 61.87 s, and the last line) are under it.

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

## The two shots in fur (9 Dec 2026)

Brief: `growth/showcase/briefs/film-r9-fur-brief.md` in the studio repo. Meow on the animatic: "yep it's good, go
ahead". The cut, the captions and the staging stand, but for one change: the envelope in `next`.

- The envelope. It cannot rest where the pile was: nothing holds it up there, flat it cannot be read, and leaning it
  stands in front of the photo. It now drops onto the desk at x 0.5 and leans back on the laptop's lid (lean 1.22),
  clear of the frame, the phone and the button. On screen it spans x 855 to 1055; the frame starts at 1160. The label is
  larger than in the animatic. A light tap sounds as it tips onto the lid. The owner looks at it there. The helpers run
  to its right; lavender waits 0.3 nearer, facing us, and does not hop at the press, so its fur keeps off the button.
- `yes`, 86 frames: teal and ginger in fur, the cards rigid. Card time 18.2 s a frame, 26.5 min wall.
- `next`, 120 frames: the owner and the three helpers in fur. Card time 16.7 s a frame, 34 min wall (one full render
  thrown away when lavender moved).
- The light. Blender takes the state's `light`, so `LIGHT.afternoon` comes through as is. No new code was needed.
- Hops: `yes` and `next` render with `cavy_lib.configure(floor=-1.0)`, as done does, so no underside is cut flat.

The film: 19 shots, 116 beats, 1,993 frames, 66.43 s. Loudness -16.0 LUFS, true peak -2.6 dBTP, loudest second
-13.5 LUFS. The 17 other shots are r8's frames, hard-linked into `out/final-r9` (`assemble.py --cut story --r9 --link`).
Proof: one middle frame a shot is the same file as r8's, and its difference is 0, raw and with captions.

Checks: pierce `visible pairs left: 0 (reviewed and left: 37)`; check-screen `least 32.2 px`; `--title` `least
distance 87.6 px`; check-reach `next asked max 0.000 (within)`. Caption ink to fur: yes 190 px, next 25 px. In `next`
the owner's tuft comes to the dark pill's lower right corner (0 px) from 1433 to the end, below the type.

Kept: `out/final-r9/{yes,next}/layers/{blender,contact}/` (2.2 GB), to join again on a new plate with `--rejoin`.
Out: `Cavies Studio/output/showcase-2026-12/one-press-story-fur-r9.mp4`, `-sheet.jpg`, `-fixes.jpg`,
`story-fur-r9-shots/`.

As run, from this folder (heavy steps through `python ~/.cavies/job_slots.py --who "one-press film" --units 4 -- ...`):

```
python assemble.py --cut story --r9 --link
python render_shot.py --shot yes --cut story --r9 --final-root out/final-r9 --keep-layers
python render_shot.py --shot next --cut story --r9 --final-root out/final-r9 --keep-layers
python assemble.py --cut story --r9 --check
python assemble.py --cut story --r9 --out out/story/one-press-story-fur-r9-silent.mp4
node sound.mjs --cut story --r9 --launch --bedfile out/stylin-from-9s.wav --video out/story/one-press-story-fur-r9-silent.mp4 --out out/story/one-press-story-fur-r9.mp4
python loudness.py out/story/one-press-story-fur-r9.mp4
python sheet_r9_fur.py --out <folder> --png out/r9-fur-png
node check-pierce.mjs --cut story --r9
node check-screen.mjs --cut story --r9 --grow 14
node check-screen.mjs --cut story --r9 --title
node check-reach.mjs --cut story --r9
```

## Two shots for more clients (9 Dec 2026)

Brief: `growth/showcase/briefs/film-r9-animatic-brief.md` in the studio repo. Two shots go between `send-one` and
`done`. They are an animatic: the browser's own look, no fur. The other 17 shots are r8's fur frames, unchanged.

- `yes`, 5 beats, frames 1324 to 1409. Send-one's set from a little right and lower, in afternoon light. Under the
  Sent card a reply slides in: "Dana Whitlock", "Accepted.", "When can you start?". Teal and ginger, the two helpers of
  send-one, cheer in the same order. Caption "Reply the same day." (whole for 2.1 s). The page draws it as the view
  `reply`, because the old 90 s cut already has a view called `yes`.
- `next`, 7 beats, frames 1410 to 1529. All-night's camera, held still, in afternoon light, with a clear desk. The teal
  "New enquiry" envelope drops where the pile was, 0.7 s in, as in all-night. The owner looks up glad, rises and
  presses the button with the right paw: the pad rests on the cap's top and the cap goes down under it. The three
  helpers run and hop to the envelope. Caption "Room for more clients." (whole for 2.6 s). The seventh beat gives the
  run and hop room, and it keeps the music's bars whole (12 beats added, three bars).

The cut: 19 shots, 116 beats, 1,993 frames, 66.43 s (r8: 17 shots, 1,787 frames). Every cut is on a beat. No other shot
changed its length, camera or caption. The music plays beats 65 to 77 again from beat 77, joined by one 10 ms crossfade,
so every later beat, and the end card, falls 12 beats later as the picture does. Loudness: -16.0 LUFS, true peak
-2.6 dBTP, loudest second -13.5 LUFS.

The switch is `--r9` (node and python) and `?r9=1` (the page). Without it the story cut is r8: `assemble.py --cut story
--check` reads 17 shots, 1,787 frames, faults 0, and 16 stills drawn at a159f2c and now differ by render noise only.
Out: `Cavies Studio/output/showcase-2026-12/one-press-story-r9-animatic.mp4` and `one-press-story-r9-animatic-sheet.jpg`.

As run, from this folder (each through `python ~/.cavies/job_slots.py --who "one-press film" --units 4 -- ...`):

```
node passes.mjs --cut story --r9 --shot yes --dir out/r9-anim/yes --only clean
node passes.mjs --cut story --r9 --shot next --dir out/r9-anim/next --only clean
python assemble.py --cut story --r9 --check
python assemble.py --cut story --r9 --keep-overlay --out out/story/one-press-story-r9-animatic-silent.mp4
node sound.mjs --cut story --r9 --launch --bedfile out/stylin-from-9s.wav --video out/story/one-press-story-r9-animatic-silent.mp4 --out out/story/one-press-story-r9-animatic.mp4
python loudness.py out/story/one-press-story-r9-animatic.mp4
python sheet_r9.py --out <folder>
node check-pierce.mjs --cut story --r9          # visible pairs left: 0 (next's desk x owner reviewed, as all-night)
node check-screen.mjs --cut story --r9 --grow 14
node check-screen.mjs --cut story --r9 --title
node check-reach.mjs --cut story --r9
```

What the fur pass needs, if Meow accepts the look:
- `yes`, 86 frames: teal and ginger move (cheer and hop). The Sent card, the reply card and the set are rigid.
- `next`, 120 frames: the owner moves (looks up, rises, leans, the right arm reaches and presses) and all three helpers
  run and hop. The envelope, the button's cap, its glow and ring, and the window light are rigid or light only.
- The light is new: an afternoon sky and sun (`LIGHT.afternoon` in `src/day.js`), between send-one's day and done's
  late warm light. The Blender scenes need it matched.
- A guess of card time, at r8's rate of about 20 s a frame: 30 minutes for yes, 40 for next, plus the joins and passes:
  1.5 to 2 hours.

## Clips, round 3 (9 Dec 2026; pass b, 9 Dec: the `yes` window and the caption pill)

A fourth clip, "Room for more", from the r9 film's two new shots (`one-press-story-fur-r9.mp4`, accepted 9 Dec).
`clips.py --clip room-for-more` makes it from the r9 frames (`out/final-r9`, read through `assemble.py --cut story --r9
--sources`) and the r9 mix (`out/story/one-press-story-fur-r9.wav`, so the music's repeat of beats 65 to 77 is the film's
own). The three old clips still build from r8, as before: 411 frames (every fourth, both shapes) built with round 2's
`clips.py` (r3 commit c0f0545) and with this one are identical. The six accepted files are the same bytes (sha256 in `out/clips-r3-report.md`). Out, in
`Cavies Studio/output/showcase-2026-12/clips/`: `room-for-more-{square,upright}-r3.mp4` and `clips-r3-sheet.jpg`.

| clip | cut in beats | film frames (r9) | frames | seconds | sound |
|---|---|---|---|---|---|
| 4, Room for more | 70 to 89, then 109 to 116 | 1204 to 1529, then 1873 to 1992 | 446 | 14.87 | -16.4 LUFS, -1.6 dBTP |

**The cut.** It starts on `send-one`'s first frame (beat 70): the helpers sit alone, the laptop shut. Then `send-one`,
`yes` and `next` whole (to beat 89), then the end card from beat 109 to the film's end at 116.
- The join, 89 to 109. The music runs in four-beat bars from beat 0, and r9 keeps that phase (it adds 12 beats, three
  bars). 89 and 109 are both beat 1 of a bar, so the join keeps the bar (the other beats that keep it are 105 and 113).
- Why 109. The end card's beat 0 is at beat 106 (film frame 1822). 105 is still the photo, so it is not a card. At 109,
  card beat 3, the lockup and "We build the systems." are in, "You make the calls." lands on the cut and the call to
  action lands on beat 111, so the card builds in front of the viewer and is whole from beat 111.9 for the last 2.3 s.
  113 would show the whole card at once, with nothing landing (clip 1's reason for 96, not 100).
- Why start at 70, not 72 (the bar line). A start has no join to keep. Beat 70 is the shot's own first frame, so the
  Send card is seen coming in, the paw presses, and the card turns to Sent. 72 would lose the helpers' opening frame.

**Windows** (left edge of the 1080 px window in the 1920 frame; eased between points, seconds into the shot). The
Sent and reply cards (80 to 947) and the two helpers (987 to 1920) are 1820 px apart, so no one window holds both; two
shots glide. The brief allowed a slide only in `next`: this is a deviation, and the reason is the numbers.
- send-one: 840 to 0, from 0.1 to 1.5 s (film frames 1207 to 1249, at most 30 px a frame). The clip opens on the helpers
  whole (ginger 987 to 1453, teal and lavender 1413 to 1920). The window glides left as the paw comes in (frame 1256) and
  holds on the card: "Send P-0412 to Dana?" and the Send button at 1249, "Sent" from 1268, held to the cut (1.8 s).
- yes (pass b): 0 until 1.41 s, then 0 to 840 by 2.68 s (frames 1366 to 1404), held at 840 for the last 6 frames. At 840
  both helpers are whole and no word of the Sent card is in the frame (its "Lane" ends at 742); only blank card margins
  show at the left edge. The reply (Dana Whitlock, Accepted., When can you start?) lands at 1337 to 1349 and is whole
  (the window at or under the reply card's left edge, 73 at frame 1373) to film frame 1373: 0.8 s after it lands. The
  fastest step is 33 px a frame, over the 30 the brief asked: with the film's smoothstep ease, a 6 frame hold and the
  reply's 0.8 s, 840 px has 1.27 s, and 30 px would need 1.4 s (42 frames). The hops (1356 to 1370 and 1378 to 1388) are
  over before the window reaches the helpers, so the cheer is seen with the window mid glide, as in the first pass.
  (Pass a was 0 to 700 by 2.85 s: teal's purple back, 1780 to 1920, was cut and "ne" of "Lane" showed at the left.)
- next: 335 to 390 over the shot (0.4 px a frame, not seen). The owner's face (737 to 1118), the envelope on the lid
  (855 to 1055), the button (697 to 790), the photo frame (1158 to 1368) and the three helpers, from where they start
  (355) to where they stop (1410), all fit in the 1080 px; no real slide is needed. The helpers are small (about 150 px
  each).

**Captions.** The film's two lines and times, on the film's dark pill with cream type, 68 px, top left (the film's
panel caption for `next`; for `yes` the film's line is on the scrim at the bottom, but there the cards fill the bottom and
the helpers cross it in the glide, so it is on the pill too). "Reply the same day." fades in at 0.05 s into `yes`,
"Room for more clients." at 0.75 s into `next`. `send-one` has the film's own line ("Everything is one click.") in the
film; it is left out here: the brief names two captions, and the Sent card says the rest. Upright: in the paper band, 84 px
(the largest that fits "Room for more clients." in the band), with the small mark fading out before the end card.
Pass b, the pill: round 2 widened the pill with each word's own fade, so a word fading in sat outside it (`next`, clip
frame 236: "clients." in cream on the pale wall, the pill ending after "Room for more"). Now each word's room in the pill is
eased in over the 0.12 s before the word starts to show (`draw_pills(lead=...)`, set for the r9 clip only), so the pill is
never shorter than the words that show. `python clips.py --clip room-for-more --pillcheck` (no render) reads every clip
frame and says "no word past its pill on any frame". The three accepted clips use round 2's pill, which has the same
frame: the same check finds a word past its pill's edge on 13 frames of `one-button` (the list's first line), 12 of
`the-late-night` (all-night) and 8 of `the-evening-back` (the photo's line). They are not changed or rebuilt.

**Sound.** The film's mix for the same frames, one 10 ms equal power crossfade at the join, a 12 ms fade in (the music is
steady at the cut: rms 0.083 in the first 50 ms against 0.091 after), the film's own fade over the last four beats. The mix
over these frames is -17.8 LUFS with a hit of -3.0 dBTP. One gain to -16.0 would take that hit to -1.2 dBTP, over the
brief's -1.5, so the gain is held to +1.45 dB: the file reads -16.4 LUFS (within 0.5), true peak -1.6 dBTP (`loudness.py`).
The code does this only for the r9 clip. The join: the largest sample step within 20 ms of it is 0.21, the clip's 99.9th
percentile is 0.18.

```
python ~/.cavies/job_slots.py --who "cavies-film clips" --units 4 -- python clips.py --clip room-for-more --name r3
python clips.py --combine room-for-more --name r3                                         # the sheet, clips-r3-sheet.jpg
python clips.py --clip room-for-more --frames 0,70,146,205,325 --png out/clips/look      # a few clip frames as PNGs
python clips.py --clip room-for-more --pillcheck                                          # no word past its pill (any clip: --clip <name>)
python clips.py --clip room-for-more --windows out/clips/win.json                         # each shot's window: first, last, fastest step, hold
python loudness.py "../../../output/showcase-2026-12/clips/room-for-more-square-r3.mp4"
python assemble.py --cut story --check                                                    # 0 faults
python assemble.py --cut story --r9 --check                                               # 0 faults
```

## Clips, round 2 (8 Dec 2026)

Meow accepted clip 2, "One button", as the pattern on 8 Dec. Round 2 cut the other two clips on it and made every
caption fade in as the film's do. `clips.py --clip <clip>` makes each one; nothing new is rendered. Out, in
`Cavies Studio/output/showcase-2026-12/clips/`: `the-late-night-{square,upright}-r2.mp4`,
`the-evening-back-{square,upright}-r2.mp4`, `one-button-{square,upright}-r2.mp4` and one sheet, `clips-r2-sheet.jpg`.
Round 1's three files are kept as they were.

The music's beat k is at 0.1333 + 0.57147 k s, in four-beat bars from beat 0 (round 1 below).

| clip | cut in beats | film frames | frames | seconds | sound |
|---|---|---|---|---|---|
| 1, The late night | 0 to 24, then 96 to 104 | 0 to 415, then 1650 to 1786 | 553 | 18.43 | -16.0 LUFS, -3.1 dBTP |
| 2, One button | 40 to 70, then 98 to 104 | 690 to 1203, then 1684 to 1786 | 617 | 20.57 | -16.1 LUFS, -3.4 dBTP |
| 3, The evening back | 77 to 104 | 1324 to 1786 | 463 | 15.43 | -16.0 LUFS, -2.5 dBTP |

**Clip 1, the end card from beat 96.** 24, 96 and 100 are all bar lines. From 96 the lockup and "We build the systems."
are in, "You make the calls." lands on 97 and the call to action on 99, as in the film; the card is whole from beat
99.9, 2.4 s. From 100 it would be whole for 2.3 s but would arrive all at once.

**Windows** (left edge of the 1080 px window in the 1920 frame; eased between points, seconds into the shot). The end
card is at 420 in every clip, set again from its parts; round 2 lands each part on its beat as overlay.js does (the
lockup at the card's beat 0, the pitch's four words from beat 1, the second line at beat 3, the call to action at 5),
so clip 3 shows the whole build. A part that has landed is drawn exactly as in round 1.
- night-desk 312: the phone and "Dinner's getting cold" whole, the owner's face whole. The camera pushes in, and in the
  last frames the phone (294 to 519) and the face (to about 1392) need 1106 px, so the phone's left rim loses about
  18 px; its words stay in. The photo frame is cut at the end.
- split: no full-width frame of either half is kept (each half is the middle 956 px of its own view, story.js `SPLIT`;
  only the joined frame and its fur layers are on disk). So the square shows the halves one after the other, each
  956 px square crop scaled to 1080 (113.0 %): the home (x 0, top 70) to beat 11 (film frame 193), then the photo
  (x 964, top 90). Tried and not built: side by side as 540 px windows, where the chair or the family is cut and the
  photo frame is cut. Both are on the sheet.
- all-night 680: the owner (744 to 1151), the pile and its teal card (1053 to 1291), the window with the moon and the
  sun (1375 to 1755). The phone is cut.
- done 640 to 2.3 s, then 640 to 190 by 3.75 s: at the desk the "Overnight runs" screen (650 to 970), the three helpers
  (970 to 1655), the face and the wave (to 1720); then a slide left with the owner to the door (face 210 to 790 at
  film frame 1436). The screen reads from the start to 3.75 s.
- dinner 410: the three faces (420 to 1490) and the puppy (1165 to 1265). The owner's back and the partner's far side
  are cut.
- the photo (photo-end before its inner cut) 0: the frame (30 to 750) whole, the new photo with the owner in it.

**Captions.** The film's lines and times. Square: "No more late nights." and "No more" / "skipped dinners." 76 px,
bottom left on the film's scrim (pale ground). "Work piling up?" / "Life on hold?" and "No more" / "missed moments."
on the film's dark pill, cream type, 68 px, one pill a line: all-night top left (the accent line in lime italic, as
the film's panel has it), the photo top right (its wall is dark at night: mean 99, 83, 84). Upright, in the paper
band: one-line captions 86 px, two-line ones 75 px (the band holds two lines of 1.04; clip 2's list stays 73). The accent line is the
film's italic in wine.

**The fade.** Round 1's plain captions popped in: `draw_lines` drew with ImageDraw on the frame, which replaces pixels,
so only the lift moved. Now each line is drawn as a mask (the word's opacity in it) and laid on in ink, so it fades in
over 0.45 s as the film's do. Proof: every clip 2 frame built with round 1's code and with round 2's, compared. On the
501 frames where no caption is fading, the largest difference is 0 in both shapes; the 116 that differ are all inside a
fade.

**Sound.** The film's mix for the same frames, as in round 1: a 12 ms fade in, a 10 ms equal power crossfade at a join,
the film's own fade over the last four beats, one gain to -16 LUFS. Clip 3 starts on beat 77 in a quiet stretch where
the last note is dying away (rms 0.034 at the cut, 0.019 by 0.15 s, then the swell into beat 78), so its fade in is
150 ms. Clip 1's join (beat 24 to 96): the largest sample step near it is 0.16, the clip's 99.9th percentile is 0.16.

```
python ~/.cavies/job_slots.py --who "cavies-film clips" --units 4 -- python clips.py --clip the-late-night --name r2
python ~/.cavies/job_slots.py --who "cavies-film clips" --units 4 -- python clips.py --clip the-evening-back --name r2
python ~/.cavies/job_slots.py --who "cavies-film clips" --units 4 -- python clips.py --clip one-button --name r2
python clips.py --combine the-late-night,the-evening-back,one-button --name r2      # the round's one sheet
python clips.py --clip the-evening-back --frames 0,60,112 --png out/clips/look         # a few clip frames as PNGs
python loudness.py "../../../output/showcase-2026-12/clips/the-late-night-square-r2.mp4"
python assemble.py --cut story --check                                                   # the film: 0 faults
```

Each clip's own sheet goes to `out/clips/<clip>-<name>-sheet.png` (one frame a part in each shape, the covered areas,
390 px and full size, then the clip's own rows); `--combine` stacks them. Clip 2's r2 sheet is only the fade strip.

## Clips, round 1 (8 Dec 2026)

Clip 2, "One button", cut from the accepted film's own frames in two shapes. The target is in the studio repo,
`growth/showcase/clips/TARGET.md`. Nothing is rendered: `clips.py` reads the finished frames without captions
(`assemble.py --sources` says where each one is), lays the film's caption lines on again and takes the film's own mix
(`out/story/one-press-story-fur-r8.wav`). The film and its commands are unchanged (`--sources` is a new option, off by
default). Out: `Cavies Studio/output/showcase-2026-12/clips/one-button-{square,upright}-r1.mp4` and `one-button-r1-sheet.jpg`. Pass b (8 Dec) corrected three things in place under the same names: the list on a dark pill, one mark on the upright's
end card, the opening window. The sheet has one more row: the opening frame and the five list frames at full size.

**The cut.** Film frames 690 to 1203 (beats 40 to 70: the last beat of handover, press-one, go and the five list shots,
run on as in the film), then 1684 to 1786 (beats 98 to 104: the end card from just before the call to action lands to
the film's last frame). 36 beats, 617 frames, 20.57 s. The seat's cut was 35 beats (handover's last 2 beats, beats 39 to
70, then 100 to 104). It was changed because the music runs in four-beat bars from beat 0 (the low band is loudest on
beats 0 and 1 of each bar, 1.24 and 1.23 of the mean, against 0.62 and 0.91; chroma alike at a lag of 4 beats 0.77,
of 28 beats 0.73, of 30 beats 0.55). A jump from beat 70 to 100 lands half a bar off; 70 to 98 keeps the bar. With 98,
two beats of handover make 37 beats, 21.1 s, so the clip starts on beat 40, a bar line, with one beat of handover. That is
0.07 s over the brief's 20.5 s.

**Windows** (left edge of the 1080 px window in the 1920 frame; eased between points, seconds into the shot): handover
345 (pass b, was 140: the owner's head, 980 to 1410, was cut in half; now it and the small helpers are whole, and the
rep's face, eye at 435 to 475, stays in); press-one 380 (the card, the button and the paw's pad whole); go 0 to 250 over 1.9 s (follows the three as they run
in); list-draft 60; list-file 140; list-report 110; list-sheet 100, then 100 to 180 from 1.0 to 2.0 s; list-invoice 110;
the end card 420. list-sheet cannot hold the helper and the sheet whole (140 to 620 and 600 to 1390): the face stays
whole and the sheet's Check column is cut at its right edge.

**Captions.** The film's lines and word timing (overlay.js), in DM Serif Display and the film's ink. Square: "You press
one button." and "The cavies do the rest." 76 px, bottom left on the film's scrim. The list (pass b): 56 px on two lines
("Proposals. Filing. Reports." and "Spreadsheets. Invoices."), top left, in cream on the film's dark caption pill
(`.cap.panel .chip`: rgba(29, 23, 32, 0.82), padding, radius and shadow scaled from 80 px to 56 px: padding 10 28 15,
radius 21). One pill a line, 83 px high, 12 px apart, from x 36, y 28; each comes in with its line's first word and widens
as each word lands. On the scrim in r1 the ink type crossed the dark chair back and could not be read. The second pill
ends at y 207, above the invoice's firm name (y 237). At 390 px wide the type is 27 and 20 px. Upright: 86 px and the list 73 px, in the paper
band, left at 64 px, clear of the right 130 px. The end card set again for the square from its parts: the lockup (mark
100 px, cavies.studio 54 px), "We build the systems." 86 px, "You make the calls." 56 px, "Get your time back now" 70 px
in its lime pill, landing on its beat with the film's easing; the three helpers are the frame's own.

**Upright layout.** The seat's start (mark 260 to 330, caption 360 to 520, picture 540 to 1620) changed: the picture
500 to 1580, the caption band 336 to 492, the lockup at 262 (mark 60 px, word 44 px). Lifted 40 px so the end card's
helpers' faces stay above the apps' bottom 400 px. Pass b: the band's lockup fades out over the half beat before the end
card, so the end card's own lockup is the only mark there.

**Sound.** The film's mix for the same frames: a 12 ms fade in, a 10 ms equal power crossfade at the cut (70 to 98),
the film's own fade over the last four beats, one gain of -0.30 dB. The mp4s: -16.1 LUFS, true peak -3.4 dBTP
(`loudness.py`).

```
python ~/.cavies/job_slots.py --who "cavies-film clips" --units 4 -- python clips.py      # both shapes, the sheet (about 80 s)
python clips.py --frames 0,60,513 --png out/clips/look                                    # a few clip frames as PNGs
python loudness.py "../../../output/showcase-2026-12/clips/one-button-square-r1.mp4"
python assemble.py --cut story --check                                                    # the film: 0 faults
```

## Two small faults of r7 (8 Dec 2026)

The seat read r7 and found two things r7 brought in. The film is `one-press-story-fur-r8.mp4`; the proof of the first,
r7 beside r8 at 1230, 1250 and 1300 in the same crop, is `one-press-story-fur-r8-fixes.jpg`.

1. **send-one, the caption's full stop against ginger's fur** (1204 to 1323). Cause: r7's pair (teal (3.9, 0.05),
   ginger (2.62, -0.6)) left the full stop of "Everything is one click." 23 px from ginger's fur by its left foot and
   cheek. Fix (story.js `send-one`): the pair moves 0.04 right together, teal (3.94, 0.05), ginger (2.66, -0.6). The
   caption, the camera, the card and the paw are r7's. Probed first in the browser mask pass: the bare body 32.0 px from
   the ink in r7, 43.7 px after the move (the fur reaches about 9 px past the body here). The least distance from the
   caption's ink (overlay alpha over 128, dark) to the fur (the Blender layer's alpha over 0.03) over the whole shot:
   r7 23.0 px (frame 1253), r8 34.5 px (frame 1228); with alpha over 0.005, 22.4 and 34.2.
2. **handover, the case's landing sound** (604 on). The case is down when the shot opens, but r7 still played its
   landing: the `wood` cue at 0.55 s (sfx/impacts/wood-v2, -10 dB, at 20.68 s). Fix (sound.mjs): that cue is gone; its
   turn is still counted, so every later wood cue keeps its r7 take. Nothing else in the mix changed.

The film: 1,787 frames, -16.0 LUFS integrated, true peak -2.8 dBTP, as r7. Per second (momentary, short term), r7 then
r8: 19 s -15.1, -15.4 and the same; 20 s -15.9, -15.3 and the same; 21 s -14.7, -14.8 and -14.8, -14.8; 22 s -14.8,
-14.3 and the same; 23 s -15.9, -14.5 and the same. No second differs from r7 by more than 0.1 LU.
`assemble.py --cut story --check`: 0 faults. `check-pierce.mjs --cut story`: `visible pairs left: 0 (reviewed and left: 36)`.
The overlay of send-one drawn again is the same as r7's, pixel for pixel.

**How r8 was made.** `bash out/r8-render/retry.sh send-one` (`python render_shot.py --cut story --shot send-one
--final-root out/final-r8 --keep-layers`), then `bash out/r8-film.sh` (r7-film.sh with send-one's overlay frames moved
aside, the r8 names) and `python loudness.py out/story/one-press-story-fur-r8.mp4 --json out/r8-loud.json`.
`assemble.py` reads `R8` (send-one) from `out/final-r8/`; the rest as r7 read it.

## The check's pairs that show (8 Dec 2026)

The seat read r6's fur frames at the check's 36 pairs in view and found six that show; Meow added a seventh ("hand
piercing table here", his picture `r6-notes/1-hand-through-table.png`). The film is `one-press-story-fur-r7.mp4`. The
proof of each, r6 beside r7 at the same frame and crop, is `one-press-story-fur-r7-fixes.jpg`.

1. **go, ginger into the pile and the laptop** (807 to 861). Cause: ginger's run line (helper1, r4) ended at
   (1.3, 0.25), 0.51 inside the pile, and passed 0.26 into the laptop's front. Fix (story.js `go`): it runs from
   (-0.5, 0.68) to (0.7, 0.85) and stops left of the pile, nose clear, in front of the laptop.
2. **go, the three through each other** (793 to 841). Cause: r4's three lines lay 0.3 to 0.54 into each other. Fix: the
   lines start and end 1.65 apart (teal from (-3.85, 1.6), lavender from (-2.3, 0.95)), so the bare bodies are clear
   and the fur may touch. Their order and timing are r4's.
3. **send-one, the pair through each other and the photo frame** (1204 to 1323). Cause: round 2's teal (3.9, -0.7)
   stood 0.37 into ginger (2.85, -0.35) and went 0.48 into the photo frame in its hop. Fix: teal (3.9, 0.05), ginger
   (2.62, -0.6), turned 0.3 more to the camera so its face stays right of the caption's end. Side by side, both faces
   whole, both clear of each other and the frame.
4. **list-draft, the enquiry through the draft sheet** (868 to 870). Cause: the card flew in a plain arc from the pile
   to the mouth, through the sheet standing in front of the pile. Fix: main.js `feed` takes a `via` point (a curve
   through it in place of the arc); the enquiry swings forward round the sheet's right edge and across its front.
5. **done, the chair and the owner into the wall and the door** (1410 to 1443). Cause: the way out (day.js `EXIT`)
   ended on the wall (z -4.8); the hops ran 0.53 past its end, and he turned side on (3.36 wide) in the gap between the
   desk's back (z -1.75) and the door's face (-4.72), which is narrower; the chair rolled back 0.2 as it turned. Fix:
   he hops on facing us (2.71 deep) until past the desk's left end (x -5.16), comes forward clear of the knob, turns to
   the door over the last 0.55 of the way and stops there, his nose 0.4 from it, in view to 1443. Three hops of 0.18
   (were four of 0.22) end on the way's end. The chair rolls forward 0.15 as it turns. The door stays shut.
6. **done, teal's straight lower edge** (1390, 1430). Cause: cavy_lib's floor clamp: every fibre is held at or above
   0.004 in the model's own frame, so the coat's underside is cut flat, and that flat cut shows whenever the body is off
   the ground in a hop. Fix: `cavy_lib.configure(floor=-1.0)` for done only (family_film.py), so the fibres hang round
   below the body. After: the underside is round in both frames. Left: a small step in the outline beside the right
   foot, where the lavender helper meets it, the same in r6 and r7 (likely the join's matte between the two); its
   45 minutes were spent.
7. **handover, the rep's arm through the desk top** (604 to 626; the check had it as hidden, desk x rep 0.288). Cause:
   standing at the desk's left end, the rep's shoulder is 0.83 under the desk top and 0.4 outside its end; a straight
   arm to the case on the desk cuts the corner. No pose reaches the case over the top. Fix: the case is down when the
   shot opens (`down = 1`) and the rep's paws rest at its sides, as they did from 0.9 on before. The paw does not rest
   on the case: it cannot reach it. A step or stool for the rep is an option for Meow, not built.

**The check.** `check-pierce.mjs` and `src/pierce.js`:
- In view, for a pair with a furred body in it (owner, rep, partner, child, pup, helpers, paw): a crossing point
  counts when it is in the frame, with a margin of the fur's length (`FUR` 0.15) on screen, and no solid prop is in
  front of it on the camera's ray; bodies do not count as in front, and the ray may stop up to `FUR` short. Pairs of
  props keep r6's test (`--strict` runs r6's test for every pair). On r7's code, 10 pairs moved from hidden to in view.
- The meant pairs are measured too. `MEANT_DEPTH` records each one's depth; one deeper by more than 0.05 (`GROWTH`) is
  printed as VISIBLE again.
- `REVIEWED`: the pairs in view read against the fur frames and left, with the shot, the frames, the frame read and the
  reason. One deeper than recorded by more than 0.05 is VISIBLE again.
- Every pair in view and every hidden pair with a furred body (61 in all) was read against the fur frame at its deepest
  frame in view (the deepest overall when hidden). The hidden furred ones are all behind the laptop, under the desk top
  or out of frame. The seat's list of pairs that do not show was read the same way: agreed on each.
- The last line on r7's code: `pairs 87: meant 15, hidden 36, reviewed 36; visible pairs left: 0 (reviewed and left: 36)`.
  The full list: `out/r7-render/pierce-list.txt`.

Reviewed against the fur film and left (shot, pair, depth, frames, frame read, why):

| shot | pair | depth | frames | read | why |
|---|---|---|---|---|---|
| night-desk | desk, owner | 0.262 | 0-123 | 62 | seated: under the desk top, behind the laptop |
| split(left) | room(set-K), pup | 0.103 | 124-243 | 124 | the pup's feet sink into the rug's pile |
| all-night | desk, owner | 0.599 | 244-415 | 296 | seated: under the desk top, behind the laptop |
| call | desk, paw | 0.440 | 416-501 | 470 | the arm comes up from below the frame |
| call | paw, pile | 0.174 | 416-501 | 464 | the arm passes in front of the pile; fur covers it |
| handshake | desk, owner | 0.078 | 502-603 | 540 | the body's edge under the desk top; fur covers it |
| handshake | desk, rep | 0.077 | 502-603 | 506 | the body's edge under the desk top; fur covers it |
| handover | desk, owner | 0.267 | 604-706 | 646 | seated: under the desk top, behind the laptop |
| handover | desk, helper0 | 0.508 | 604-666 | 666 | one frame, still in the case as it climbs out |
| handover | desk, helper2 | 0.120 | 604-652 | 652 | one frame, climbing out of the case; fur covers it |
| handover | helper0, helper1 | 0.311 | 604-690 | 690 | deep only while packed in the closed case; in view at 690 only, fur meets fur |
| handover | helper0, helper2 | 0.244 | 604-652 | 652 | deep only while packed in the closed case; in view at 652 only, fur meets fur |
| handover | helper1, helper2 | 0.290 | 604-706 | 670 | deep only while packed in the case; in view side by side on the desk, fur meets fur |
| handover | button, case | 0.062 | 636-648 | 636 | the button sits in the open case |
| handover | helper2, button | 0.065 | 654-654 | 654 | one frame under the lifted button; fur covers it |
| press-one | photo-frame, paw | 0.517 | 735-777 | 769 | the blurred arm passes in front, at the frame's top edge |
| press-one | paw, story/Shape#1995 | 0.048 | 763-763 | 763 | one frame, the paw on the button's ring |
| list-draft | desk, helper2 | 0.055 | 874-892 | 874 | feet 0.055 into the desk, under the caption and its blur |
| list-draft | pile, draftS | 0.248 | 878-882 | 882 | the finished paper comes out of the pile top |
| list-file | desk, helper0 | 0.055 | 940-954 | 944 | feet 0.055 into the desk, under the caption and its blur |
| list-file | helper0, fileF | 0.035 | 986-986 | 986 | one frame at the file's edge; fur covers it |
| list-report | pile, reportS | 0.208 | 1005-1015 | 1005 | the finished paper comes out of the pile top |
| list-report | desk, helper2 | 0.055 | 1009-1023 | 1017 | feet 0.055 into the desk, under the caption and its blur |
| list-sheet | pile, sheetS | 0.217 | 1073-1073 | 1073 | the finished paper comes out of the pile top |
| list-sheet | desk, helper0 | 0.055 | 1077-1091 | 1087 | feet 0.055 into the desk, under the caption and its blur |
| list-sheet | helper0, sheetS | 0.083 | 1117-1123 | 1117 | the sheet's edge at the cheek; fur covers it |
| list-invoice | pile, invS | 0.192 | 1142-1142 | 1142 | the finished paper comes out of the pile top |
| list-invoice | desk, helper1 | 0.054 | 1146-1160 | 1152 | feet 0.055 into the desk, under the caption and its blur |
| send-one | paw, story/Extrude#2064 | 0.065 | 1268-1274 | 1270 | the paw on the send button, a press |
| done | desk, owner | 0.566 | 1324-1408 | 1342 | seated, behind the three helpers |
| done | owner, clr-laptop | 0.599 | 1324-1408 | 1338 | seated, behind the three helpers |
| done | clr-screen, result-1 | 0.149 | 1340-1342 | 1340 | the result card leaves through the screen's lower edge (meant) |
| done | clr-screen, result-2 | 0.151 | 1372-1376 | 1372 | the result card leaves through the screen's lower edge (meant) |
| done | helper0, helper2 | 0.040 | 1396-1436 | 1396 | fur meets fur (0.04) |
| done | clr-screen, result-3 | 0.149 | 1406-1408 | 1406 | the result card leaves through the screen's lower edge (meant) |
| dinner | room(set-K), pup | 0.100 | 1444-1546 | 1444 | the pup's feet sink into the rug's pile |

**How r7 was made.** Blender through `render_shot.py` (out/r7-render/retry.sh, into `out/final-r7/`, layers kept):
go and send-one whole; handover 604 to 631, list-draft 864 to 874, done 1375 to 1443. Everything else is r6's.
`assemble.py` reads `R7` and `R7_FRAMES` from `out/final-r7/` at today's frame numbers. The overlay of handover, go,
list-draft, send-one and done was drawn again. The sound is r6's: the case's landing sound at handover's start now
plays with no landing in view (the case is already down).

```
node check-pierce.mjs --cut story --json out/r7-scratch/pierce-new.json
node check-pierce.mjs --cut story --strict --json out/r7-scratch/pierce-strict.json
node check-pierce.mjs --cut story > out/r7-render/pierce-list.txt
node check-reach.mjs --cut story
node check-screen.mjs --cut story --grow 14
node check-screen.mjs --cut story --title
bash out/r7-render/retry.sh handover --frames 604-631   # python render_shot.py --cut story --shot <s> --final-root out/final-r7 --keep-layers
bash out/r7-render/retry.sh go
bash out/r7-render/retry.sh list-draft --frames 864-874
bash out/r7-render/retry.sh send-one
bash out/r7-render/retry.sh done --frames 1375-1443
bash out/r7-film.sh                                     # assemble.py --check, the film, the sound, the sheets
python loudness.py out/story/one-press-story-fur-r7.mp4 --json out/r7-loud.json
```

The film: 1,787 frames, 59.567 s, -16.0 LUFS integrated, true peak -2.8 dBTP, every second's loudness as r6's.
`assemble.py --cut story --check`: 0 faults. `check-reach.mjs --cut story`: worst 1.345 against the limit 1.35 (night-desk,
as before). `check-screen.mjs --cut story --grow 14`: every helper more than 14 px off the screen's text in all 120
frames (least 32.6). `--title`: no card over the title (least 87.6 px). The join's fur-against-mask flags in done (the
owner, 1377 to 1443, iou 0.66 to 0.78) are the same frames and sizes as r5 and r6's; send-one's (the paw leaving the
frame's edge, 1231 to 1305) are the paw going out of frame.

## Meow's note on r5 (7 Dec 2026)

Meow's words on `one-press-story-fur-r5.mp4`: "there's a paper piercing the box here on the ground" (his picture:
`r5-notes/1-paper-through-box.png` in the showcase output folder, a crop of `handshake`). The film is
`one-press-story-fur-r6.mp4`.

**A. The paper.** Cause: the `lean` card in story.js's pileup (r4) stood at (2.42, 0.42, FZ + 1.08), tilted 0.35 and
turned 0.3: it stood 0.233 into the lower stacked box and 0.063 into the open box (the check below). Fix: it leans on the
lower stacked box, set from that box's own transform: its top back edge 0.004 off the lid's front at height 0.80, its
foot 0.026 up (on the floor sheet under it), its right edge left of the box's label, its left part past the box's corner,
in front of the open box. The check finds nothing it passes into, at a tolerance of 0.002 as at 0.03.

**B. The check of things through things** (the method change: three passes in a row failed on this kind of fault, each
found by Meow). `node check-pierce.mjs --cut story [--shots a,b] [--step 2] [--tol 0.03] [--json f]`, src/pierce.js.
In the film's own three.js scene, every shot of the story cut at its first, middle and last frame and every second frame
between (a pose change lasts longer than that; both halves of the split), each pair of visible solid things that pass
into each other by more than 0.03 (about 4 px at the office framings): every mesh's own triangles in world space, a BVH
each; for a pair whose boxes meet, both surfaces sampled about 0.02 apart; a closed mesh's inside by ray parity (two of
three rays), the depth by the nearest point of its surface; an open sheet (the floor, a label, the shade) by side, the
depth the lesser of the two sides' reach. Visible: a point where the two surfaces cross is in the frame (in the split,
in its half's strip, the right half once it shows) and the camera's ray reaches it first, to within 0.05. Bodies are the
bare browser bodies, the clay stand-ins the Blender bodies are posed from: the fur (about 0.15) and the feet's felt (0.04)
may brush past them, and the fur may hide or widen what the bare body shows. Left out as meant (pierce.js's header):
parts of one model; a held thing and its holder (`userData.heldBy`); a helper and the case; the paw and the button it
presses; a card on its way into a helper's mouth (`userData.eaten`, main.js `feed`); a set and the ground under it;
two figures' paws in each other (the handshake). Things drawn without depth (glows, the moon and sun discs) are not
things. One run: 974 frames in 11 minutes.

The run on r6's code: 83 pairs, 47 hidden, **36 visible**. That is more than 8, so this pass fixed A only and the list
goes to the seat. Shot, pair, deepest depth, its frame, the frames where the camera sees it (count), first seen at (px):

| shot | pair | depth | frame | seen | px |
|---|---|---|---|---|---|
| night-desk | desk, owner | 0.262 | 70 | 0-60 (31) | 1029,658 |
| all-night | desk, owner | 0.599 | 296 | 244-415 (65) | 1029,658 |
| call | desk, paw | 0.440 | 470 | 416-501 (45) | 900,1026 |
| handover | desk, owner | 0.267 | 646 | 638-706 (35) | 1315,586 |
| handover | desk, helper0 | 0.508 | 666 | 666-666 (1) | 791,682 |
| handover | desk, helper2 | 0.120 | 604 | 652-652 (1) | 712,677 |
| handover | helper1, helper2 | 0.290 | 622 | 670-670 (1) | 1001,486 |
| handover | button, case | 0.062 | 636 | 636-636 (1) | 685,640 |
| handover | helper2, button | 0.065 | 654 | 654-654 (1) | 774,459 |
| press-one | photo-frame, paw | 0.517 | 769 | 735-739 (3) | 1500,50 |
| go | helper0, helper2 | 0.537 | 793 | 793-841 (15) | 458,442 |
| go | helper1, helper2 | 0.301 | 797 | 795-831 (9) | 596,433 |
| go | clr-laptop, helper1 | 0.257 | 831 | 807-861 (24) | 851,372 |
| go | helper1, pile | 0.508 | 831 | 823-861 (20) | 1315,508 |
| list-draft | enquiry, draftS | 0.254 | 868 | 868-870 (2) | 971,456 |
| list-draft | desk, helper2 | 0.055 | 874 | 874-892 (7) | 330,959 |
| list-draft | pile, draftS | 0.248 | 882 | 878-882 (2) | 668,714 |
| list-file | desk, helper0 | 0.055 | 944 | 940-954 (5) | 308,970 |
| list-file | helper0, fileF | 0.035 | 986 | 986-986 (1) | 619,581 |
| list-report | pile, reportS | 0.208 | 1005 | 1005-1015 (2) | 883,666 |
| list-report | desk, helper2 | 0.055 | 1017 | 1009-1023 (6) | 375,971 |
| list-sheet | pile, sheetS | 0.217 | 1073 | 1073-1073 (1) | 692,686 |
| list-sheet | desk, helper0 | 0.055 | 1087 | 1077-1091 (6) | 313,967 |
| list-sheet | helper0, sheetS | 0.083 | 1117 | 1117-1123 (4) | 631,486 |
| list-invoice | pile, invS | 0.192 | 1142 | 1142-1142 (1) | 819,694 |
| list-invoice | desk, helper1 | 0.054 | 1152 | 1146-1160 (5) | 283,962 |
| send-one | photo-frame, helper0 | 0.478 | 1286 | 1272-1286 (8) | 1662,537 |
| send-one | helper0, helper1 | 0.365 | 1284 | 1204-1323 (61) | 1430,645 |
| done | desk, owner | 0.566 | 1342 | 1396-1400 (3) | 1496,654 |
| done | clr-screen, result-1 | 0.149 | 1340 | 1340-1342 (2) | 853,569 |
| done | clr-screen, result-2 | 0.151 | 1372 | 1372-1376 (3) | 852,570 |
| done | clr-screen, result-3 | 0.149 | 1406 | 1406-1408 (2) | 850,570 |
| done | room(set-O), clr-chair | 0.150 | 1410 | 1410-1443 (18) | 1497,464 |
| done | room(set-O), owner | 0.589 | 1436 | 1440-1440 (1) | 723,638 |
| done | set-O/RoundedBox#479, owner | 0.600 | 1438 | 1440-1443 (3) | 617,354 |
| dinner | room(set-K), pup | 0.100 | 1444 | 1444-1546 (53) | 1188,1024 |

Read with the frames: the owner seated into the desk's back edge (night-desk, all-night, handover, done) is the belly
behind the desk top; the call's paw is the forearm coming up through the desk to hold the phone (a kept shot); the
helpers through each other in go and send-one are their runs and the press; helper1 runs into the pile and the laptop in
go; the list shots' feet 0.055 into the desk top and the finished thing coming out through the pile's top are kept r2
shots; the results cards start inside the run screen (they come out of it); the swivel chair rolls 0.15 into the wall
from 1410; the owner walks through the wall beside the door at the end of done (the door does not open); the pup's
feet 0.1 into the home floor. Hidden (47): among them the owner's belly into the laptop (done, all-night), the seated
owner and his chair, helpers in each other inside the case, the home chairs' legs 0.06 to 0.1 into the rug.

**C. Two faults left from r5.**
- The title in done. Cause: each results card rose from the screen's middle on an arc 1.2 high, edge on, across the
  title: all three of them (1344 to 1348, 1377 to 1381, 1410 to 1414; `node check-screen.mjs --cut story --title`,
  new: each card's outline on screen against the title's band). Fix (story.js `RUN_SRC_Y`, `RUN_LIFT`): they leave from
  the screen's lower edge on an arc 0.4 high. After: no card over the title in any of the 120 frames, the nearest
  87.6 px. done's 53 frames whose plate changed (1340 to 1356, 1372 to 1389, 1405 to 1422) are joined again from r5's
  kept layers.
- The teal's hard lower edge (1390, 1430). Not a join matter: joined again with `join.py --debug`, the visibility matte
  is 1 over the cut and the fur layer's own alpha (the Blender EXR) ends in the straight line. Left; it needs Blender.

**How r6 was made.** The pileup is in the plate. Plates of the six pileup shots were drawn with r5's code (a checkout at
72d6bb3) and r6's: press-one and go differ only by 1 level on at most 158 pixels (GPU noise; the sheet is out of
frame), so they are kept. night-desk changes in frames 0 to 50 (the sheet at the frame's bottom edge until the push
takes it out), all-night, handshake and handover in every frame. The patch (`patch_plate.py`: the new plate's pixels
where the plates differ, only where the finished frame equals its old plate, grown by 8 px) was tried on the three shots
with no kept layers and failed its proof on all three: changed pixels under the fur's and contact shadow's reach
night-desk 161,782, all-night 454,461, handshake 2,081,764 (the join darkens the floor round the boxes). So they were
rendered again in Blender: all-night and handshake whole, night-desk 0 to 52. handover was joined again whole from kept
layers (604 to 665 r5's, 666 to 706 r4's, hard links in `out/final-r6/handover/layers/`); done's 53 frames from r5's.
`assemble.py` reads `R6` and `R6_FRAMES` from `out/final-r6/`.

RENDER_NOTES

```
node check-pierce.mjs --cut story --json <f>
node check-screen.mjs --cut story --title
bash out/r6-render/retry.sh handshake            # python render_shot.py --cut story --shot <s> --final-root out/final-r6 --keep-layers
bash out/r6-render/retry.sh night-desk --frames 0-52
bash out/r6-render/retry.sh all-night
bash out/r6-render/retry.sh handover --rejoin
bash out/r6-render/retry.sh done --rejoin --frames 1340-1356,1372-1389,1405-1422
python assemble.py --cut story --check
bash out/r6-film.sh
python loudness.py out/story/one-press-story-fur-r6.mp4 --json out/r6-loud.json
```

## Meow's two notes on r4 (7 Dec 2026)

Meow's notes on `one-press-story-fur-r4.mp4`, with his three pictures in the showcase output folder, `r4-notes/`. The
film is `one-press-story-fur-r5.mp4`: r4's cut, with split, done and dinner rendered again and handover 604 to 665
joined again. Everything is story cut only (`STORY`, or a view only the story cut has); the old 26-shot cut still runs
(`passes.mjs --shot munch --frames 400 --only plate,mask,state`).

**A. The chairs** (the split's left half, and dinner). Cause: the feet hung 0.36 over the seat's front edge, below the
cushion (r4's `FEET_DOWN`), and the bodies sat low into the seats. Measured on r4 with the 3D check: the feet up to
0.66 under the cushion top, the seat -0.15, the chair backs -0.235, the daughter's body -0.109. Fix (day.js; sets.js
`homeChair(sc, deep)`):
- The story's home chairs are 0.45 deeper, growing backward, so the front edge stays where it was. Their parts are tagged
  `seat`, `cushion`, `legs` and `back`, and the check reads each part.
- The owner's and partner's places are 0.1 further out (x ±4.24).
- The feet rest on the cushion at the body's front (`FEET_ON`, `seatFeet` corrects the lift for the lean).
- The daughter's slump leans less and no longer drops.

The 3D check now also prints each member's lowest body and foot point (`LOW` lines). Numbers after, the least over the
checked frames (split 124 to 243 and dinner 1444 to 1546; first, middle and last frames and every pose change). The body's
low point is measured against the cushion top (world y 1.43); every other column is the nearest distance.

| | body low | feet low | cushion | seat | legs | back | other chairs | table | pot | plates |
|---|---|---|---|---|---|---|---|---|---|---|
| split: partner | +0.045 | +0.029 | +0.030 | +0.189 | +0.728 | +0.081 | +1.897 | +0.092 | +1.821 | +0.721 |
| split: child | +0.006 | +0.032 | +0.007 | +0.166 | +0.563 | +0.485 | +2.012 | +0.264 | +1.253 | +0.329 |
| dinner: owner | +0.070 | +0.031 | +0.032 | +0.192 | +0.732 | +0.288 | +1.904 | +0.141 | +2.125 | +0.784 |
| dinner: partner | +0.069 | +0.031 | +0.032 | +0.191 | +0.738 | +0.069 | +1.909 | +0.102 | +1.911 | +0.746 |
| dinner: child | +0.080 | +0.042 | +0.042 | +0.203 | +0.590 | +0.257 | +2.101 | +0.354 | +1.307 | +0.479 |

Each foot's low point lies over its own cushion's top face (the nearest top-face sample 0.010 to 0.041 away; samples are
about 0.05 apart). The nearest member to the table is the partner's foot, at the felt's length (0.04).

**B. The helpers off the run screen** (done, 1324 to 1443). Cause: r4 stood ginger in front of the screen, inside the
text block in every frame (down to -66 px), and teal's hops crossed it (-20 px). Fix (story.js, the `'after-evening'`
pose): from the left teal (-1.45, 1.45), lavender (-0.15, 1.0), ginger (1.15, 0.5), all inside the desk (x ±3.9, z -0.5
to 1.55); teal's hop is lower (`popH` 0.45, main.js), and ginger stays clear of the photo and the owner's wave. New check:
`node check-screen.mjs --cut story` draws the mask pass for every frame of done, projects the screen's text block
(story.js `runBlock`, `film.screenBlock`), and prints each helper's least distance to it in pixels. All 120 frames
are clear by more than 14 px (the fur's reach). The least is 32.6 px (teal, 1432), and no frame has a helper inside the
block. Ginger's outline reaches x 1683 at most; the photo's faces start at about 1740.

**C. The owner at the door.** Cause: day.js hid the owner once the walk was 78 percent done. The story keeps the owner
shown (`!story`), so the owner is in every frame through 1443 (the check's owner box, frame by frame).

**D. The grains** (handover). Cause: a helper waiting in the case stands 1.3 under the desk top, and its crest's tips
came up through the desk in front of the case as grey grains. They show from 604 to 665, not only to 608. Fix (join.py,
no new render): a helper 1.2 or more under its ground is cleared from the fur layer. A first try at 0.5 also cleared the
teal helper at 666, which is rising out of the case at 0.83 under, and left a dark shadow. At 1.2, 666 joins identical
to r4 (0 pixels differ). Handover 604 to 665 are joined again from r4's kept Blender layers; against r4 only the area
round the case changes (5 to 660 pixels a frame).

**How assemble reads r5.** `assemble.py`: `R5 = ('split', 'done', 'dinner')` read from `out/final-r5/<shot>/`, and
`R5_FRAMES` (604 to 665) read from `out/final-r5/handover/`. The other shots are read as r4 read them, from
`out/final-r4/` and `out/final-story/`. The 14 kept shots' plates against r4's code (commit 8228402) differ by 0 in
47 of 48 plates; list-invoice 1203 differs by 1 level on 1 pixel.

**The film.** `bash out/r5-film.sh`. It moves the overlay cache's frames for split, done and dinner aside (343 frames) so
assemble draws them again, then runs assemble, `sound.mjs` and `sheet.py` as r4 did. The 343 frames drawn again equal
r4's exactly. Loudness: -16.0 LUFS integrated, -2.8 dBTP true peak, as r4; no second more than 0.3 LU off r4.
`assemble.py --cut story --check`: 0 faults. ffprobe: 1,787 frames, 59.57 s, 1920x1080, 30 fps.

Commands as run (each under `out/r5-render/retry.sh`, which starts the run again when it fails; it resumes):

```
python render_shot.py --cut story --shot split --final-root out/final-r5 --keep-layers
python render_shot.py --cut story --shot dinner --final-root out/final-r5 --keep-layers
python render_shot.py --cut story --shot done --final-root out/final-r5 --keep-layers
python render_shot.py --cut story --shot handover --frames 604-665 --final-root out/final-r5 --rejoin --keep-layers
node check-screen.mjs --cut story --grow 14 --json <f>
bash out/r5-film.sh
python loudness.py out/story/one-press-story-fur-r5.mp4 --json out/r5-loud.json
```

Seconds a frame (work, not waiting; RTX 4090, three shots sharing the GPU lock):

| shot | passes | Blender | join |
|---|---|---|---|
| split (left half) | 2.9 | 23.2 | 4.9 |
| done | 9.0 | 31.8 | 17.8 |
| dinner | 4.7 | 30.8 | 10.0 |
| handover (rejoin) | 3.8 | none | 15.1 |

Left as it was: in done, around 1374 to 1382, a results card leaving the screen smudges the word "runs". It is in r4,
and in Meow's picture.

## Meow's eight notes (7 Dec 2026)

Meow's notes on `one-press-story-fur-r3.mp4` (studio-os `growth/showcase/TREATMENT-3.md`, "Pass 5"; his pictures in the
showcase output folder, `r3-notes/`). Slice 1 of 2: the code, the trial frames in fur and three sheets
(`one-press-story-fur-r4-trial.jpg`, `one-press-desk-r1-sheet.jpg`, `one-press-story-r4-trims.jpg`). Slice 2 renders.
Everything here is the story cut only (`STORY`, or a view only the story cut has); the old 26-shot cut still renders.

**The 3D check** (new, notes 1 and 7). `film.clear()` (main.js) spreads points over the surfaces of the visible objects
named `clr-*` (the office lamp, laptop, chair and run screen; the home table, its pot, its plates and the three home
chairs), in world space, at most 6,000 an object. `passes.mjs --only clear` writes them per frame (`clear.json`), and
`blender/family_film.py --clearance <clear.json> --nofur --density 0.05` poses the Blender bodies exactly as for the
render and prints, per frame, the signed distance from each body's skin to each object (negative: inside; inside is
told by ray crossings piece by piece, so it holds where a piece's normals face inward, as the scarf's do). It renders
nothing. The coat stands about 0.15 off the skin (0.22 x 1.2 long, leaning); the feet's felt 0.04.

```
node passes.mjs --cut story --shot done --dir <d> --only state,clear --frames 1384,1386,...
python C:/Users/Meow/oo-ml/gpu_lock.py --who "cavies-film blender" -- "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" \
  -b -P blender/family_film.py -- --state <d>/state.json --out <d>/x --clearance <d>/clear.json --nofur --density 0.05
```

1. **Bodies on the table** (home-wait in the split, and dinner). Cause: the seats were 0.1 to 0.3 into the table's edge
   (measured: the daughter -0.24 into the table, -0.30 into the pot, -0.31 into her plate; the partner -0.13; the owner
   -0.14 at dinner), the pot stood behind the table's middle, in front of the daughter, and her chin rested on her
   paws on the table. Fix (day.js `PLACES_R4`, `POT_R4`, `PLATES_R4`, `FEET_DOWN`): the owner's and partner's seats
   0.35 further out, the daughter's 0.45 back; the pot in the middle of the table at 0.85, plates at (-1.95, -0.45),
   (1.95, -0.45) and (0, -1.8), each 0.14 or more from the table's edge, 0.18 or more from the pot and its handles;
   the feet let down 0.36 over the seat's edge (the state now carries `feet` to Blender), their tops 0.1 under the
   table top; at 9:47 PM the daughter slumps with her paws in her lap, her ears dropping flat, her head sinking toward
   her side of the table. Measured after: table 0.065 or more (the feet, under its underside), plates 0.27 or more, pot
   1.15 or more, in every checked frame of both shots. The only contact left is each member with its own chair (the
   back against the chair back; the daughter's feet and the partner's scarf at the seat's front, up to 0.23).
2. **The moon.** Cause: the moon was painted into the night sky's texture with its crescent shadow, on a plane seen at
   a slant, so it was neither round nor full. Fix (story.js): the moon and the sun are discs of their own facing the
   camera behind the window (`placeDiscs`), a full pale cream moon with three soft craters and a soft glow, a round sun;
   the hills on their own plane in front; their paths keep clear of the window bars. Measured on browser frames
   (`discdiff`, a render with and without the discs): every frame with the whole disc in the pane reads moon 94 x 94
   and sun 102 x 102, within 1 px. The moon still passes behind the window's centre bar for 0.6 s and sets behind the
   hills, as a moon does.
3. **Drawers.** The desk's grooves and handles are hidden in the story cut (day.js). In their place (story.js,
   `pileup`): two stacked archive boxes and an open one with folders, loose sheets, a wine bin of paper balls that
   fills through the night (4, then up to 8), sticky notes along the top's front edge (right half only: go's caption
   is bottom left); labels "P-0412". Shown in night-desk, all-night, handshake, handover, press-one and go; gone in
   done. The kept shots are unchanged: their plates against r3's code at the first, middle and last frame of call,
   the five list shots, send-one, photo-end (six frames) and the split's right half differ by 0, or by 1 on at most
   123 pixels, which two renders of r3's own code also differ by (GPU noise).
4. **The caption on the door.** Measured on the frame where the caption is complete (543 and 639), from the baseline
   (y 267) to the door's top: handshake 4 px (its "y" touched the door), handover 33 px. Fix: the handshake's framing,
   aimed 0.32 higher (story.js `HS_Y`); the captions are as they were. After: 33 px and 33 px; across every frame of
   both shots the nearest ink, descenders included, is 18 px or more above the door.
5. **The paw in the button.** Cause: the press came in from the viewer's side nearly level, and the pad was placed by
   its tip along the forearm, so with a level forearm the pad's lower half sat inside the cap. Fix: the owner's paw
   comes down from the far side, top right (he sits behind the desk), steep, so the pad faces down onto the cap and
   the near rim stays in front of it; it rests (main.js `doPress`, `rest`): the pad's lowest point, from its ellipsoid
   at that frame with the press squash, 0.08 over the cap top (the felt is 0.067 long), and the cap sinks under it.
6. **Helpers at the desk's edge.** Feet against every desk edge, from the state (cavy.js's four feet, a body 1.3
   wide): r3's least margins were -0.19 (ginger over the left end in done), -0.08 (teal at the front in handover),
   0.04 (teal in go). Fix (story.js): the case 0.3 further in and the helpers leave it from its inner half; the wait
   spots and go's run lines further back from the front edge; done's ginger 0.95 in from the left end. After: 0.67 or
   more for every helper in every frame of done, go and handover (the need: 0.65).
7. **The owner through the lamp.** Cause: his way to the door was a straight line 2.13 from the lamp's stem, his
   half width 1.68 plus the shade's 0.64, mid hop as he passed: head and ears went into the shade (-0.155), and the
   swivel chair's back swept through him as it turned (-0.57). The room behind the desk (its back edge z -1.75 to the
   wall) is narrower than he is side on (3.36) but not facing us (2.71). Fix (day.js, story only): off the chair he
   turns to us and hops sideways along a bent way (`EXIT`) behind the lamp, low beside it, then turns to the door; the
   leap is shorter and lower; the chair turns with him while he sits and rolls 2.2 away to the right as he leaves.
   The done lamp lights fur only down through its shade (a spot, the state's `shade`), so nothing passing beside the
   shade is lit from a hand away. After, from the frame he leaves the seat (1410) to the door: chair 0.3 or more, lamp
   0.2 or more, run screen 1.8, helpers 2.1, laptop 0.03 on that first frame and 0.27 or more after. Before 1410 he is
   seated and r3's overlaps stay (his belly reaches the laptop's back edge as he shuts the lid, up to -0.5).
8. **The cut** (shots.js, assemble.py, sound.mjs; the table below). night-desk 8 to 7 beats, all-night 12 to 10 (its
   night runs 1.28 times as fast after its first 1.8 s, `src/night.js` `AN`, so the clock, the sky, the bin and its
   cues finish; "Life on hold?" comes at `ALL_NIGHT_TURN`, 3.83 s, and stands whole 1.29 s), dinner 7 to 6. 104
   beats, 1,787 frames, 59.57 s; the end card's fallback is not used. Kept shots are posed at their stored frame's own
   time in whole frames (`was`; the float time once flipped list-draft's typing step), and list-file and list-sheet,
   a frame longer on today's grid, hold their last stored frame. The r4 shots are read from `out/final-r4/<shot>/` at
   today's numbers (`R4` in assemble.py). The sound's cues come from the same shot list; all-night's are mapped
   through `AN_INV`; `RIDE`'s night points follow `DUCK.a`, its other points are the track's own loud stretches.

| shot | r3 beats | r3 frames | r4 beats | r4 frames | r4 range | r4 picture |
|---|---|---|---|---|---|---|
| night-desk | 8 | 142 | 7 | 124 | 0-123 | render again |
| split | 7 | 120 | 7 | 120 | 124-243 | render again (right half unchanged) |
| all-night | 12 | 205 | 10 | 172 | 244-415 | render again |
| call | 5 | 86 | 5 | 86 | 416-501 | kept (r3 467-552) |
| handshake | 6 | 103 | 6 | 102 | 502-603 | render again |
| handover | 6 | 103 | 6 | 103 | 604-706 | render again |
| press-one | 5 | 85 | 5 | 86 | 707-792 | render again |
| go | 4 | 69 | 4 | 69 | 793-861 | render again |
| list-draft | 4 | 69 | 4 | 68 | 862-929 | kept (r3 913-980) |
| list-file | 4 | 68 | 4 | 69 | 930-998 | kept (r3 982-1049, its last frame twice) |
| list-report | 4 | 69 | 4 | 68 | 999-1066 | kept (r3 1050-1117) |
| list-sheet | 4 | 68 | 4 | 69 | 1067-1135 | kept (r3 1119-1186, its last frame twice) |
| list-invoice | 4 | 69 | 4 | 68 | 1136-1203 | kept (r3 1187-1254) |
| send-one | 7 | 120 | 7 | 120 | 1204-1323 | kept (r3 1256-1375) |
| done | 7 | 120 | 7 | 120 | 1324-1443 | render again |
| dinner | 7 | 120 | 6 | 103 | 1444-1546 | render again |
| photo-end | 14 | 240 | 14 | 240 | 1547-1786 | kept (end card from 1616) |
| **total** | **108** | **1,856** | **104** | **1,787** | 59.57 s | 999 frames to render |

**The fur trial** (slice 1): one frame for each note, in fur, through every stage, the final frames into
`out/r4-trial/<shot>/` (scratch; the captions were laid on for the sheet as `assemble.py` lays them). Frames: split
200 (home-wait), all-night 300 (the moon), handshake 543, handover 639 (the captions' last whole frame), press-one 764
(the deepest press), done 1340 (helpers), 1418 and 1424 (the owner's nearest pass to the lamp), dinner 1525 (the peak of
eating). `out/r4-scratch/trial.sh` runs, for each, `render_shot.py --cut story --shot <shot> --frames <n> --stage
passes|blender|join --no-queue --final-root out/r4-trial`: the passes and the join under `job_slots.py --who
"cavies-film render" --units 4`, Blender under `gpu_lock.py --who "cavies-film blender"`. Seconds a frame: Blender 12 to
51 (the home's build is 33 to 36 of that, once a run), the join 7 to 11, the passes under a second. Seen in fur: the
moon 92 x 92 px at its edge; at 1418 the owner's glasses rim passes behind the shade's edge (the shade is drawn in
front, as in the browser's own depth: the shade 18.1 to 18.3 from the camera, the rim 19.6); the press pad on the cap,
the near rim whole; the daughter's chin over the pot at dinner, her face above it at 9:47 PM.

**Slice 2, the render.** The r4 shots in full, each `python render_shot.py --cut story --shot <shot> --final-root
out/final-r4` (it queues its own stages): night-desk 124, split 120, all-night 172, handshake 102, handover 103,
press-one 86, go 69, done 120, dinner 103 frames, 999 in all. Extrapolated from the trial: Blender about 20 s a frame
(about 5.5 hours), the join about 8 s (about 2.2 hours, beside it under the queue). Then, as r3 was made (`out/r3-film.sh`),
`python assemble.py --cut story --keep-overlay --out out/story/one-press-story-fur-r4-silent.mp4` (the kept shots from
their stored frames, the r4 shots from `out/final-r4/`) and `node sound.mjs --cut story --launch --bedfile
out/stylin-from-9s.wav --video out/story/one-press-story-fur-r4-silent.mp4 --out out/story/one-press-story-fur-r4.mp4`.

**Slice 2, as made.** The film is `one-press-story-fur-r4.mp4` (1,787 frames, 59.57 s, 1920x1080, 30 fps), its sheet
`one-press-story-fur-r4-sheet.jpg`, the strips in `story-fur-r4-shots/` and the two fixes on
`one-press-story-fur-r4-fixes.jpg`, in the showcase output folder.

- **Fix A, the moon's glow** (story.js `placeDiscs`, all-night only). Cause: each disc and glow is a plane that faces the
  camera, set 0.05 in front of the sky picture; the camera sees the sky at a slant, so the far side of the plane went
  behind the sky and failed the depth test there: a straight slanted edge across the glow (the sun's glow had it too).
  Fix: each plane slides toward the camera along its own line of sight, scaled by the same factor, so it is drawn at
  the same place and size, until its whole round extent stands 0.03 or more in front of the sky; it stays well behind
  the wall and the window frame, so the frame, the bars and the hills still cut it. Read on browser frames of all-night
  at every tenth frame (244 to 415) and in fur from 244 to 415: a whole round halo, cut only by the frame, the bars
  and the hills. night-desk and the split's left half show the night sky with no disc and no glow. The kept shots'
  plates against r3's code (first, middle and last frame of call, the five list shots, send-one, photo-end and the
  split's right half): 0, except list-file's last frame, 1 pixel by 1 level.
- **Fix B, the press pad** (tried, not kept). The pad's face is square to the forearm, so the pad lies within 25
  degrees of the cap top only when the forearm stands within 25 degrees of upright. On this camera "New enquiry" sits
  straight above the button: a forearm that steep (tried at seven directions, the browser paw read on plate and mask)
  crosses the label's last letters at the deepest press and after it, before the fur adds its 0.15. A wrist (the pad
  tilting on the forearm's end) needs `PressPaw` split in Blender (the pad, its felt and the forearm are one built
  piece) and the browser paw to match: more than the hour this was given. Slice 1's pose is kept (the pad rests on the
  cap top, the near rim whole); it meets Meow's words.
- **The render.** Three runs side by side so the GPU never waited on a shot's start: done, split, handover, night-desk;
  dinner, handshake, go; all-night and press-one from the fix A commit. Each was cut at the harness's two hours and
  started again (`render_shot.py` resumes; a cut run leaves its Blender chunk and join running with no parent: stop them
  by PID before the restart, or the chunk is rendered twice). Blender, seconds a frame as measured: press-one 9.2,
  all-night 13.2, night-desk 13.5, dinner 19.9, go 22.0, handover 25.1, handshake 26.2, done 26.8; the join 6 to 9.5;
  the passes 1 to 3.6. 03:00 to 08:45, 5 h 45 min of wall time.
- **The overlay cache.** `assemble.py --keep-overlay` reads `out/story-overlay/overlay/NNNN.png` by frame number only.
  r3's 1,856 frames were still there, so the first r4 assembly laid r3's captions on r4's frames (the call's caption on
  the handshake). They are moved to `out/story-overlay-r3/`; delete `out/story-overlay/` whenever the cut changes.
- **The sound.** Every cue comes from the new cut: 139 cues, each inside its shot, the last at 56.97 s; all-night's
  through `AN_INV` (its "Life on hold?" light at 3.83 s, was 4.47). Measured on the film (`loudness.py`): integrated
  -16.0 LUFS, true peak -2.8 dBTP, loudnorm linear at +2.91 dB; no second over -13.0 momentary (the loudest -13.8, at
  26 s and 37 s), short-term at most -14.1 (r3 -14.1). The end of the night into the call (the cut now at 13.87 s, was
  15.57) and the end card (in at 53.87 s, was 56.17), momentary / short-term:

  | s | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 |
  |---|---|---|---|---|---|---|---|---|---|
  | r3 M | -14.5 | -17.4 | -16.2 | -16.3 | -16.8 | -16.0 | -14.8 | -14.7 | -16.5 |
  | r3 S | -15.6 | -15.4 | -15.4 | -15.6 | -15.6 | -15.7 | -15.8 | -15.3 | -15.6 |
  | r4 M | -14.9 | -17.4 | -16.2 | -16.2 | -16.5 | -16.0 | -14.8 | -14.6 | -16.3 |
  | r4 S | -15.9 | -15.8 | -15.7 | -15.5 | -15.5 | -15.6 | -15.7 | -15.3 | -15.6 |

  | s | 51 | 52 | 53 | 54 | 55 | 56 | 57 | 58 | 59 |
  |---|---|---|---|---|---|---|---|---|---|
  | r3 M | -16.1 | -15.9 | -16.5 | -19.2 | -18.0 | -13.9 | -15.0 | -15.2 | -15.3 |
  | r3 S | -16.3 | -15.9 | -16.1 | -16.4 | -16.9 | -16.1 | -15.4 | -14.9 | -15.0 |
  | r4 M | -16.3 | -15.9 | -16.4 | -18.4 | -18.1 | -14.3 | -15.0 | -17.2 | -24.6 |
  | r4 S | -16.4 | -15.9 | -16.1 | -16.1 | -16.6 | -16.0 | -15.4 | -15.1 | -16.5 |

  The call: no step; short-term stays within 0.4 LU from 12 s to 18 s. To listen for: 55 s to 56 s still rises 3.8 LU
  momentary, the track entering its loudest bars, now 2.1 s after the end card comes in (the music is not re-timed).
- **Faults seen and left.** handover 604 to 608: the grey grains on the desk by the case (r3's blobs) are still there.
  Cause: helper 2 (index 2 in the Blender layer) waits inside the case and its crest tips stand out under the case's
  bottom, where the browser's case does not cover them (416 px at x 690 to 828, y 653 to 684 in 605); from 612 the case
  covers them.
- The old 26-shot cut still draws (`passes.mjs --shot munch --frames 400`).

```
bash out/r4-render/chain.sh done split handover night-desk     # each: python render_shot.py --cut story --shot <s> --final-root out/final-r4
bash out/r4-render/chain.sh dinner handshake go
python render_shot.py --cut story --shot all-night --final-root <film>/out/final-r4    # from a checkout at fix A; then press-one
python assemble.py --cut story --check
bash out/r4-film.sh                                             # assemble --keep-overlay, sound.mjs, sheet.py --name r4
python loudness.py out/story/one-press-story-fur-r4.mp4 --json out/r4-loud.json
```

## The story cut in fur, round 2: four changes and group A (6 Dec 2026)

The whole render is three groups. Group A is `split`, `all-night`, `call` and `handshake`; the browser passes of every
other shot that needs fur were captured in the same pass, so groups B and C start at Blender. Before the render, four
changes (the seat's two from the trial, and Meow's two notes of 6 Dec):

- `call`: the paw holds the phone from behind. `CALL_PAW` and `CALL_DIR` in `story.js` place the paw in the phone's
  frame, behind its lower third and well back of it (the fur paw is pink felt all round and a little larger than the
  stand-in's pad, so nearer placements showed pink at the phone's edge), and the forearm runs down and toward the camera
  under the phone's bottom edge and out of the frame (`fore` 9). Nothing of the paw is in front of the screen. A forearm
  that went down and away met the desk in view, and one that came toward the camera higher up crossed the red button.
- `handshake`: `faceCam` (new, `poseFigure` and the state, the fur only): the head turns its face toward the camera, to
  `FACE_MAX` from it, the eyes keep the rep. In profile the glasses stood off the face; turned, they sit on it. Only the
  handshake sets it (`HS_FACE` 1), so the owner's look in every other shot is as it was, and the paws meet as before.
- The press's magic, slightly more: ten sparkles (was eight), half as large again, each alive about 0.8 s (was about
  0.47 s); the rim's lime glow at full strength from the hit to the cut (it settled to 0.45 by 0.9 s); the ring a little
  brighter (opacity `(1 - k)^0.95`, was `0.95 (1 - k)^1.3`). The soft glow of `go` and the button glow lamp's strength
  are as they were (the lamp follows the rim, so it is at full to the cut too).
- The end card: the address in a pill again, smaller than the lime "Get your time back now". `?url=1` a lime pill (as
  before pass 4), `?url=2` a wine pill with paper-coloured text (the default), `?url=3` an ink outline, `?url=0` pass 4's
  plain text (`overlay.js`, `.end.p4.u1|u2|u3 .url` in `style.css`). It comes in where the address came in. Overlay only.
  Later on 6 Dec, on Meow's word ("perhaps we don't need cavies.studio at the bottom, instead cavies studio at the top
  becomes cavies.studio"): `?url=4` the lockup at the top reads "cavies.studio" and nothing stands under the call to
  action, `?url=5` the same with a larger lockup, `?url=6` larger with ".studio" in ink (the default now, the seat's
  pick until he points). Sheet: `one-press-endcard-r2-sheet.jpg`.

Sheets in the studio's showcase output folder: `one-press-story-fur-r2-fixes-a.jpg` (the call, the handshake and the
press before and after, in fur) and `one-press-endcard-r1-sheet.jpg` (the end card's last frame with each address).

A fix found on the way: `passes.mjs`, `render.mjs` and `check-reach.mjs` started Vite with `port: 0`, which Vite reads as
its default 5173. With another thread's server on 5173 the page load timed out (twice, at `done`'s state). Each now
takes a free port of its own, `strictPort`, no HMR socket.

Commands as run on 6 Dec 2026:

```
node render.mjs --cut story --stills 15.6,17.7,18.35          # the call's paw, placed by eye on the animatic
node render.mjs --cut story --stills 65.8333 --q "&url=1"      # and 2, 3, 0: the end card sheet
python render_shot.py --cut story --shot call --frames 531 --stage passes|blender|join --no-queue --final-root out/trial-r2
    # (and handshake 568,629, press-one 816; blender under the GPU lock): the fixes sheet
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- "C:/Program Files/Git/bin/bash.exe" out/r2-passes.sh
    # for each shot: python render_shot.py --cut story --shot <shot> --stage passes --no-queue
    # (split, all-night, call, handshake, the five lists, overnight; then done, handover, press-one, go and
    # photo-end --frames 1805-1975 in a second job, out/r2-passes-rest.sh)
python render_shot.py --cut story --shot split --stage blender  # takes the GPU lock itself; then all-night, call, handshake
python ~/.cavies/job_slots.py --who "cavies-film join" --units 2 -- "C:/Program Files/Git/bin/bash.exe" out/r2-join-a.sh
    # for each of the four: python render_shot.py --cut story --shot <shot> --stage join --no-queue
```

Group A, measured (RTX 4090, 128 samples; Blender one call a shot under the GPU lock, its scene build included):

| shot | frames | Blender | a frame | join |
|---|---|---|---|---|
| split (left half; the right half is plates) | 142-261 | 27 min | 13.4 s | 14 min (7.0 s a frame) |
| all-night | 262-466 | 40.5 min | 11.9 s | 14.5 min (4.3 s) |
| call | 467-552 | 12 min | 8.3 s | 6.5 min (4.4 s) |
| handshake | 553-655 | 40 min | 23.3 s | 7.5 min (4.4 s) |

About 2 hours of card time for 514 frames. The passes took about 1.3 s a frame and about 75 GB for the 15 shots (the
depth pass is 33 MB a frame); group A's were removed after its joins, and the other eleven shots' 48 GB stay in
`out/story-work/<shot>/` with each shot's state (photo-end: frames 1805 to 1975). Faults left: `call`, a single faint fur fibre lies on the phone's lower bezel, above its
bottom edge, in every frame (the join shows it though Blender puts it behind the phone; steady, it moves with the
phone); the join's check flags the call's paw in every frame (offset 47 px from the stand-in's mask, the fur forearm
being thinner at the wrist), which is expected. The strips are in the output folder's `story-fur-r2-shots/`.

Group B and C from here, the passes already in `out/story-work/<shot>/` (one GPU lock call a shot, each under two hours):

```
python render_shot.py --cut story --shot list-draft --stage blender     # ... list-file, list-report, list-sheet, list-invoice, overnight, done
python render_shot.py --cut story --shot photo-end --frames 1805-1975 --stage blender
python render_shot.py --cut story --shot handover --stage blender       # then press-one, then go (layers kept)
python ~/.cavies/job_slots.py --who "cavies-film join" --units 2 -- <a script of: render_shot.py --cut story --shot <shot> [--frames ...] --stage join --no-queue>
```

### Group C and the film (6 Dec 2026)

The last four renders, three fixes, and the whole story cut in fur with captions and sound:
`one-press-story-fur-r2.mp4`, its sheet `one-press-story-fur-r2-sheet.jpg` and the strips in `story-fur-r2-shots/` (the
four new shots, the kept `night-desk`, `send-one`, `dinner`, and fresh `call`, `done`, `list-sheet`), in the studio's
showcase output folder. ffprobe: 1920x1080, 30 fps, 1,976 frames, 65.867 s, an AAC stream. Loudness -15.7 LUFS.

| shot | frames | Blender | a frame | join |
|---|---|---|---|---|
| photo-end (the end card) | 1805-1975 | 38 min | 13.3 s | 22 min |
| handover | 656-758 | 46 min | 26.7 s | 14 min |
| press-one | 759-843 | 15 min | 10.5 s | 7 min |
| go | 844-912 | 24 min | 21.2 s | 5 min |

The fixes:

- `call`, the fibre on the phone's bezel. The cause was not the blur's radius alone: the family's hold rule in
  `blender/join.py` tested pixels outside the fur at "nothing" (shown), so on the phone the visibility flipped from
  shown to hidden on the fur's own outline, and the blur of the cut lifted the outline's fibres into view. Now
  (`--fill-clear`, 0.25, with `--matte-fill`) a pixel outside the fur where a prop stands clearly in front of the nearest
  fur depth is hidden, so the cut follows the prop's edge. A prop held into the fur (a mug, within 0.25) keeps the old
  rule. Frame 520 before and after: 303 pixels change, all on the bezel. On handover (660, 668) it changes about 350
  pixels, by at most 8 of 255: it takes away the same kind of ghost (the outline of the owner's hidden paws on the desk's
  front, faint fibres on the desk leg by the rep). The shots joined before today keep those faint ghosts.
- `done`, the owner turning away. The face's parts stood off the head in profile and past it, and the skin inside the
  eyes' fibre holes read as see-through fur. `faceAway` (fur only, like `faceCam`; `day.js` sets it in the story cut once
  the owner starts to leave, the stand-in is unchanged): once the face is more than 55 degrees off the camera
  (`FACE_AWAY` in `family_film.py`, from frame 1582) the glasses, eyes, nose and mouth are hidden and the eye holes are
  closed, so the face's fur is solid; the cheeks' pink eases out between 45 and 90 degrees (`family_lib.py` keeps the
  coat without the blush, from the same random numbers, so every other render is unchanged). Frames 1577 to 1614 were
  rendered again (passes, Blender, join). The neighbouring-frame numbers match group B's (the same spikes, 1581 the turn
  itself and 1615 the cut), so the switch at 1582 adds no jump.
- `list-sheet`, the numbers: each result is its input times its factor to two places and the total is their sum
  (19.96, 4.10, 8.04, 29.14, 9.94; total 71.18; `gridTex` with `totals` only, so the old cut's sheet is unchanged).
  Passes, Blender (13 min) and join again.
- The sound: the tap for the address under the call to action is gone (nothing lands there since `?url=4`); 144 cues.

Faults left (by shot and frame):

- `handover` 656 to 660: a row of small grey blobs on the desk beside the case, gone by 661 (a contact shadow in
  blocks, by its look). 656 on: a few faint fur fibres show on the case's lid where the rep's paw is behind it.
- `press-one` about 785 to 809: three pink toe beads stand just off the front of the press paw, before it lands. The
  join's check flags the paw in every frame (offset 31 to 79 px from the stand-in's mask; no fur measured at 772 to 774),
  as with the call's paw.
- `done` 1581: the last frame with the face on (46 degrees off the camera); the glasses' near rim is at the head's edge.

Commands as run (the scripts are in `out/r2c-*.sh`; a stage skips frames already in `out/final-story/<shot>/`, so the
fixes ran with `--final-root out/r2c-<shot>` and were copied over):

```
python render_shot.py --cut story --shot photo-end --frames 1805-1975 --stage blender   # then handover, press-one, go
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- bash out/r2c-passes.sh
    # done --frames 1577-1614 and list-sheet: --stage passes --no-queue --final-root out/r2c-<shot>
python render_shot.py --cut story --shot list-sheet --stage blender --final-root out/r2c-sheet
python render_shot.py --cut story --shot done --frames 1579-1614 --stage blender --final-root out/r2c-done
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- bash out/r2c-join-1.sh   # and -2, -3, -4:
    # render_shot.py --cut story --shot <shot> [--frames ...] --stage join --no-queue [--final-root out/r2c-<shot>]
python assemble.py --cut story --check
python assemble.py --cut story --keep-overlay --out out/story/one-press-story-fur-r2-silent.mp4
python assemble.py --cut story --frames <the sheet's and strips' frames> --png out/r2c-png   # out/r2c-deliver.py make
node sound.mjs --cut story --launch --bedfile out/stylin-from-9s.wav --video out/story/one-press-story-fur-r2-silent.mp4 --out out/story/one-press-story-fur-r2.mp4
```

### Meow's four notes (6 Dec 2026)

Meow and his partner watched `one-press-story-fur-r2.mp4` and sent four notes. The film with them in it is
`one-press-story-fur-r3.mp4` (17 shots, 1,856 frames, 61.87 s), its sheet `one-press-story-fur-r3-sheet.jpg` and the
strips in `story-fur-r3-shots/`, in the studio's showcase output folder.

1. "let's remove the time from the top left corner entirely." The corner clock is never shown in the story cut
   (`CLOCK` in `overlay.js`; the scenes keep their own phone, wall clock and window). The old cut never had it.
2. "why does the sound volume suddenly increase at around 15-16 seconds in?" The parts, measured from 15 s to 16 s on
   r2 (momentary LUFS; `sound.mjs --stem bed|cues|pre` writes each part, `loudness.py` reads one value a second):
   - the bed jumped 5.5 dB: 4.4 dB of it the night's duck (0.6) let go in one frame at the cut to `call`, the rest
     the track itself, whose seconds 16 and 17 are its loudest of the opening (-9.6 and -9.4, about 1.3 dB over the
     seconds before);
   - the cues added nothing measurable: the two ring tones sit about 17 dB under the bed;
   - the single-pass `loudnorm` had raised its own gain through the quiet night, from 3.0 dB in the opening to 3.7 dB,
     and still held 3.4 dB at 16 s and 3.2 dB at 17 s, against a steady 2.0 dB from 27 s on.
   The fix (`sound.mjs`, story cut only): the bed's gain rides in straight lines in dB between points (`RIDE`), never
   a step: down to -1.9 dB (0.8) over 1.5 s as the night starts, held through the call, back to 0 from 17.5 s to
   20.5 s; and down 1.5 dB from 53.5 s to 55.5 s, into the track's loudest bars as the end card comes in (r2 rose
   4.6 LU from 55 s to 56 s). The ring tones are 3 dB lower. The loudness pass is `loudnorm` in two passes with
   `linear=true`: the mix is measured, then given one fixed gain; `sound.mjs` stops if loudnorm leaves linear mode.
   From 20.5 s to 28.5 s (the handover and the press, the track's loudest stretch of the first half) the bed comes
   back only to -0.8 dB, and to 0 by 31 s: the first r3 mix read -13.0 at 26 s, at the limit. No compressor or limiter.
   Measured on the finished film (`loudness.py`, the value ebur128 gives at each whole second): integrated -16.0 LUFS,
   true peak -2.6 dBTP, loudnorm linear at +2.85 dB; the loudest second 26 s at -13.6 momentary; from 14 s to 20 s at
   most -14.7 momentary and -15.3 short-term. Momentary / short-term, r2 then r3:

   | s | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 |
   |---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
   | r2 M | -16.0 | -15.1 | -17.2 | -19.5 | -18.1 | -18.1 | -18.5 | -17.7 | -12.4 | -12.4 | -14.5 | -13.8 | -14.8 | -14.5 | -14.4 |
   | r2 S | -16.1 | -15.9 | -16.5 | -17.0 | -17.7 | -17.5 | -17.4 | -17.4 | -16.5 | -14.5 | -13.8 | -13.5 | -13.8 | -13.8 | -13.7 |
   | r3 M | -16.2 | -14.2 | -14.5 | -17.4 | -16.2 | -16.3 | -16.8 | -16.0 | -14.8 | -14.7 | -16.5 | -15.3 | -15.7 | -15.0 | -14.9 |
   | r3 S | -16.3 | -15.9 | -15.6 | -15.4 | -15.4 | -15.6 | -15.6 | -15.7 | -15.8 | -15.3 | -15.6 | -15.5 | -15.4 | -14.9 | -14.4 |

   Still a rise to listen for: 55 s to 56 s goes from -18.0 to -13.9 momentary, where the track enters its loudest
   bars as the end card comes in (r2: -17.4 to -13.1).
3. The `overnight` shot ("The long runs go overnight.") is cut, with its caption and its cues. `send-one` cuts
   straight to `done`. `done` is 1376 to 1495, `dinner` 1496 to 1615, `photo-end` 1616 to 1855, its end card from
   1685. No Blender: the finished frames keep their numbers on disk, nothing was renamed. `stored` in `shots.js` gives
   the beat each moved shot's frames were numbered from (done 87, photo-end's end card 101) and `assemble.py` reads
   frame n from n - (a - stored); `dinner` and photo-end's photo were already read through `was`. On today's grid the
   end card's beat falls almost half way between frames 1684 and 1685, so a shot with `stored` keeps its inner cut's
   old offset from its start (69 frames, 1685, 0.017 s from the beat). The music is not re-timed: the film now ends
   at beat 108, on a bar line one bar before the track's loud four-bar stretch (beats 96 to 111) drops back at beat
   112, so the four-beat fade runs through its third bar (r2 ended at beat 115, three beats after that drop).
4. "No more photos without you." is now "No more missed moments." (`END_LINE` in `overlay.js`, the one place it lives:
   set as two lines, "No more" and the rest). Its words start at 0.7 s (were 1.35 s), so the whole line stands from
   frame 1660, 25 frames (0.83 s) before the cut to the end card. "No more memories without you." costs one edit and
   an assembly.

The small faults of r2:

- `press-one`, 785 to 809: the three pink toe seams stood off the paw's tip. `PressPaw(seams=False)` for the story
  cut's `press-one` (`family_film.py`, `family_lib.py`): no seams, the felt whole. The whole shot was rendered again
  (passes, Blender 14 min at about 10 s a frame, one call so the forearm's fibres match in every frame, join), and its
  frames and kept layers copied over `out/final-story/press-one/`.
- `done`, 1581 (stored number): `FACE_AWAY` hides the face from 45 degrees (was 55), so 1581, at 46 degrees, shows
  solid fur. That frame alone was rendered again and copied over.
- `handover`, 656 to 660, the row of grey blobs beside the case: left. Neither the fur layer nor the contact layer
  showed the cause at a first look.

The overlay pass of the first assembly stalled in the browser at frame 1112 and was stopped at the harness's two hours;
the second run drew only the frames that were missing.

Commands as run (`out/r3-*.sh`):

```
python render_shot.py --cut story --shot press-one --stage passes --no-queue --final-root out/r3-press   # in the job slots, with:
python render_shot.py --cut story --shot done --frames 1581 --stage passes --no-queue --final-root out/r3-done
python render_shot.py --cut story --shot press-one --stage blender --final-root out/r3-press             # then done --frames 1581
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- bash out/r3-fix-join.sh            # both: --stage join --no-queue
node sound.mjs --cut story --launch --bedfile out/stylin-from-9s.wav --stem bed|cues|pre --out <file>    # the parts, r2 and r3
python loudness.py <file> [--from 8 --to 22]
python assemble.py --cut story --check
python assemble.py --cut story --keep-overlay --out out/story/one-press-story-fur-r3-silent.mp4
node sound.mjs --cut story --launch --bedfile out/stylin-from-9s.wav --video out/story/one-press-story-fur-r3-silent.mp4 --out out/story/one-press-story-fur-r3.mp4
python sheet.py --name r3 --out <the showcase output folder> --png out/r3-png
```

## The story cut in fur, pass 5's trial (5 Dec 2026)

Every new or changed shot of pass 5 was made ready for the fur and proved with trial frames (32 frames, 15 shots), before
the whole film is rendered. The sheet is `one-press-story-fur-r2-trial-1.jpg` and `-2.jpg` in the studio's showcase
output folder: for each trial frame the animatic at the left and the fur at the right, joined, captions on.

What was built:

- The split in fur. `render_shot.py --cut story --shot split` runs each half as a shot of its own (`passes.mjs --half
  left|right`, scratch in `out/story-work/split-<half>/`, finished halves in `out/story-work/split/<half>/`), then
  `blender/split_join.py` lays them into the frame as the page does: paper, each half's middle 956 columns at its
  `state.split.at` with its `alpha` (the right half first, the left over it, sRGB over sRGB, a fractional x resampled
  linearly). It writes `out/final-story/split/NNNN.png` like any shot. The right half has nobody in it, so its frames
  are plates (below); a right-half frame with alpha 0 (before 0.29 s) is not drawn at all.
- Plate-only frames (story cut): a frame with no helper and nobody of the family visible is its plate, no Blender, no join.
- all-night's window light is in the state's lamps (`office window light`, `story.js` `lamps`): the spot outside the
  window with its target, half angle, penumbra and `fill` (the mean light inside the panes' square, and the panes' half
  width over the cone's). `family_film.py` makes a Blender spot of it, aimed as the browser's, its cone the panes'
  square. So the fur takes the moonlight and then the sunlight the room has at every hour. The office desk lamp's
  intensity already carries all-night's fade, so its state entry is `scaled` and Blender no longer takes the fade twice
  (it did: on squared). The old cut's lamps are unchanged.
- The press's lime: `button glow`, a lime point light at the cap, on with the rim's glow in press-one only
  (`GLOW_I` 0.3 at the full glow). It is never added to the three.js scene, so the plates are unchanged; only Blender
  sees it, through the state.
- The button's shots keep their Blender layers: handover, press-one and go move each frame's EXRs (fur and contact)
  to `out/final-story/<shot>/layers/{blender,contact}/` instead of deleting them (about 15 MB a frame, about 4 GB for the
  three shots). A change of the cap (plate only) is then: set the cap in `story.js` (`CAP`), and for each of the three
  `python render_shot.py --cut story --shot <shot> --rejoin`: new browser passes and the join over the kept fur, no
  Blender. `--keep-layers` does the same for any other shot.
- Stages: `render_shot.py --stage passes|blender|join|finish --no-queue` runs one stage alone, its commands as they
  are. So many shots wait once in each queue: one queued job runs the passes of every shot (with the whole shot's
  state), one GPU lock the Blender of every shot, one queued job the joins. `--final-root out/trial-story` keeps trial
  frames out of `out/final-story/`. The default (`--stage all`) is the overlapped pipeline as before.
- `assemble.py --cut story` reads the kept shots' fur frames at their round 2 numbers (`KEPT`; frame n of today's cut
  is n - (a - was) in its folder) and checks only that each frame of the cut is there, whole, where it is read from.
  Other files in a shot's folder (an earlier round's frames, kept layers) are left alone.
- Fixes found by the trial: the home steam (sprites) drew solid squares in the depth pass and cut the child's fur in
  squares (split 146); sprites are now left out of the depth, mask and held passes. `family_film.py` stopped with "Image
  too small" when everything with fur was out of the frame (press-one 835: the helpers wait left of it); it renders an
  empty corner then. The mark on the cap (`public/cavies-mark-hd.png`) had a pale one-pixel edge of keyed paper; its
  edge pixels take the ink's colour now, the alpha kept.
- `done`: the leaving owner passes behind the helpers and the screen (about 1532 to 1609). The helpers stand between
  the camera and the owner's chair for the whole shot, so no small change of the owner's path clears it; left as it is.

The kept shots: night-desk (0 to 141, its own numbers), send-one (1256 to 1375, from round 2's 947 to 1066), dinner
(1616 to 1735, from 1170 to 1289) and the photo of photo-end (1736 to 1804, from 1427 to 1495): all 451 frames there and
whole (`assemble.py --cut story --check`). Today's plate against the kept fur frame outside the fur (the browser mask
grown 48 px): night-desk 80 mean 0.16, send-one 1319 mean 0.84, dinner 1676 mean 2.88, photo-end 1774 0 (identical); the
differences that are there are the fur's own contact shadows on the floor and the desk. The end card is not kept: at
1900 its photo frame differs at its edges from round 2's 1591, and the card is 10 beats now (round 2's frames would
cover 1805 to 1941 only), so all 171 frames 1805 to 1975 are rendered again.

Measured on the trial (RTX 4090, 128 samples; Blender a frame with its pose, one call a shot, the scene build of 3 to 30 s
once a call not counted; the first frame of a call also poses every member from cold, 5 to 26 s):

| shot | frames | trial frames | Blender a frame (s) |
|---|---|---|---|
| split (left half; the right half is plates) | 142-261 | 146, 212 | 15 to 19 (33 the first) |
| all-night | 262-466 | 286, 364, 409, 460 | 14.5 to 15 (18 the first) |
| call | 467-552 | 531 | 8.2 |
| handshake | 553-655 | 568, 629 | 27 to 31 |
| handover | 656-758 | 680, 712, 745 | 29.5 to 37 |
| press-one | 759-843 | 816, 835 | 14.0 (paw); 4.1 (nobody in view) |
| go | 844-912 | 862, 875 | 19 to 21.5 |
| list-draft to list-invoice | 913-1255 | two each | 12 to 16.6 |
| overnight | 1376-1495 | 1439, 1465 | 18.7 to 19.4 |
| done | 1496-1615 | 1515, 1560, 1600 | 24 to 27 |
| photo-end, the end card | 1805-1975 | 1960 | 14.5 |

The join took 4 to 6 s a frame and the browser passes about 1.3 s a frame in a whole shot, both under Blender's time in
the overlapped pipeline. The render plan (one job a shot, the button shots last, so a change of cap costs only their
plates and joins; card time extrapolated from the trial, wall about Blender plus 1 s a frame plus a scene build a
chunk): split 45 min, all-night 55, call 15, handshake 52, list-draft, list-file, list-report, list-sheet and
list-invoice about 20 each, overnight 42, done 55, photo-end (the end card, `--frames 1805-1975`) 45, then handover 58,
press-one 18, go 26. About 8.5 hours for 1,525 frames; each job under 2 hours.

Commands as run on 5 Dec 2026 (the three batches are bash scripts that call, for each of the 15 shots,
`python render_shot.py --cut story --shot <shot> --frames <trial frames> --stage <stage> --no-queue --final-root
out/trial-story`; the first also draws the overlay of the trial frames, the plates and masks for the kept-shot check
and the animatic's stills):

```
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- "C:/Program Files/Git/bin/bash.exe" b1-passes.sh
    # + node passes.mjs --cut story --shot night-desk --dir out/story-overlay --only overlay --frames <the 32>
    # + node passes.mjs --cut story --shot night-desk --dir <scratch>/kept --only plate,mask --frames 80,1319,1676,1774,1900
    # + node render.mjs --cut story --stills <the 32, as seconds>
python C:/Users/Meow/oo-ml/gpu_lock.py --who "cavies-film blender" -- "C:/Program Files/Git/bin/bash.exe" b2-blender.sh
python ~/.cavies/job_slots.py --who "cavies-film join" --units 2 -- "C:/Program Files/Git/bin/bash.exe" b3-join.sh
python assemble.py --cut story --frames <the 32> --png <scratch>/fur-ov --src <scratch>/fur-flat --keep-overlay
```

The whole film from here, one job a shot, in the order above (each picks up where it stopped if cut):

```
python render_shot.py --cut story --shot split
python render_shot.py --cut story --shot all-night          # ... and so on to done
python render_shot.py --cut story --shot photo-end --frames 1805-1975
python render_shot.py --cut story --shot handover           # then press-one, then go (layers kept)
python assemble.py --cut story --check && python assemble.py --cut story
```

## The story cut, pass 5 (animatic, 5 Dec 2026)

Pass 5 answers Meow's two notes on pass 4 (studio-os `growth/showcase/TREATMENT-3.md`, "Pass 3"). The cut, the
captions, the clock and the sound cues are pass 4's: 18 shots, 115 beats, 1,976 frames, 65.87 s. Pass 4 is commit
77554cd. The old 26-shot cut is untouched.

- The button has no words. The cap carries the Cavies mark, large, and the small mark on the base is gone. The shape,
  size and place are pass 4's (`LAY.button`, `LAY.buttonScale`). The mark is the same drawing as on the rep's case,
  from a larger file (`public/cavies-mark-hd.png`: `studio/public/brand/organization-logo.png` with its paper keyed out
  and cropped), since the small file goes soft on the cap in the close-up. The cap's top is turned every frame so the
  mark is upright to the camera (`capTop.rotation.z` from the camera's place).
- Three caps (`T3.CAPS`, `T3.capTex`), chosen by `?cap=a|b|c` on the page (`--q "&cap=b"` on `render.mjs`), for the
  sheet only: A, wine top and side (the film's, the default); B, cream top with a thin wine ring at its edge and a
  wine side; C, lime top and side. The mark keeps its own ink outline, so no disc is needed behind it on any cap.
- The press (`press-one`) is the one moment of magic. The hit is on its pass 4 frame (1.75 s into the shot, about
  frame 812). The mark is whole from the cut until the paw strikes (about 1.5 s). At the hit: the cap's rim (a thin
  bead, `rim`) turns lime and glows, up in 0.15 s and settling to a soft glow by 0.9 s; a soft lime pool lies on the
  desk round the base (`pool`); one ring runs out across the desk over 1.1 s (`magicRing`); eight small four-point
  stars rise round the button and shrink away, each within about half a second (`sparks`). The paw lifts from 0.3 s
  after the hit and is gone by 0.72 s (`lift` and `out` of the press; `doPress` in `main.js` reads `lift`), so the
  glowing mark shows again for about ten frames before the cut. The soft rim glow and the pool stay on through `go`.
  The handover's landing ring is pass 4's.
- The button is on the desk in three shots only: `handover`, `press-one` and `go`. It is gone from the five list
  shots, `overnight` and `done`. It was never in `film.state()` (only the helpers, the family and held props are).
- With the button gone the list shots' lower right was bare, so the list camera aims 0.35 further left (`LISTCAM`,
  target x 1.45, was 1.8): the finished thing and the helper sit a little further right. `overnight` and `done` are
  unchanged.

For the fur: the glow, the pool, the ring and the sparkles are browser objects in the plate. The rim is part of the
cap, opaque, and in the depth pass. The pool and the ring lie flat on the desk and draw no depth, so the desk's own
depth is under them, and a fur paw above them covers them, as it should. The sparkles are opaque little stars that
write depth: they fade by shrinking, never by going clear, so a sparkle in front of the fur paw hides the paw and one
behind it is hidden. The fur paw gets no lime light from the glow (no light was added, so the kept plates stay
identical); the press lasts about 0.3 s under the paw, so this should not show, and a small lime lamp could be added
in Blender at the button if it does.

Kept plates: `night-desk`, `send-one`, `dinner` and the photo part of `photo-end`, one frame each against pass 4
(`passes.mjs --only plate`, frames 80, 1319, 1676 and 1774): night-desk, send-one and dinner identical
(0 of 255, 0 pixels). photo-end 1774: identical on a second pair of runs; the first pair had 6 scattered pixels off by
1, and pass 4's own code gives the same 1-level noise between two runs of that frame, so it is render noise, not a
change. The button was never on screen in send-one, and taking it off the desk there changed no pixel.

Commands as run on 5 Dec 2026 (the stills and the film in one queued batch):

```
node render.mjs --cut story --stills <t,...>                         # cap A; and --q "&cap=b", --q "&cap=c" for the sheet
node passes.mjs --cut story --shot night-desk --frames 80,1319,1676,1774 --only plate --dir <dir>   # here and at 77554cd
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- node render.mjs --cut story --out out/story/one-press-story-r5-silent.mp4
node sound.mjs --cut story --launch --bedfile out/stylin-from-9s.wav --video out/story/one-press-story-r5-silent.mp4 --out out/story/one-press-story-r5.mp4
```

The whole render took 579 s (1,976 frames, RTX 4090, 5 Dec 2026, in the queue's batch). The mix measured -15.7 LUFS
integrated, peak -1.8 dBFS, LRA 5.3 LU (145 cues, as pass 4). The film: 1920 by 1080, 30 fps, 1,976 frames, 65.867 s,
AAC 48 kHz stereo. The sheets: the frames 745, 790, 816 and 875 for each cap, and 745 to 1560 against pass 4.

## The story cut, pass 4 (animatic, 5 Dec 2026)

Pass 4 changes the story cut in place after Meow's notes on round 3 (studio-os `growth/showcase/TREATMENT-3.md`, "Pass 2:
Meow's notes on the animatic"). It is 18 shots, 115 beats, 65.87 s, 1,976 frames (0 to 1975). Round 3 is commit
3157a77. The old 26-shot cut stays the default and is unchanged (stills at 3.3, 33.3 and 66.6 s: 0 of 255).

| # | shot | beats | frames | clock | caption |
|---|------|-------|--------|-------|---------|
| 1 | night-desk | 8 | 0-141 | 9:47 PM (large) | none |
| 2 | split | 7 | 142-261 | 9:47 PM | none |
| 3 | all-night | 12 | 262-466 | 9:48 PM to 9:00 AM, in steps | Work piling up? / Life on hold? |
| 4 | call | 5 | 467-552 | 9:00 AM | It starts with one call. |
| 5 | handshake | 6 | 553-655 | none | We learn how your work runs. |
| 6 | handover | 6 | 656-758 | none | We build a system that fits. |
| 7 | press-one | 5 | 759-843 | none | You press one button. |
| 8 | go | 4 | 844-912 | none | The cavies do the rest. |
| 9 | list-draft | 4 | 913-981 | none | Proposals. |
| 10 | list-file | 4 | 982-1049 | none | Proposals. Filing. |
| 11 | list-report | 4 | 1050-1118 | none | ... Reports. |
| 12 | list-sheet | 4 | 1119-1186 | none | ... Spreadsheets. |
| 13 | list-invoice | 4 | 1187-1255 | none | ... Invoices. |
| 14 | send-one | 7 | 1256-1375 | none | Everything is one click. |
| 15 | overnight | 7 | 1376-1495 | none | The long runs go overnight. |
| 16 | done | 7 | 1496-1615 | none | No more late nights. |
| 17 | dinner | 7 | 1616-1735 | 6:30 PM | No more skipped dinners. |
| 18 | photo-end | 14 (4 + 10) | 1736-1975 (end card from 1805) | none | No more photos without you. / the end card |

Every kept shot after the split starts 51 frames earlier than in round 3 (round 3's home-wait and photo were 10 beats,
the split is 7).

The split (shot 2):

- One frame, two halves side by side, each 956 by 1080, with an 8 px paper gutter (`#f7f7f2`) between them. Left: home
  at night (`home-wait`'s set, poses and light: the partner and the child at full plates, the owner's chair empty with
  its plate, the steam thinning, the puppy). Right: the close view of the photo on the desk (`photo`). The left half
  shows from the first frame; the right half is paper until 0.29 s, then slides in from 150 px to the right and fades
  up over 0.75 s (`SPLIT` in `story.js`: `inAt`, `inDur`, `slide`). No caption; the corner clock reads 9:47 PM.
- How it is drawn: a camera with the same vertical field of view sees, in a 956-wide frame, exactly the middle 956
  columns of the full 1920 frame. So each half is posed and rendered full frame with its own camera (`home-wait` and
  `photo` in `CAM`, framed so what matters sits in the middle 956 columns), and `main.js` copies the middle strip
  (x 482 to 1438) of each into a 2D canvas (`canvas#split`) laid over the GL canvas and under the overlay. The left
  half is the same room and seats as `dinner` (the home set at night).
- Each half alone: `?half=left` or `?half=right` on the page, `--half left|right` in node, draws that half's view full
  frame as a plain view, so its passes and `film.state()` are those of an ordinary shot. Its state also carries
  `split`: `half`, `crop` [482, 0, 956, 1080], `at` (where the strip goes in the frame), `alpha` and the gutter and
  paper colour.
- The fur join (not built): render each half like any shot (`passes.mjs --cut story --shot split --half left`, then
  `--half right`, each into its own folder; `family_film.py`; `join.py --no-overlay --matte-fill`), crop the middle
  956 columns of each joined frame, put the left at x 0 and the right at `state.split.at[0]` with `state.split.alpha`
  on the paper, and lay the overlay on top. The right half has no family in it, so it needs only the plate.

All-night (shot 3):

- The corner clock steps, each step held long enough to read: 9:47, 9:48, 10:00, 10:15, 10:30, 10:45 PM, then on the
  hour to 8:00 AM, then 8:15, 8:30, 8:45 and 9:00 AM (`CLOCK_STEPS`, about 0.28 s each between 1.4 s and 6.4 s into
  the shot). Quarter hours through the whole night would give 45 steps of 3 frames, which strobes; so the quarters are
  kept at the ends and the night goes by the hour. The wall clock, the sky and the light follow a smooth hour.
- The moon is larger and crosses the window from right to left; the sun rises at the right, warmer and stronger. A
  window-shaped patch of light (a spot light with the window's pane map, outside the window) slides across the room:
  moonlight, then sunlight (`winLight`, `placeWin`, light preset `sunup` in `day.js`). The camera is still.
- The caption sits on its own dark chips at the top left, under the clock: "Work piling up?" lands with the teal
  envelope (0.72 s), "Life on hold?" (lime) joins it as the night turns to day (4.47 s, `ALL_NIGHT_TURN`). The chips
  never dip, so the caption stays readable as the room goes from dark to light behind it.

The other changes:

- call: "It starts with one call." in the top area, clear of the forearm and the phone (the camera aims 0.3 lower).
- go: the three run in a loose line on their own lanes (`go` paths in `story.js`), the ginger face toward the camera,
  every face clear for most of the shot. The caption is at the bottom left.
- overnight: the camera is 1.9 further back and a little lower, and the helpers stand further apart; the "New
  proposal" button is whole in frame.
- done: the 5:02 view brought in closer (`after-evening` in `CAM`, story cut only). The little "Overnight runs"
  screen is larger, its heading reads, the helpers stand apart, the lamp stays on, the chair is empty at the end.
- photo-end: "No more photos without you." at the top right, clear of the picture. The end card is rebuilt, each part
  on a beat: the mark, "We build the systems." (beat 1), "You make the calls." (beat 3), the lime button "Get your
  time back now" (beat 5, the strongest thing on the card), "cavies.studio" as plain text under it (beat 6).
- The corner clock shows only in shots 1 to 4 and in dinner (6:30 PM).
- The sound (`sound.mjs --cut story`): the cue list follows the new cut (the split's slide, all-night's turn, the end
  card's beats). The bed is the same, faded over the last 4 beats; the mix is padded to the picture.

Kept plates: night-desk, press-one, send-one, dinner and the photo part of photo-end were checked against round 3
with `passes.mjs --only plate,state` (night-desk 20, 80, 130; press-one 773, 813, 843; send-one 1269, 1319, 1369;
dinner 1626, 1676, 1731; photo-end 1744, 1774, 1799, against round 3's frames 51 later): every plate identical (0 of
255) and every state the same.

Commands as run on 5 Dec 2026:

```
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- node render.mjs --cut story --out out/story/one-press-story-r4-silent.mp4
node sound.mjs --cut story --launch --bedfile out/stylin-from-9s.wav --video out/story/one-press-story-r4-silent.mp4 --out out/story/one-press-story-r4.mp4
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- node check-reach.mjs --cut story
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- node passes.mjs --cut story --shot split --half left --dir out/story-work/split-left --frames 200 --only plate,state   # and --half right
```

The whole render took 411 s (1,976 frames, RTX 4090, 5 Dec 2026; the first run, before the dinner caption went to
two lines, took 512 s). The mix measured -15.7 LUFS integrated, true peak -1.8 dBFS, LRA 5.3 LU (145 cues). The film:
1920 by 1080, 30 fps, 1,976 frames, 65.867 s, AAC 48 kHz stereo. The reach check: every family shot within 1.35, the
worst 1.345 (night-desk, the owner's left paw, frame 71; the split 1.061, the handshake 1.258). Each half of the split
was drawn alone at frame 200 (`out/story-work/split-left|right`, removed after): the left with the partner, the
child and the puppy in its state, the right with nobody, each with its `split` entry.

### The Cavies rep in fur (still r1, 5 Dec 2026)

The target is studio-os `growth/showcase/family/TARGET.md`, "The Cavies rep's look". One still first: the rep and the
owner shaking paws at the handshake framing (frame 610 of pass 4).

- `family_lib.py`: a new member `rep` (seed 24, size 1.2, the owner's), the same body and fur as the family. Its coat
  is the mark's (`studio/public/brand/cavies-mark.png`): teal `#22c3b3` on its own right (+z, on the left as we face
  it, as in the mark), lilac `#d99be0` on its left, the family's cream blaze, a cream tuft, one teal and one lilac
  ear. It wears nothing. The owner, the partner, the child, the puppy and the helpers are unchanged.
- `family_film.py`: the role `rep`, object index 9 (`join.py` reads the mask colour `#80ff80` as 9). Two grips: a
  paw the state marks `holds: 'paw'` (the shake) turns its palm to the body's middle and a little down, and is not
  taken as a raised paw (which opens the mouth); a paw that holds `'case'` turns its palm down onto the handle. The
  case itself, with the small mark on the lid, is the browser's and is in the plate.

Commands as run:

```
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- node passes.mjs --cut story --shot handshake --dir out/story-work/rep-still --only plate,overlay,depth,mask,held,state --frames 590,610,630
python C:/Users/Meow/oo-ml/gpu_lock.py --who "cavies-film blender" -- "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P blender/family_film.py -- --state <abs>/out/story-work/rep-still/state.json --out <abs>/out/story-work/rep-still/blender --layer both --frames 610
uv run --with numpy --with pillow --with scipy --with OpenEXR python blender/join.py --dir out/story-work/rep-still --frames 610 --check --no-overlay --matte-fill
```

Blender took 33 s for the frame (both layers, the scene build included, RTX 4090); the join 7 s.

What the still shows (for Meow's verdict; no agent accepts it): the rep's teal side faces the camera, as in the
clay; the lilac shows on its shaking arm and the far cheek, the cream blaze down the muzzle and chest. The face is
seen side-on, so the small smile reads only a little. The case hangs from the right paw with the mark toward us. The
owner is the accepted owner, untouched: at this three-quarter view the far rim of the glasses stands out past the
face, as noted for the throw (`FACE_MAX`).

## The story cut, round 3 (animatic, 5 Dec 2026)

Round 3 rebuilt the story cut in place (studio-os `growth/showcase/TREATMENT-3.md`): the family waits at home, the
night runs into day at the desk, the owner calls Cavies, a Cavies rep shakes paws and hands over the button and the
three helpers, the work gets done, the long runs are set going overnight, and the owner goes home. It is 19 shots,
116 beats of Stylin', 66.43 s, 1,993 frames (0 to 1992). Round 2 is commit 2b62868. The old 26-shot cut stays the
default and is unchanged. Round 3 is drawn with clay stand-ins and three.js sets only; no shot of it is in fur yet.

| # | shot | beats | frames | clock | caption |
|---|------|-------|--------|-------|---------|
| 1 | night-desk | 8 | 0-141 | 9:47 PM (large) | none |
| 2 | home-wait | 6 | 142-243 | 9:47 PM | none |
| 3 | photo | 4 | 244-312 | 9:47 PM | none |
| 4 | all-night | 12 | 313-518 | 9:48 PM to 9:00 AM | Every business runs on work nobody was hired to do. |
| 5 | call | 5 | 519-603 | 9:00 AM | Then you call Cavies. |
| 6 | handshake | 6 | 604-706 | none | We learn how your work runs. |
| 7 | handover | 6 | 707-809 | none | We build a system that fits. |
| 8 | press-one | 5 | 810-895 | none | You press one button. |
| 9 | go | 4 | 896-963 | none | The cavies do the rest. |
| 10 | list-draft | 4 | 964-1032 | none | Proposals. |
| 11 | list-file | 4 | 1033-1101 | none | Proposals. Filing. |
| 12 | list-report | 4 | 1102-1169 | none | ... Reports. |
| 13 | list-sheet | 4 | 1170-1238 | none | ... Spreadsheets. |
| 14 | list-invoice | 4 | 1239-1306 | none | ... Invoices. |
| 15 | send-one | 7 | 1307-1426 | none | Everything is one click. |
| 16 | overnight | 7 | 1427-1546 | none | The long runs go overnight. |
| 17 | done | 7 | 1547-1666 | none | Done for the day. |
| 18 | dinner | 7 | 1667-1786 | 6:30 PM | Home for dinner. |
| 19 | photo-end | 12 (4 + 8) | 1787-1992 (end card from 1856) | none | We build the systems that do the boring work. / You make the calls. |

How it is put together:

- Kept shots. Shots 1, 3, 8, 15 and 18 and the photo half of 19 are round 2's, and keep their beats. Each of 3, 8,
  15, 18 and 19 carries `was` in `shots.js`: the beat it started on in round 2. `main.js` poses such a shot as if it
  still started there (the overlay keeps the new time), so the picture under the overlay is round 2's frame for frame
  and its fur frames in `out/final-story/<shot>/` can be used again. Shot 3 is one frame longer than in round 2 (69
  frames, was 68): its last frame, 312, has no fur frame yet.
- The in-tray is on the desk at night and in the press close-up only: round 2's press-one has its corner at the left
  edge, so it stays there to keep that shot's plate. The helpers wait where the tray would stand, out of the close-up.
- All-night's caption: the room runs from dark to light behind it, so the caption dips out for about 0.4 s while the
  room passes mid-grey and comes back in the day's colours (`overlay.js`, `dip`).
- `story.js` stages every office shot of the cut: the pile and the teal "New enquiry" envelope, the in-tray (at night
  only), the button (on the desk from the handover), the rep and its case, the phone in the owner's paw, the list's
  props, the Send card, the "Overnight runs" card and the little overnight screen, and the new photo. `STORY_CLOCK` and
  `storyClock()` give the corner clock; in all-night it runs from 9:48 PM to 9:00 AM between 1.8 s and 6.3 s into the
  shot, and the wall clock runs with it. `STORY_RAMP` takes all-night's light from 'night' to 'morning' over the same
  span; the sky in the window is drawn each step (`nightSkyTex`: the moon crosses and sets, the sun comes up) and the
  desk lamp fades out as the daylight comes in.
- The rep (`family.js`, role `rep`, mask colour `#80ff80`): a stand-in the owner's size in the mark's coat, teal on
  its right side and lilac on its left with a cream blaze down the face. It carries a wine case with the small Cavies
  mark on the lid. No name on screen.
- Home (`day.js`, view `home-wait`): the dinner shot's camera at night (light `homeNight`). The owner's chair is
  empty with a full plate at it, steam thins and stops over the pot, the partner lowers a phone and looks at the
  empty place, the child rests its chin on its paws and its eyes close, the puppy looks off to the left. There is no
  door in the home set, and adding one would change the kept dinner shot, so the puppy looks toward where it would be.
- The helpers: they land out of the case in the handover at the front left (`LAY.wait`) and wait there through the
  press, so the press close-up stays round 2's. In 'go' each runs its own lane to the pile (`path` in a helper's
  pose, `main.js`): ginger behind, lavender in the middle, teal in front.
- Two shots borrow the old cut's views with `cam`: 'done' is the old 5:02 exit ('after-evening', 0.3 s in), now with
  the lamp left on, the helpers working by the little overnight screen and the owner going out of the door; 'dinner'
  is 'after-dinner'.
- The end card has two lines and no third: "We build the systems that do the boring work." and "You make the calls."
- The sound: `sound.mjs --cut story` has round 3's cue list. The library has no phone ring and no door, so the phone
  is the ping and tones of ui/confirm and the door is a soft wood knock. The bed is ducked under all-night and faded
  over the last four beats; the mix is padded to the picture.

Commands as run on 5 Dec 2026:

```
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- node render.mjs --cut story --stills 5.0,7.5 --ss 1   # out/story/still-<n>.png
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- node render.mjs --cut story --out out/story/one-press-story-r3-silent.mp4
node sound.mjs --cut story --launch --bedfile out/stylin-from-9s.wav --video out/story/one-press-story-r3-silent.mp4 --out out/story/one-press-story-r3.mp4
node check-reach.mjs --cut story    # (through the job queue) every family shot within 1.35, the worst 1.345
```

The whole render took 497 s (1,993 frames, RTX 4090, 5 Dec 2026). The mix measured -15.7 LUFS integrated, true
peak -1.7 dBFS, LRA 5.2 LU. The kept shots were checked against round 2 with `passes.mjs --only plate,film` on three
frames each (night-desk 20, 80, 130; photo 252, 282, 307; press-one 824, 864, 894; send-one 1320, 1370, 1420; dinner
1677, 1727, 1782; photo-end 1795, 1825, 1850, against round 2's frames 142, 416, 947, 1170 and 1427 later): every plate
within 1 of 255. The old cut's stills at 3.3, 33.3 and 66.6 s are unchanged (0 of 255).

## The story cut, rounds 1 and 2 (animatic, 4 Dec 2026)

Round 3 (above) replaced this shot list; the notes below are kept for the shots it kept. The film was recut as one story: one evening, lost and given back (studio-os `growth/showcase/TREATMENT-2.md`,
goal 7). It is 17 shots, 95 beats of Stylin', 54.43 s, 1,633 frames. The old 26-shot cut stays the default and is
unchanged. The story cut is chosen by a flag:

```
pnpm dev                                    # then open http://localhost:5199/?cut=story
node render.mjs --cut story --stills 2,20   # out/story/still-<n>.png
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- node render.mjs --cut story    # out/story/one-press-story.mp4
node sound.mjs --cut story --launch --bedfile out/stylin-from-9s.wav    # out/story/one-press-story-sound.mp4
node passes.mjs --cut story --shot eat --only state                    # out/story/eat/state.json
node check-reach.mjs --cut story
```

- `src/shots.js` reads the flag (`?cut=story` on the page, `--cut story` in node) and gives the story's shot list. The
  old shots are kept only as stubs far past the end, so nothing of the old timeline fires in the story cut.
- `src/story.js` builds and poses what is new: the pile, the one more enquiry, the in-tray, the button, the five list
  props, the Send card, the overnight runs, and the new photo in the office frame. It also holds the layout of the
  desk (`LAY`), the clock of every shot (`STORY_CLOCK`), and the cameras and helper places of its shots.
- Two shots borrow the old cut's views whole with `cam`: 'done' is the old 5:02 exit ('after-evening'), started
  0.57 s into the shot (`lead`), and 'dinner' is 'after-dinner'.
- The corner clock is an HTML overlay at the top left of every shot but the end card (`overlay.js`, `.clock`). It is
  the only place a time is written; the captions carry none. It changes hard at a cut. At 9:47 PM (shots 1 and 16) it
  lands larger and settles in the first second. The wall clock and the phone agree with it.
- Where the helpers work: every helper shot is on the owner's own desk in the office set (set O). For this cut the
  desk is 1.2 times wider and 1.3 times deeper (10.3 by 4.55; its back edge stays put). The helpers keep their size
  (about 1.1 tall; the owner is about 3.9). The pile stands to the right of the laptop, the photo frame at the back
  right (scale 1.5), the in-tray at the front (0.6 of the old one), the button at the front right (0.72 of the old
  one, with the Cavies mark on its base), and the list's props at the front, left of the pile (0.72 to 0.95 of the old
  stations' size). The old white desk is not in this cut.
- The sound: `sound.mjs --cut story` has its own cue list on the story's actions, and fades the music over the last
  four beats to silence on the last frame.

Pass 2 of the animatic (4 Dec 2026, after Meow's yes to the cut) changed only staging:

- Shot 16 (the mirror of shot 1): everything of shot 1 that is still there stands where it stood. The chair is back at
  the desk, empty, its back plain to see. The pile is gone and so is the phone (the owner took it home). The laptop is
  shut flat. The "Overnight runs" screen is small (the helpers' size) and stands at the front left, about where the
  phone stood (`LAY.run`). The three helpers are all left of the chair, in the lamp's light: teal files the results
  that come off the screen, ginger keeps watch by the lamp, lavender sleeps at the desk's left end and its z's drift
  left, away from the shade. The lamp is behind them, so a warm light low at the front stands for its light thrown
  back off the white desk ('office desk lamp bounce', on only in shot 16). It is in the state's lamps, so the fur
  gets it too.
- The one more enquiry is a teal envelope with "New enquiry" on it (`T.enquiryTex`). It drops in, lands with a bounce
  and the pile wobbles. It lies tilted up toward the front so its words read. It is on top of the pile in shots 4 to
  6 and is the first thing eaten in shot 7. The owner's slump at 9:48 PM sinks the whole body lower and droops the
  ears.
- Shot 13 (Send) is seen from higher, so the "New proposal" button at the front right is under the frame's bottom
  edge. The card hangs left of middle, the photo frame beside it on the right. The caption moves to the bottom right
  (the laptop is behind the bottom left). Its words are unchanged.
- Shot 6 (the pop-up): lavender pops first and goes furthest, then ginger, then teal, each on its own arc, so no path
  crosses another. Ginger lands in front of the pile, so all three faces are in view at the end. The pops keep their
  cues; the landings are earlier and their cues moved with them (`POP_T0`, `POP_JUMP` in `story.js`).
- Shot 12: the "Invoices" folder stands further in, so its whole tab shows, and the copy leaves from behind the
  invoice, so nothing crosses its heading. Shot 2: the pile is kept out of the photo close-up, so 2 and 17a match.
- Shot 4: the owner's look goes from the enquiry to the button in the state (`look.at`), and the stand-in's eyes
  follow it (`eyesFollow`, used only there).

## The story cut in fur (4 Dec 2026)

The story cut goes to fur with the same pipeline as the old cut ("The Blender cavies in the film", below). The looks
are the accepted ones. What is new:

```
python render_shot.py --cut story --shot eat                      # out/final-story/eat/NNNN.png
python render_shot.py --cut story --shot eat --frames 585,639      # a trial: only those frames
python assemble.py --cut story --check                             # every frame 0 to 1632 once, in its shot's folder
python assemble.py --cut story                                     # out/story/one-press-story-fur-silent.mp4
python assemble.py --cut story --frames 126,1416 --png <dir>       # those frames with the overlay, as PNGs
node sound.mjs --cut story --launch --bedfile out/stylin-from-9s.wav --video out/story/one-press-story-fur-silent.mp4   --out out/story/one-press-story-fur-r1.mp4
```

The whole story cut was assembled on 4 Dec 2026 like this. The overlay was drawn first in the job slots, then the
assembly found it there and only laid it on:

```
python ~/.cavies/job_slots.py --who "cavies-film render" --units 4 -- node passes.mjs --cut story --shot night-desk --dir out/story-overlay --only overlay --frames 0..1632
python assemble.py --cut story --check
python ~/.cavies/job_slots.py --who "cavies-film assemble story" --units 4 -- python assemble.py --cut story
node sound.mjs --launch --cut story --bedfile out/stylin-from-9s.wav --video out/story/one-press-story-fur-silent.mp4 --out out/story/one-press-story-fur-r1.mp4
```

The overlay took 205 s for 1,633 frames. Laying it on and the encode took 225 s. The sound took about 3 s (99 cues).
The silent film: H.264 High, x264 crf 15, preset slow, yuv420p, faststart, 1920 by 1080, 30 fps, 1,633 frames,
54.433 s, about 5.1 Mb/s, 34.7 MB. With sound: AAC 48 kHz stereo, about 192 kb/s, 54.433 s, 36.1 MB. Loudness
-16.4 LUFS integrated (the animatic's too), range 6.2 LU, true peak -2.4 dBFS. Every cut was checked against the
finished frames: each first and last frame in the film matches its own shot's PNG.

- Folders. Finished frames go to `out/final-story/<shot>/`, the scratch to `out/story-work/<shot>/`. `out/final/` is the
  old cut's 2,713 finished frames and is never written by `--cut story`. The default of every tool is still the old cut.
- No captions on the frames. The finished frames of the story cut carry no captions and no corner clock: no overlay
  pass is made and the join leaves it off (`join.py --no-overlay`). `assemble.py --cut story` draws the overlay again
  in the browser for every frame (`passes.mjs --only overlay`, in the job slots, into `out/story-overlay/`, removed
  after) and lays it on each frame as the join did (sRGB over sRGB, on top of the tone mapping, the vignette and the
  tilt-shift). So a new wording costs a new assembly, not Blender. Plain `python` re-runs the story assembly through
  `uv` for numpy and Pillow. Proof (1416, one Blender render joined both ways): "Measured on the story cut's trial" below.
- `render_shot.py --keep` also keeps each frame's passes and EXRs, to join a frame again.
- The helpers stand on the owner's desk (its top at y = 2.6), not on the old desk set's floor. The state gives each
  helper `ground`, the height it stands on (`main.js` `cavyBase`: 2.6 on the desk, 0 elsewhere). With nobody of the
  family in view (the press paw does not count), `family_film.py` puts its contact catcher and its bounce floor at that
  height, and `join.py` uses it in place of y = 0: the contact shadow lies on the desk's plane and is hidden only by
  props more than `--lift` above it, as on the old floor, so card edges keep a clean shadow (the set mesh's depth is
  still not used there: its saw teeth). Where the set seen is more than `--ground-back` (0.15) behind that plane (past
  the desk's edges, or nothing drawn) there is no shadow. Fur more than `--below` under the desk top is hidden. With the
  family in view (shot 14, the old 5:02 view) nothing changed: the shadow's depth comes from the set mesh, as accepted.
- The cut where a prop hides fur (`join.py --matte-fill`, passed by `--cut story` only): outside the fur, the depth
  test uses the nearest fur depth. The cut is blurred at the plate's full strength and the fur at `--cavy-blur`, so
  below the sharp band a fur outline lying wholly behind a prop left a faint dark line of it on the prop (the teal
  helper behind the in-tray in shot 16). With the fill the cut follows the prop's own edge. On 1416 it changed only
  that line (139 pixels). The old cut joins without it, as it was rendered.
- The owner's `ears` (the droop at 9:48 PM) is read: each ear swings `EAR_DROOP` (0.6 rad, `--ear-droop`) down against
  the head at 1. It is taken off after the hop's swing, which `max(e, 0)` keeps at 0 or above (so the hop's downward
  flop never showed; the old cut was rendered so and is unchanged). At 1.0 a dark strand of the ear poked out of the
  head; at 0.6 the ear tucks in and the glasses' arm it hid shows as a thin gold line.
- Staging fixes of the fur pass (three.js; the cut, the beats, the cameras and the captions are unchanged):
  - Shot 6 (pop-up): ginger lands 0.3 further left; lavender lands 0.3 further back, turned 0.45 more to the camera.
    The Blender helpers are taller than the stand-ins, and ginger hid lavender's face at the end.
  - Shot 7 (eat): the teal helper eats the enquiry, not the middle one. The middle one stands behind the pile, and the
    envelope went into its mouth out of sight. Teal is turned 0.35 more to the camera (heading -0.6), so the cards it
    holds come out in front of the pile instead of inside it.
  - Shots 1 and 3 (typing at night): the owner leans 0.1, not 0.2, and looks at the top of the laptop's screen
    (`SCR_UP`, 0.45 over its middle). The Blender head also nods toward what it looks at, and the face went down
    behind the lid; now the eyes and glasses clear it. The slump at 9:48 PM ends where it did (lean 0.38).
  - Shot 13 (Send), group 3: the Blender helpers are bigger than the stand-ins, and the send paw came up from below
    through them. Now both helpers stand right of the card, whole and turned toward it (ginger at `ow(3.9, -0.7)`,
    lavender at `ow(2.85, -0.35)`), and each hops once as the card comes in. The card sits 0.5 further left and a bit
    smaller (`SEND_AT`, `SEND_S` 0.8). The paw comes in from the left edge, level and flatter (`edge: [-1.25, -0.35]`,
    `near: 0.8`, `dip: 0.08`). The laptop's lid is half shut behind the card, so its dark face no longer fights the
    caption, and the caption moved to the bottom left (`overlay.js`, no `br`).
  - The list shots (8 to 12): the left edge cut the helper's face at the eye. Each helper now stands 0.5 to 0.6
    further back, turned to the camera (heading -1.25 to -1.4, was -0.5 to -0.55), so its whole face is in the frame
    and above the caption (`LH` in `story.js`; across the shots it moved from 0.15 left to 0.35 right, with its prop). It stood inside the in-tray's walls, which then
    hid its mouth, so the in-tray is off the desk in these five shots. The sheet is 0.35 right, the folder of shot 9
    0.1 right and the invoices folder 0.5 further left and 0.7 further back, so no face or tab is covered.
  - Shot 16, group 3: the three helpers stand side by side behind the in-tray, each face clear: teal on the left with
    its three hops, ginger in the middle, lavender asleep on the right and turned to us (`night-desk-2` in `story.js`).
    The run board sits 0.3 further left and smaller (`LAY.run`, `runScale` 0.42). Each result card arcs higher (lift
    1.3) and files into the in-tray, not past the helpers' faces. The bounce lamp is unchanged.
  - Shot 16, before group 3: teal 0.25 further back. The Blender teal is bigger than its stand-in and its chest came through the
    in-tray's back wall. The bounce lamp moved from 0.9 over the desk's front to past its front edge and higher
    (`BOUNCE` in `story.js`: 1.2 up, 3.9 forward, intensity 13.6, distance 10), so the helpers get the same light and
    the warm spot it left on the desk under the screen is gone; a faint warmth stays on the desk's front.

## How it is put together

- `src/shots.js`: the cut, as whole beats of the music, and the beat grid it was measured from (2 Dec 2026). A shot
  can have an inner cut (`mid`): its second half is the view `name:2`, with its own set and camera.
- `src/day.js`: the owner's day (the treatment of 2 Dec 2026): the owner's office (O), home (K), the bench outside
  (P), the end photo (Z), the in-tray, calendar and post at station A, their cameras, light and clock times, and
  every pose of the family. Each held prop is put at the hand points the pose gives (`holdBoth`), so the state's
  hands and the props agree. The child's drawing is the other way round (render group 3, `drawHold` and
  `putDrawing`): the card is placed first, by its top edge's middle in the child's body frame, how far it lies back
  and its turn, and the paws are put on its side edges. It is 1.58 body units tall and the teapot fills the space in
  front of the child's chest, so it lies back about 64 degrees, face up to the camera and the owner, its top edge just
  under the chin and its lower edge out past the teapot: lifted from flat over the teapot to the chin in
  before-morning and let sink, as the face falls, lower and flatter than it started (`DR_SINK`: the fur's mouth sits
  lower than the stand-in's, and from the front camera the lap height hid it); held out at the chest, turned to the
  owner, in after-morning. Measured on the stand-ins: the stand-in mouth at least 20 px clear of the paper (40 at the
  end of the sink; the fur mouth needs about 35 more than the stand-in's), the paper 0.25 body units or more from
  the body and 0.07 world units from the teapot.
- `src/sets.js` (sets round 1, 2 Dec 2026): the real sets and props, in the desk set's material language (soft
  wood with a drawn grain, glazed ceramic, cushions, wicker, gingham): the home table brought to the accepted
  family still (oval wooden table, three chairs, a braided rug, a striped runner, teapot, toast basket, mugs,
  plates; a dinner pot and plates for the evening; since sets r2 a floor lamp at the left, behind the owner's chair,
  lit at dinner, in place of the pendant over the table), the bench (grass, a path, a slatted bench, trees, hills and a
  sky), and the shared props (laptop, table lamp with a shade that glows, ceramic mug). The office keeps its desk
  and gains a window, the clock above it (in frame in every office shot), the chair, phone, sandwich, photo frame
  and the lamp that goes dark at 5:02.
- `src/family.js`: STAND-INS for the family in plain clay (no fur): the owner (gold glasses), the partner (a scarf),
  the child (a bow), a puppy, and the owner's pressing paw. They are the Blender family's body shape and size
  (below, "The family's state"), so a place, a heading and a hand point mean the same in both. Every prop they hold
  is three.js (mug, drawing, ball, lead, laptop, bowls); only what they wear (glasses, scarf, bow) is Blender's.
  `src/tex3.js` draws the child's drawing, the phone, the clock, the calendar and the button's label, and puts the two
  photos in the frame (below, "The photos in the frame").
- The press: the pressing paw is a paw and a short forearm that come in from the frame's edge (`presses` in
  `src/main.js`: the edge point, how near the camera the elbow is, the paw's size). It slides to a hold short of the
  button, so the label ("New proposal", centred on the top face) is read whole for about 1.0 s, then strikes in the
  last 0.2 s. The Send, Won and sign-off presses use the same paw, each from the bottom edge at a steep angle, so
  only the paw and a short forearm are in frame and the card's heading, its two buttons and the caption stay readable
  until the press: Won straight from the nearest edge (`edge: 'nearest'`), Send and the sign-off (sets r3; from the
  top in r2, which covered the heading) from below a little right of the button (`edge: 'below'`, `dx`).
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
  (`public/`, copied from `studio/public/brand/`) and the two photos in the frame (`public/photo-old.jpg`,
  `photo-new.jpg`), which are Blender stills built in code by `blender/photo_stills.py` (no model, no downloaded
  picture).

## The photos in the frame

The treatment's thread (render group 1, 3 Dec 2026): the frame on the office desk and on the end card holds two
pictures. The old one (`public/photo-old.jpg`) is the family the owner only sees in a photo: the partner, the child
and the puppy sat on the grass at the park. The new one (`public/photo-new.jpg`), which drops into the frame on the
end card, has all of them, the owner in the picture and the puppy with the ball. Both are made by
`blender/photo_stills.py` from the accepted family and puppy (`family_lib.py`), faces to the camera, in the accepted
still's light, on a park in the bench set's colours (grass, hills, trees and bushes of `buildBench`, the day sky),
768 x 960 (the photo plane's 4 to 5), 128 samples, about 75 s for both. `tex3.js` `photoTex` draws them with the
print's white border; `loadPhotos()` reads them before `film.ready`.

```
python C:/Users/Meow/oo-ml/gpu_lock.py --who "cavies-film blender" -- "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P blender/photo_stills.py -- --old <abs>/photo-old.png --new <abs>/photo-new.png
ffmpeg -i <abs>/photo-old.png -q:v 2 public/photo-old.jpg    # and the same for new
```

## The family's state

The contract the Blender family is built to (owner, partner, child, puppy, pressing paw). `film.state()`
(`src/passes.js`) writes it for every frame into `state.json` beside the helpers' state; samples of one frame each
are `state-sample-desk.json`, `-home.json`, `-bench.json`, `-wave.json` and `-throw.json` in the studio's showcase
output folder (sets r2, 2 Dec 2026). `node check-reach.mjs` poses every frame of the family's shots and reports any
paw asked past the reach and the largest hand distance in the state.

Axes and units. Film coordinates: y up, one film unit is one Blender unit (a helper is about 1.1 tall). A
character's own frame: x forward (the way its face looks), y up, z to its right. `heading` is the turn about y in
radians: forward = (cos h, 0, -sin h), as the helpers. Blender: film x = Blender x, film z = -Blender y, film y =
Blender z; a turn about Blender z is the same turn about film y. Angles are radians, times are seconds, colours
are sRGB hex. Matrices are 16 numbers, column-major (three.js `elements`), in film coordinates. Values are rounded
to 4 decimals.

Body measures (`BODY` in `src/family.js`, measured from `blender/family_still.py` and `family_lib.py` on 2 Dec 2026;
unscaled body units, times the character's `scale` for world units; owner and partner 1.2, child 0.95). Where three.js
and Blender disagree about a body, Blender is right:

| measure | value |
|---|---|
| body | x -1.01 (back) to 1.25 (the muzzle's tip), y 0.04 to 3.28, half width 1.40 (at the cheeks, y 2.0) |
| eyes | (0.83, 2.37, ±0.53) |
| nose, mouth | (1.19, 2.07, 0), (1.24, 1.92, 0) |
| shoulders | the shoulder's root (0.668, 1.55, ±0.7875): `family_lib` `_shoulder`, the surface point at height 1.55 and 46 degrees round, (0.847, 1.55, ±0.877), moved 0.2 in along its normal |
| reach | a paw's middle is at most 1.35 from the shoulder's root: the Blender arm runs from the root to the wrist, at most `ARM_MAX` 1.25, and the paw's middle is 0.1 past the wrist (sets r2; it was 1.12, from the surface point); the still's paws are 0.94 to 1.03 from it. Measured on the unturned body: a head turn of more than a few degrees also turns the shoulder a little in Blender (about a third of the turn at its height) |
| arm, paw | arm radius 0.31 at the shoulder to 0.2 at the wrist; the paw's half sizes (0.16, 0.18, 0.15) |
| rest, mug hold | a paw at rest (1.12, 1.0, ±0.6); round a mug (1.49, 1.31, ±0.42) |
| seated | the root sits at y = 1.45 + 0.06 - 0.04 × scale above its set's floor (chair seats and the bench at 1.45) |

The puppy (sets r2: the stand-in is the Blender puppy, `family_lib.Puppy`, its elements, bones and pose parameters
ported to clay): scale 1.0, as the accepted film-size still poses it beside the owner at 1.2. Standing: the body from
x -0.53 to 0.59, the nose at x 1.05, the head's middle about (0.61, 1.20), the head's top 1.58 (sets r1's stand-in was
longer: body x -0.85 to 0.85, nose x 1.25, head top 1.6, at 0.9). The lips' middle, where the lead's bar sits, is
(1.0, 0.98, 0) in the head's frame; a held ball's middle (1.2, 1.08, 0).

`frames[i].family` has one entry per role: `owner`, `partner`, `child`, `pup`, `paw`. A role not on screen is
`{ role, visible: false }`. Each role has one stand-in per set; the entry is the one on screen.

- owner, partner, child: `role`, `visible`, `scale`; `place` (world: the body's root, the bottom centre of the
  body); `heading`; `lean` (forward tilt, + is forward, about the root); `leanSide` (sets r2: the side tilt about the
  root, applied with the forward tilt as the rotation Rx(leanSide) · Rz(-lean) in the body's own frame (three.js Euler order XYZ); + tips the top to
  the character's right, +z); `hop` (world units, up); `squash` (y scale;
  x and z take 1/sqrt); `seated`; `matrixWorld` (the root: place and heading, no scale); `body` (the body's world
  matrix: root, lean, hop, squash and scale; body measures go through it); `look` (`at`: the world point looked
  at, `yaw` and `pitch` of the head from the body's forward, yaw + to the character's left, pitch + up; or null:
  straight ahead); `face` (`happy`, `flat` or `tired`); `blink` (true or false); `ears` (0 as built, 1 drooped flat
  to the head; story pass 2, only the owner's slump at 9:48 PM uses it, 0 everywhere else; `family_film.py` reads it
  since the fur pass, `EAR_DROOP`); `hands`: `[left, right]`, each
  `side`, `at` (the paw's middle, world), `body` (the same point in the unscaled body frame, already clamped to
  the reach), `holds` (`mug`, `drawing`, `ball`, `laptop`, `bowl` or null) and `wave` (0 to 1, how far into a wave
  the paw is; set only in the wave of `after-evening`, 0 everywhere else; since the render's group 1, 3 Dec 2026).
  The arm runs from the shoulder to 0.1 short of the paw's middle.
- pup: `role`, `visible`, `scale` (1.0), `place` (world: the root, on the floor), `heading`, `matrixWorld`, `body`
  (the rig's world matrix, scale and the set-down height); `pose` (the preset it is in or nearest: `sit`, `crouch`,
  `run`, `jump`, `stand`) and `rig`: the parameters as `Puppy().pose()` takes them, ready to pass on: `pitch`,
  `legs` and `spread` (`fl_R`, `fl_L`, `hl_R`, `hl_L`), `head` (turn, nod, tilt), `ears`, `tail` (up, wag), `lift`
  (null: resting on the floor), `stretch`, `mouth` (`smile`, `open`, `lead`), `eyes` (`open`, `happy`); degrees.
  `look` and the tail's wag are already in `head` and `tail`; the run is `Puppy.gait(phase)`; `crouch` is new in
  sets r2 (not in `PUP_POSES`; its values are in `rig`). Kept from r1: `sit` (1 in the sit preset), `run` (1 while
  running) and `runPhase` (the gait's phase in radians, 3.3 cycles a second; null when not running), `wag`,
  `wagPhase`, `look` (`[yaw, pitch]`, radians), `holds` (`lead`, `ball` or null), `mouth` (world: the lips' middle)
  and `ball` (world: where a held ball's middle is).
- paw (the owner's right front paw at a press, alone in frame with a short forearm): `role`, `visible`, `hand`
  (`right`); `size` (times the owner's own paw: 1.0 is the Blender owner's paw at scale 1.2); `at` (the paw's
  middle, world); `dir` (unit, from the paw toward the elbow); `press` (0 to 1: the press, the paw squashes 12
  percent along dir at 1); `fore` (the forearm's length from the paw's middle in the owner's paw units, world:
  fore × 1.2 × size); `elbow` (world, where the forearm ends, beyond the frame's edge); `matrixWorld` (the paw:
  its y axis is dir, its scale is size, the mesh inside it is the owner's paw at 1.2). The palm faces -dir; the
  pad's face is at `at` minus 0.16 × 1.2 × size along dir, which is where it meets the button or the card.

`frames[i].props` (render group 3, 3 Dec 2026): the held props on screen that the Blender side needs to know about, each
`kind` (`drawing`), `holder` (the role), `size` ([width, height, thickness], world units) and `matrixWorld` (the card's
middle; it faces its own +z). Today only the child's two drawings (`userData.prop` in `day.js`).

`frames[i].light` (all shots, the helpers' night shot too):
`set` (`desk`, `office`, `home` or `bench`); `night` (0 day to 1 night); `sun`: `dir` (unit, toward the sun),
`color`, `intensity` (three.js units); `ambient`: `sky`, `ground` (hemisphere colours), `intensity`,
`environment` (the room environment's strength); `lamps`: each `name`, `set`, `on` (0 to 1), `at` (world),
`color`, `intensity` (three.js point light), `distance`, `decay`. The lamps are the office desk lamp (off at 5:02),
the home floor lamp (`home floor lamp`, on at dinner; the home pendant until sets r2), and on the desk set the night desk lamp and the monitor's glow (on in 'night'). The story cut adds `office desk lamp bounce` (on only in shot 16, `night-desk-2`).

The passes treat the stand-ins exactly as the helpers. Plate: no colour, still casting their shadows. Depth: left
out (and so are the floors: the home floor and rug, the grass and the path). Mask: flat colour per character,
read back as these exact bytes: helpers red, green, blue (`#ff0000`, `#00ff00`, `#0000ff`); owner `#ffff00`,
partner `#ff00ff`, child `#00ffff`, puppy `#ff8000`, pressing paw `#8000ff`. The plain film mode keeps the
stand-ins.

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

### A whole shot in fur: `render_shot.py`

One command renders a shot end to end (render group 1, 3 Dec 2026), and can be stopped and run again:

```
python render_shot.py --shot after-morning --mp4 <abs>/one-press-fur-after-morning.mp4 --strip <abs>/one-press-fur-after-morning-strip.jpg
```

It exports the whole shot's state, then takes the frames not yet in `out/final/<shot>/` in chunks of 16 (`--chunk`):
the browser passes for the chunk (`passes.mjs --only plate,overlay,depth,mask,held --frames ...`, in the job slots), the
fur and the contact layer (`family_film.py --layer both`, one Blender call a chunk, under the GPU lock and, inside it, in the job slots as "cavies-film blender", 6 units, since 7 Dec 2026), the join
(`join.py --check`, in the job slots). The three overlap: the next chunk's passes and the last chunk's join run while
Blender renders. Each joined frame is checked (a whole 1920x1080 PNG) and moved to `out/final/<shot>/NNNN.png`, and
that frame's plate, overlay, depth, mask and EXRs are deleted at once; when every frame is finished `out/<shot>/` is
removed, then the clip (no sound, x264 crf 15 as `render.mjs`) and the strip of eight evenly spaced frames are made.
A frame already in `out/final/<shot>/` is skipped, so a run that stops (a time limit, a crash) is picked up by running
the same command again. `out/final/<shot>/log.jsonl` keeps each chunk's timings, the time waited for the GPU lock and
the job slots, and `join.py`'s alignment numbers; a flag (a visible character with no fur measured over its mask,
or fur off its mask) is printed and logged, not fixed. `--frames a,b` renders only those (a trial). `out/final/` is
what the film is assembled from: keep it.

The whole film in fur (render group C, 3 Dec 2026): when every shot is in `out/final/`, `python assemble.py` checks that
each frame from 0 to 2712 is there once, in the folder of the shot `src/shots.js` gives it, as a whole 1920x1080 PNG,
then encodes them in order as the clips are (x264 crf 15, preset slow, yuv420p, faststart) to
`out/one-press-fur-silent.mp4`. `--check` only checks. The sound goes on with `sound.mjs` as in "Run it", with
`--video out/one-press-fur-silent.mp4`.

`family_film.py --layer both` renders the two layers from one scene build and one pose a frame, with each layer's own
settings (128 samples full size with the border; 16 samples half size, whole frame). Blender's persistent data is
off in that mode: with it on, the contact layer kept the set mesh from the fur render and came out different. The
joined frame matches the two separate runs to at most 7 of 255 (mean 0.03), as two separate runs match each other.
On after-morning (all three at the table, two frames each way) 20.5 s a frame against 18.9 + 8.4 s for the two runs,
and one scene build (about 30 s) a chunk instead of two.

Measured on the three home shots (render group 1, 3 Dec 2026, RTX 4090, 294 frames, all three at the table, the puppy
too at dinner): browser passes 1.3 to 1.4 s a frame, Blender 22.4 s (before-morning), 25.3 s (after-dinner), 23.5 s
(after-morning) a frame including each call's scene build of 31 to 38 s and its first pose of about 30 s (the
frames after a call's first: 18.7, 20.8 and 14.5 s), the join 3.0 to 3.5 s. With the stages overlapped a shot takes
about its Blender time: after-morning 23.8 s a frame of wall time. Finished frames are about 2.2 MB each.

Measured on the helpers' shots (render group A, 3 Dec 2026, RTX 4090, 737 frames, wall time a frame with the stages
overlapped): pile 3.8 s (nobody in view), press 6.9, arrive 13.1, munch 13.2, enquiry 12.3, board 7.0, draft 9.1, send
15.4; Blender alone 2.2 to 14.9 s a frame, the join 3.2 to 4.3 s. All eight took 2 hours 5 minutes of wall time.

Measured on group B (render group B, 3 Dec 2026, RTX 4090, 737 frames, wall time a frame): yes 14.1, won 11.3, job
16.1, everyday 22.6, inbox 7.9, report 8.5, sheet 7.5; Blender alone 6.7 to 21.5 s a frame, the join 5.5 to 6.4 s.
All seven took about 2 hours 25 minutes of wall time.

Measured on group C (render group C, 3 Dec 2026, RTX 4090, 550 frames, wall time a frame): money 9.5, wide 7.5, night
10.3, end 10.8; Blender alone 5.6 to 10.1 s a frame, the join 5.0 to 6.3. All four took about 1 hour 30 minutes of wall
time, of which about 24 minutes were waits for the job slots.

Measured on the story cut's trial (4 Dec 2026, RTX 4090, 128 samples, 19 frames, calls of one to three frames).
Blender a frame, render only: helpers on the desk 6.0 (press, the paw) to 19.9 (eat, three helpers close); the owner
at night 10.9 to 12.4, plus 4.2 to pose the first frame of a call and about 1.7 each frame after; night-desk-2 8.0
to 10.6; the end card 12.1; the plates (shots 2 and 17a) 1.8 to 3.2. Dinner 13.9, plus 22.4 to pose its first frame.
Each call builds its scene in 1 to 28 s (5 to 7 for most). The browser passes 2.4 to 6.6 s a frame in one-frame
calls (the browser's start included; about 1.3 in a whole shot). The join 3.0 to 5.8 s a frame in the job slots.
The overlay at assembly: 18 frames drawn in 5.2 s, laid on 19 frames in 4.2 s. Extrapolated with the stages
overlapping (wall about the larger of Blender and the join, plus 1 s): about 6.5 hours of card time for the 1,633
frames. Shots 1, 2, 5, 7 and 17 about 2 hours; the five list shots, 14 and 15 about 2 hours; shots 3, 4, 6, 13 and
16 about 2 hours 15 minutes.

Measured on group 2 of the story cut (4 Dec 2026, RTX 4090, 480 frames, wall time a frame with the stages overlapped):
the five list shots 11.5 to 12.7 s (50 minutes in all, not the 62 extrapolated), done 13.0 (22 minutes), dinner
20.6 (41 minutes); Blender alone 9.9 to 20.1 s a frame, the join 4.6 to 5.0.

Measured on group 3 of the story cut (4 Dec 2026, RTX 4090, 531 frames, wall time a frame with the stages overlapped):
one-more 14.1 s (103 frames, 24 minutes), morning-desk 14.0 (103, 24 minutes), pop-up 16.5 (68, 19 minutes), send-one
16.0 (120, 32 minutes), night-desk-2 10.0 (137, 23 minutes). Blender alone 9.6 to 15.9 s a frame, the join 4.8 to 6.5.
All five took 2 hours 2 minutes of wall time, against the 2 hours 15 minutes extrapolated.

Overlay proof (frame 1416, one Blender EXR joined twice). The old path (the join lays the overlay) against the new
(the join leaves it off, `assemble.py --cut story --png` lays it on): at most 1 of 255, mean 0.0045, on 23,078
pixels, all inside the caption's soft edges (rounding where the overlay is partly clear). The same join run again
against the finished frame: 0. Old-cut check (two frames rendered again to scratch, against `out/final/`): munch 620
and after-evening 2138, at most 6 of 255, no pixel over 7.

- `src/passes.js` adds `film.pass(t, mode)`, `film.read()` and `film.state()` to the page. In the plate the cavy
  materials draw no colour and no depth but still cast their shadows; the pile shells are hidden. The depth pass
  is the set without cavies and without the floor (the floor can never be in front of a cavy), as float32
  camera-axis distance, bit for bit, at the render size (twice 1920x1080). Blender's Z pass is the same measure.
- `blender/cavy_lib.py` builds the cavy for both `cavy_still.py` and `cavy_film.py`. `cavy_film.py` builds each
  cavy once and moves it per frame (the fibres are fixed to the body; hop, squash and the chewing wobble are the
  root's transform). Its header lists which parts of the state it honours.
- `blender/family_lib.py`: the family (owner, partner, child; look accepted 2 Dec 2026, family round 2) and the
  puppy, each built once and then posed by parameters, as `cavy_film.py` does for the helpers. It uses
  `cavy_lib.py` without changing it. `Member('owner').pose(...)` takes: `place` (Blender point under the body),
  `heading`, `scale`, `lean` (forward, sideways; radians, about the base), `seated` (feet forward on the seat edge)
  or standing, `feet` (a step for each foot), `hop`, `squash`; `head` (turn, nod, tilt, up to 30, 20 and 15
  degrees: as far as a stuffed toy bends) or `look` (a point; the eyes take what the head cannot); `eyes` (open,
  half, happy, closed) and `gaze`; `mouth` (happy, flat, tired, open); `arms` {'R', 'L'}: each the point the paw's
  middle goes to, the way its palm faces, `cup` (the radius it wraps round: half a held thing's width plus 0.12),
  `toes`, `alone` (an arm shown without its body, furred all round). R is the member's own right (+z in film
  coordinates). An arm is the round-2 one-piece arm, coloured from the coat behind it, at most 1.25 from the
  shoulder's root (a paw asked to go further stops short and says so); `caps` are keep-out capsules for held
  things. The full list is the module's docstring. The puppy: `Puppy().pose('sit' | 'run' | 'run2' | 'jump' |
  'stand', place, heading, scale, ...)` with `pitch`, `legs`, `spread`, `head`, `ears`, `tail`, `lift`, `stretch`,
  `mouth` (smile, open, lead) and `eyes` (open, happy); `gait(phase)` gives a run cycle; `at(bone, point)` places a
  prop (the lead, the ball) on it. `rug()` and `still_light()` are the accepted still's rug and light.
- What a pose costs (RTX 4090 PC, full density): building a member once takes 5 s (owner), 17 to 21 s (partner, the
  scarf) and 4 s (child); the puppy 1.4 s. Moving whole objects is free: place, heading, scale, lean, hop, squash,
  seated, feet. The head, look, eyes, gaze, mouth and arms rework the body's fibres from the arrays kept at build,
  with no regrowing: 1 to 2 s a member for each pose (0.7 to 1.7 s of it the fibres, 0.25 s the arms). The first pose of each member also clears the fibres
  from the scarf once and keeps that (17 s for the partner, 4 s for the owner). A puppy pose is 0.4 to 0.5 s (its
  fibres are skinned to the rig, never trimmed). Only a new character, seed or density grows fibres again.
- Render times at 1920x1080 (Cycles, OptiX): all three at the table 17.6 s at 128 samples, 28.6 s at 256; the owner
  alone 9.8 s and 14.8 s; the puppy alone 5.8 s and 7.6 s. With posing, a frame of all three is about 24 s at 128
  samples (about 4 hours for the film's 600 family frames) and 35 s at 256 (about 6 hours); the owner alone about
  12 s at 128 (2 hours).
- `blender/family_still.py`: the family at a breakfast table with the three helpers on it, as one still (family
  goal, round 2; target in studio-os `growth/showcase/family/TARGET.md`), built through `family_lib.py`; it still
  makes the accepted picture (0.46 of 255 mean difference from `family-blender-r2.png`, below the 1.2 a different
  seed gives). About 83 s (39 s building, 44 s rendering at 256 samples). For trials: `--quick` (960x540, 48
  samples, a quarter of the fibres), `--nofur`, `--only owner,child`, `--view owner` (one character's head, arms
  and what it holds), `--nohelpers`, `--noprops`; `--el`, `--dist`, `--fov`, `--ty`, `--tz` move the camera.
  `python C:/Users/Meow/oo-ml/gpu_lock.py --who "cavies-film blender" -- "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P blender/family_still.py -- --out out/family.png`
- `blender/puppy_still.py` (the puppy's look, round 1): `--mode still` (beside the child and a helper on the
  still's rug), `poses` (sit with the lead, run, jump for the ball; side and three-quarter), `filmsize` (the bench
  shot, the camera moved until the puppy is `--px 170` pixels tall), `concept` (framed as the rough's puppy);
  `--time` renders the puppy alone. The lead and ball are stand-ins.
- `blender/family_poses.py` (the family's poses, round 1): one still per pose the film asks for, at the
  animatic's framings, with stand-in blocks for the table, laptop, paper, desk, lamp, bench and button. Cells
  after-morning, before-morning, before-night, after-evening, leave, throw-windup, throw-release, after-dinner,
  press; `--cells`, `--full <cells>` (1920x1080, 256 samples), `--time`, `--quick`. About 5 minutes for every cell
  at 960x540 and 128 samples, four of them full size, and the timings. The press is an insert: the owner's arms
  are short beside its round body, so it stands where its right paw just reaches and only that arm is rendered
  (`alone`), as the film's state has it (`paw`).
- `blender/family_film.py` (family round 2, the family in the film): reads `film.state()` and builds each
  character once (the helpers as `cavy_film.py` does, the owner, partner and child through `family_lib.py` with
  their held props left to the browser, the puppy, the press paw), then poses them per frame from `family`. It
  renders the same two layers as `cavy_film.py` (`--layer cavies`, `--layer contact`), so `join.py` joins it the
  same way; object indices: helpers 1 to 3, owner 4, partner 5, child 6, puppy 7, paw 8, the story cut's rep 9. Same commands as above
  with `family_film.py` in place of `cavy_film.py`; also `--roles owner,pup`, `--nofur`, `--noset`, `--density`,
  `--preview`. A member whose pose has not changed since the last frame is not re-posed.
  - Grips (`fam_kwargs`): a mug or bowl is held between two inward palms cupped round it; the laptop with palms down
    on the keys; the ball palm up. The drawing (render group 3): each paw sits just past a side edge, just in front
    of the paper (`day.js` `drawHold`), its palm and pink pads turned up off the paper toward the camera
    (`DRAW_PALM`: the camera, the paper's normal and inward, weighted), and a sheet of keep-out capsules over the
    paper (`PAPER_R` 0.07, from the state's `props`) keeps the body's fibres off it.
  - The head in a forward tip (render group 3): leaning forward past `TIP_LEAN` (0.1, fully at 0.2) the head turns
    the face at most `FACE_MAX` (35 degrees) from the camera and the eyes take the rest of the look. Only the throw's
    follow-through (after-lunch 2035 to 2053) reaches it: there the owner's glasses, rigid with the face, stood out
    past the head's outline as the body tipped and the head turned away toward the ball. A paw the state marks as waving (`hands[].wave`; nothing
    is guessed from the paw's height, which once turned the throw's release into a wave for five frames) is moved
    across the view by that amount and, past 0.6, turns its palm to the camera with its pink pads, the arm's fur
    parted from the cheek's, the ear on that side lifted clear. An empty paw raised high without it is the throw's
    follow-through. The ears lag a hop (they flop up as
    the body falls and down as it rises). Faces follow the state's `face`; a happy member hopping or with a paw
    up opens its mouth.
  - The press paw (`family_lib.PressPaw`): a forearm and a paw that is felt, not pile: fine dense fibres (a gap of
    0.0072 on the paw, 0.0105 on the forearm, 16 fibres to a clump), the owner's coat on the forearm, the pink palm
    and toe beans toward the button. Placed by the state's `paw.matrixWorld`, which carries the press squash.
  - Light follows the state's `light`. The sun takes its direction, colour and strength (1.75 for every 2.05 of
    the browser's); the sky, the fill and the rim take the ambient's colours and strength (1.0 at the day desk's
    hemisphere 0.8 and environment 0.3); each lamp the browser lights (office desk lamp, home floor lamp, night desk
    lamp, the night monitor's glow) is a point light at its place with the browser's fall-off worked out at the
    characters. So the fur is warm under the evening lamp and dim, not glowing, at night.
  - The set: a mesh made from the browser's depth pass (every fourth pixel, coloured from the plate, cut where the
    depth jumps) stands in for the room. The camera does not see it; it blocks and bounces the sun, so a character
    under the table or behind the desk is shaded, and it catches the contact shadows where the set really is
    (chair seats, the bench, the table top), not only on the floor. The contact layer renders the whole frame (no
    border) with its depth, and `join.py` draws a contact shadow only where that depth matches the set's.
  - `sheets.py --grid` (labelled grid of pictures, `--grid-cell 960x540`) and `--evenstrip` (evenly spaced frames
    of a folder) make the round's sheet and the clips' strips.
  - Measured on the three round-2 clips (RTX 4090, 128 samples, calls of 16 frames, each call's scene build of 25 to
    40 s included; GPU-lock waits not): after-evening 10.6 s a frame for the cavies layer, 5.9 contact; the bench
    12.9 and 7.8; after-morning (all three at the table) 17.6 and 9.5; the join 3.2 to 3.3 s a frame in the job
    slots. Overall 21.7 s of GPU and 3.3 s of join a frame: the film's 600 family frames about 3.6 hours of GPU
    and 0.6 hours of joining (extrapolated). Keep each Blender call to about 16 frames (5 minutes) so a
    background job's time limit never cuts one off.
  - Held things: day.js puts a held ball's middle at the paw point, so the Blender paw goes under it, palm up, and
    the body's fibres part round it. Since render group 3 the lap hold of the throw is out by the cheek, not at the
    mouth, and the ball is a vessel in the `held` pass while it is held. A waving paw moves 0.3 away from the head across the camera's view, the head
    turns half toward the camera and the mouth smiles, eased in by the state's `wave`.
- `blender/join.py`: cavy over set where the cavy is nearer (compared at twice the size, then averaged, so fur
  edges over a prop stay soft), the film's tone mapping and vignette applied to the cavy layer, a share of its
  tilt-shift (below), then the captions on top.
- The `held` pass (render group 2, 3 Dec 2026): `film.pass(t, 'held')` draws the props marked `userData.vessel` in
  `day.js` white where the plate shows them and the rest of the set black, the characters left out (1920x1080, read
  as the mask is; `passes.mjs --only ...,held` writes `held/NNNN.rgba`). The vessels are the mugs and bowls at home
  and, since render group 3, the thrown ball while the owner's paw holds it (after-lunch, before the release). For
  the family `join.py` takes, inside a vessel, the depth of its front below each pixel in the same column as the
  prop's depth (the camera looks down on them), so fur pressed into a mug, a bowl or the ball does not show through
  it; and it keeps the half-size contact shadow off the vessels. A shot with no `held/` folder joins as before.
- `join.py` at held props (render group 2): Cycles gives a pixel's depth from one sample, so single fibres round a
  held prop won and lost the depth test pixel by pixel. `--zmed` (default 5): near a prop (within `--contest`, 1.0)
  the fur's depth is the median of the fur depths over that many pixels across, its surface rather than single
  fibres (1: off). For the family a prop wins a tie: fur shows only where its surface is more than `--hold-start`
  (-0.02) in front of the prop, eased in over `--hold-soft` (0.08; 0 keeps the helpers' rule, `--near`).
  `--vessel-depth` (1.0): how far behind a held vessel's front still counts as the vessel. `--edge` (4): where a prop
  hides part of a pixel's fur, that part takes the prop's colour from the nearest pixel the prop covers whole, at
  most this many pixels away (0: the plate, which showed a light fringe). `--debug` writes the visibility, the hidden
  share, the prop colour and the fur alone beside each joined frame. The helpers' shots are unchanged by all of it.
- The floor in the join (render group A, 3 Dec 2026): the depth pass leaves the floor out, so fur more than `--below`
  (0.1) under the floor (y = 0) is hidden, eased over `--below-soft` (0.1). In 'arrive' a helper waits under the desk
  until it pops out of the in-tray, and its feet showed under the tray.
- Walls in the join (render group B, 3 Dec 2026): a helper wins a depth tie with a prop (`--near`, 0.03) only where the
  prop's surface faces up, as a card lying under a foot does. On a wall the fur shows fully only `--wall-lead` (0.07)
  in front of it, eased over `--near`. In 'arrive' the helpers rise behind the in-tray's back wall, and the Blender
  nose, longer than the stand-in's, reached up to 0.034 into the wall's face: the nose and lips showed on the white
  tray at 492, 493, 500, 501, 507 and 508. The surface's direction comes from the depth pass; a wall counts only where
  it is more than a few pixels wide, so a card's thin edge is not one. `--wall-lead 0` is the old rule. Of the
  finished frames it changes only those six and 509 (a few rows of chin at the rim); munch 620, 655 and 673 are the
  same to the pixel.
- The paper plane in 'yes' (render group C, 3 Dec 2026): the Blender helpers are taller than the stand-ins, and the
  plane took off from between their heads, its wing through the teal helper's head (1038 to 1044). Now it starts
  `PL_LIFT` (1.4) higher, flies level above the tufts and meets its old path at `PL_JOIN` (0.27 of its eased flight,
  frame 1048) with the same place and heading (`day.js`). Same timing and size. Only the plates of 1038 to 1047
  changed; those ten frames were rendered again.
- The filed card (render group C, 3 Dec 2026): after a helper eats a document, a card is filed out of its head
  (`fly(..., rise = true)` in `main.js`: the two in 'enquiry', the two in 'inbox'). It used to start inside the
  Blender head, and the tuft was drawn across it with a ragged edge. Now it starts `CARD_BACK` (1.3) further from the
  camera along the view and `CARD_DROP` (0.3) lower, hidden by the fur, and the offset eases out by `CARD_JOIN` (0.3)
  of its flight, when it is above the tuft; from there the path is the old one. Same timing, same folder. Plates
  changed only at enquiry 742 to 747 and 749 to 754, inbox 1470 to 1475 and 1505 to 1510; those 24 frames were
  rendered again. No other shot files a card out of a head: the invoice in 'money' flies from the invoice card, the
  template in 'report' from the left, the templates in 'job' drop from above.
- The contact shadow for the helpers (render group A): with nobody of the family in view (the press paw does not
  count) `join.py` keeps the helpers' floor rule (the shadow hidden only under props more than `--lift` above the
  floor), as the accepted munch was joined. The shadow's own depth from the set mesh is used only with the family in
  view: on the helpers' cards its cut every fourth pixel left saw teeth along each card's edge.
- With nobody in view (the pile shot) `family_film.py` renders an empty corner of the frame; a zero border stopped
  Blender with "Image too small".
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
