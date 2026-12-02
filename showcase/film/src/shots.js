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
const list = [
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
export const SHOTS = {};
const fr = (s) => Math.round(s * 30) / 30;
let beats = 0;
export const ORDER = list.map(([name, n, o = {}]) => {
  const a = beats === 0 ? 0 : fr(BEAT0 + beats * BEAT);
  const s = { name, a, b: fr(BEAT0 + (beats + n) * BEAT), beats: n, cam: o.cam };
  if (o.mid) s.mid = fr(BEAT0 + (beats + o.mid) * BEAT) - a;   // seconds into the shot
  beats += n; SHOTS[name] = s; return s;
});
export const DURATION = ORDER[ORDER.length - 1].b;
export const shotAt = (t) => ORDER.find((s) => t < s.b - 1e-6) || ORDER[ORDER.length - 1];
// Which set and camera a moment uses: a shot with an inner cut has two views, 'name' and 'name:2'.
export const viewOf = (shot, t) => (shot.mid !== undefined && t - shot.a >= shot.mid - 1e-6 ? `${shot.name}:2` : shot.cam || shot.name);
