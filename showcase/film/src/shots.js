// The cut. Every shot boundary is a hard cut on a beat of the music, on a whole frame (30 fps).
//
// The music is "Stylin'" (JMHBM, CC BY 4.0), used from 9.0 s into the track, where the bass enters.
// Beat grid, measured from the audio on 2 Dec 2026 (librosa beat_track on 9 s to 109 s of the track: 173 beats,
// a straight line fitted through them, the worst beat 0.022 s off the line):
//   beat n of the film falls at BEAT0 + n * BEAT = 0.1457 + n * 0.57147 s (105.0 bpm).
// The film starts at 0 (the track's 9.0 s), so the first shot is 6 beats plus the 0.146 s before the first beat.
// Each shot is a whole number of beats; its length is within 0.3 s of the treatment's (studio-os
// growth/showcase/TREATMENT.md, 2 Dec 2026). `mid` is an inner cut inside a shot, also on a beat.
// [name, beats, { mid: beats into the shot, cam: borrow another shot's camera }]
export const BEAT0 = 0.1457, BEAT = 0.57147;
// Two cuts. The default is the cut above (26 shots, 90 s, the one rendered in fur on 3 Dec 2026). The story cut
// (TREATMENT-3.md, 5 Dec 2026; TREATMENT-2.md before it: one evening, lost and given back) is chosen by ?cut=story on the page and by
// --cut story on render.mjs, passes.mjs, sound.mjs and check-reach.mjs.
export const CUT = (() => {
  if (typeof location !== 'undefined' && location.search) { const c = new URLSearchParams(location.search).get('cut'); if (c) return c; }
  if (typeof process !== 'undefined' && process.argv) { const i = process.argv.indexOf('--cut'); if (i > 0) return process.argv[i + 1]; }
  return 'old';
})();
export const STORY = CUT === 'story';
// r9 (TREATMENT-4.md, 9 Dec 2026: two shots for more clients): ?r9=1 on the page, --r9 in node. Off, the story cut is r8's
// exactly (17 shots, 104 beats), so r8 still assembles as it is. On, 'yes' and 'next' stand between send-one and done.
export const R9 = STORY && (() => {
  if (typeof location !== 'undefined' && location.search) return new URLSearchParams(location.search).has('r9');
  if (typeof process !== 'undefined' && process.argv) return process.argv.includes('--r9');
  return false;
})();
export const R9_Q = R9 ? '&r9=1' : '';   // for the scripts that open the page
const oldList = [
  ['before-morning', 6],     // home, 6:40 am: breakfast; the owner works through it; the drawing gets no look
  ['before-lunch', 5],       // the desk, 1:05 pm: the sandwich untouched; the puppy waits at the door
  ['before-night', 6],       // the desk, 9:47 pm: lamp on, pile higher; "Dinner's getting cold"
  ['pile', 6],               // next morning; an enquiry lands
  ['press', 5],              // the owner's paw: one press
  ['arrive', 4],             // the cavies pop out of the in-tray (was the card "The cavies do the rest.")
  ['munch', 8],              // they eat the pile
  ['enquiry', 5],            // the enquiry: numbered, filed (6 beats in pass 1; the hold after 'Filed.' is shorter)
  ['board', 4],              // logged
  ['draft', 6],              // the proposal drafts itself
  ['send', 5],               // nothing goes out until you say so
  ['yes', 4],                // out of the window as a paper plane, back with a tick (was the card "The client says yes.")
  ['won', 7],                // the reply comes in; you press Won (8 in pass 1; the press 0.2 s earlier)
  ['job', 8],                // the whole job sets itself up
  ['everyday', 4],           // sunrise, the calendar, the post (was the card "Then the everyday work.")
  ['inbox', 6],              // documents come in: filed, ticked off, chased
  ['report', 8],             // a report drafted and checked; you sign it off
  ['sheet', 6],              // calculations run and check themselves
  ['money', 6],              // invoices numbered, filed, tallied
  ['wide', 6],               // built inside the tools you already use (7 in pass 1)
  ['after-lunch', 7, { mid: 2 }],     // the desk at 1:05, the chair empty | the bench: a slow throw, the puppy runs
  ['after-evening', 5],      // the desk at 5:02: the laptop closes, the lamp goes off, a wave, the owner leaves
  ['after-dinner', 5],       // home, 6:30 pm, warm evening light: all three at dinner, the drawing on the wall
  ['night', 8],              // long runs overnight, results checked
  ['after-morning', 6],      // home, 6:40 am: no laptop; the owner looks at the drawing
  ['end', 12, { mid: 4 }],   // close on the frame as the new photo settles | the pitch (10 beats in pass 1)
];
// The story cut, round 3 (studio-os growth/showcase/TREATMENT-3.md, 5 Dec 2026: the family waiting, the night into
// day, the call, the Cavies rep who hands over the button and the helpers): 19 shots, 116 beats, 66.44 s, 1,993
// frames. Its shots have their own names, so nothing of the old cut's timeline fires in it. `cam` borrows a view of
// the old cut whole (its set, camera, poses and light): the 5:02 exit and the dinner. `lead`: the borrowed action
// starts that many seconds into the shot.
// `was`: a shot kept from round 2 (commit 2b62868) is posed at its round 2 time. The beat it started on then is given,
// and main.js poses the shot as if it still started there (the overlay keeps the new time), so its picture under the
// overlay is round 2's frame for frame, and its fur frames (out/final-story/<shot>/) can be used again.
// Pass 4 (TREATMENT-3.md, "Pass 2: Meow's notes on the animatic", 5 Dec 2026): 18 shots, 115 beats. The split
// replaces home-wait and photo: one frame, two halves side by side (`split`: the view of each half, left and right).
const storyList = [
  ['night-desk', 7],                     // 1   9:47 PM  the owner types alone; the phone: "Dinner's getting cold" (r4: 8 beats to 7)
  ['split', 7, { split: ['home-wait', 'photo'], was: 8 }],   // 2   9:47 PM  the dinner table at home | the photo on the desk
  ['all-night', 10],                     // 3   9:48 PM to 9:00 AM  one more enquiry; the night runs into day (r4: 12 beats to 10)
  ['call', 5, { was: 27 }],              // 4   9:00 AM  the paw holds the phone: "Cavies Studio", "Calling"
  ['handshake', 6],                      // 5   the Cavies rep and the owner shake paws
  ['handover', 6],                       // 6   the case on the desk: the button and three helpers come out
  ['press-one', 5, { was: 24 }],         // 7   the paw presses the button
  ['go', 4],                             // 8   the helpers run to the pile
  ['list-draft', 4, { was: 53 }],        // 9   Proposals.
  ['list-file', 4, { was: 57 }],         // 10  Filing.
  ['list-report', 4, { was: 61 }],       // 11  Reports.
  ['list-sheet', 4, { was: 65 }],        // 12  Spreadsheets.
  ['list-invoice', 4, { was: 69 }],      // 13  Invoices.
  ['send-one', 7, { was: 55 }],          // 14  "Send P-0412 to Dana?" and the paw presses Send
  // r9 (TREATMENT-4.md): the reply comes in under the Sent card and the pair cheer; then the mirror of all-night in the
  // afternoon: a new enquiry lands on the clear desk and the owner presses at once. 5 + 7 beats: 12 keeps the music's
  // four-beat bars at the join (sound.mjs), and next's action needs the seventh. 'yes' is drawn as the view 'reply'
  // (the old cut has a view 'yes', day.js's paper plane).
  ...(R9 ? [['yes', 5, { cam: 'reply' }], ['next', 7]] : []),
  // 'overnight' (7 beats, "The long runs go overnight.") was cut on Meow's note of 6 Dec 2026 (fur r3): the laptop shut
  // in 'done' says the cavies keep working. Its view stays in story.js, unused.
  ['done', 7, { cam: 'after-evening', lead: 0.3 }],    // 15  the laptop shut, a wave, the owner leaves; the lamp stays on
  ['dinner', 6, { cam: 'after-dinner', was: 68 }],     // 16  6:30 PM  home (r4: 7 beats to 6)
  ['photo-end', 14, { mid: 4, was: 83, stored: 101 }], // 17  the photo, the new photo | the end card (10 beats)
];
// Fur r4 (Meow's eight notes, 7 Dec 2026): 104 beats, 1,787 frames, 59.57 s. Three shots that are rendered again lose
// beats (night-desk 8 to 7, all-night 12 to 10, dinner 7 to 6), so every shot after night-desk starts earlier. A kept
// shot is posed at the time its finished frames were made (`was`: the split's right half, the call, the five list
// shots, send-one, photo-end), so its picture does not change, and assemble.py reads frame n of today's cut from
// frame n - (a - was) of its folder (KEPT there). The shots rendered again are posed at today's time (press-one keeps
// round 2's `was`, as r3 rendered it) and their frames are numbered by today's cut, in out/final-r4/<shot>/.
// The split's halves: `?half=left` or `?half=right` on the page (`--half left` in node) draws that half's view
// full frame, as a plain view, so its passes and film.state() are those of an ordinary shot (the fur can follow).
// Without it the page draws both halves and lays them side by side (main.js, SPLIT in story.js).
export const HALF = (() => {
  if (typeof location !== 'undefined' && location.search) { const h = new URLSearchParams(location.search).get('half'); if (h) return h; }
  if (typeof process !== 'undefined' && process.argv) { const i = process.argv.indexOf('--half'); if (i > 0) return process.argv[i + 1]; }
  return null;
})();
const list = STORY ? storyList : oldList;
export const SHOTS = {};
const fr = (s) => Math.round(s * 30) / 30;
let beats = 0;
export const ORDER = list.map(([name, n, o = {}]) => {
  const a = beats === 0 ? 0 : fr(BEAT0 + beats * BEAT);
  const s = { name, a, b: fr(BEAT0 + (beats + n) * BEAT), beats: n, cam: o.cam };
  if (o.split) s.split = o.split;
  if (o.mid) s.mid = fr(BEAT0 + (beats + o.mid) * BEAT) - a;   // seconds into the shot
  if (o.lead) s.lead = o.lead;
  if (o.stored !== undefined) {   // fur r3: where its finished frames are numbered from
    s.stored = fr(BEAT0 + o.stored * BEAT);
    // the inner cut keeps the frame it had then, counted from the shot's start (photo-end: 69 frames in; on today's grid
    // the beat falls almost half way between two frames and would round one frame earlier). Still within 0.02 s of the beat.
    if (o.mid) s.mid = fr(BEAT0 + (o.stored + o.mid) * BEAT) - s.stored;
  }
  if (o.was !== undefined) { s.was = fr(BEAT0 + o.was * BEAT); s.wasB = fr(BEAT0 + (o.was + n) * BEAT); }   // the story cut: where a kept shot started and ended in round 2
  beats += n; SHOTS[name] = s; return s;
});
// In the story cut the old cut's shots exist only as stubs far past the end, so every old timeline (main.js) stays
// at its start and its stations stay hidden.
if (STORY) for (const [name, n, o = {}] of oldList) if (!ORDER.some((s) => s.name === name)) SHOTS[name] = { name, a: 1e4, b: 1e4 + n * BEAT, beats: n, stub: true, ...(o.mid ? { mid: o.mid * BEAT } : {}) };
export const DURATION = ORDER[ORDER.length - 1].b;
export const shotAt = (t) => ORDER.find((s) => t < s.b - 1e-6) || ORDER[ORDER.length - 1];
// Which set and camera a moment uses: a shot with an inner cut has two views, 'name' and 'name:2'.
// The split: `half` ('left' or 'right'; HALF when the page was asked for one half) picks the view of that half.
export const viewOf = (shot, t, half = HALF) => (shot.split ? shot.split[half === 'right' ? 1 : 0] : shot.mid !== undefined && t - shot.a >= shot.mid - 1e-6 ? `${shot.name}:2` : shot.cam || shot.name);
