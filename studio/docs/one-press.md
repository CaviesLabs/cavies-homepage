# The /one-press page

A page where the visitor makes the three presses of the film "One press": Start, the button in the picture, and
Send on the card. The target Meow said yes to on 8 December 2026 is in the studio repo,
`growth/showcase/page/TARGET.md`. The page is noindex, is not in the sitemap and no other page links to it, until
Meow accepts it.

- `app/one-press/page.tsx`: the page, its noindex, the music's credit, and the no-JavaScript version (the three
  pieces with the browser's own controls, and the enquiry link).
- `components/one-press-film.tsx`: the presses, the counter, the captions as text, sound, reduced motion.
- `lib/one-press.ts`: the hold frames, where each thing to press sits in the picture, the film's captions and
  their times, and the five jobs with the moment each is shown done.
- `public/one-press/`: the pieces and the stills.

## How it plays

The film is cut at two holds. A piece ends on its hold frame and the next starts on the frame after it.

| Piece | Film frames | Ends on |
|---|---|---|
| 1 | 0 to 728 | 728: the button in close-up, "You press one button." in, the paw not yet in the frame (it enters at 730) |
| 2 | 729 to 1236 | 1236: the card "Send P-0412 to Dana?", "Everything is one click." in, the paw not yet in (it enters at about 1240) |
| 3 | 1237 to 1786 | 1786: the end card, the film's last frame |

Start loads and plays piece 1; while a piece plays, the next one loads. Each piece's poster is the frame it
follows. At a hold the thing to press has a lime ring, a line above the picture says what to do, and the press
takes the keyboard focus. On the end card, "Get your time back now" is a link to `/contact`.

The counter: the visitor's presses (Start, the button, Send) and the jobs the cavies did. A job counts when the
film shows it done: the helper's hop at the end of each list shot (the proposal at 30.13 s, filing 32.45 s, the
report 34.70 s, the spreadsheet 36.97 s, the invoice 39.32 s). Nothing else is counted. Play straight through
runs the three pieces with no holds and counts no presses.

Laptop (wider than 760 px): the film as it is, 16:9, its captions in the picture. Phone (760 px and under): the
square picture with no captions; the page writes the film's captions below it at the film's times, a word at a
time. The shape is set when the visitor presses Start.

Reduced motion: no video plays. Start shows the first hold's still, the button shows the second's, Send shows the
end card; the captions and the counter follow. Play straight through is not offered. Nothing has sound until the
visitor turns it on.

## Making the files again

From `showcase/film/` in the worktree that has the film's frames (`out/` is git-ignored; the frames are only on
the studio PC):

```
python ~/.cavies/job_slots.py --who "cavies-site one-press" --units 4 -- python clips.py --clip page --name r1
python ~/.cavies/job_slots.py --who "cavies-site one-press" --units 4 -- python clips.py --pieces ../../studio/public/one-press --name r1
```

The first makes the square picture of the whole film (`out/clips/page-square-r1.mp4`): the clips' square windows
shot by shot, no captions, the end card set again for the square, and the film's own mix. Three shots no clip
used have their own windows in `clips.py` (`call`, `handshake`, `send-one`). The second cuts that file and the
accepted film (`Cavies Studio/output/showcase-2026-12/one-press-story-fur-r8.mp4`) into the six pieces and writes
the eight stills (start, hold-1, hold-2, end, in each shape). The film itself is not changed.

The videos go through the Worker for byte ranges, as the Oddly Orderly trailer does (`assets.run_worker_first`
covers every `.mp4`; see `cloudflare-workers.md`, "Video byte ranges"). `public/_headers` gives the pieces and the
stills the trailer's cache rule (a day, then revalidate). The Worker's video cache keeps its copy as long as that
rule says, so without it every range request in production would be cut by the slower path.
