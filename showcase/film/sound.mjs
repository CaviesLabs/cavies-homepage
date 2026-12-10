// Builds the film's sound from the studio's house library and lays it under a rendered picture.
//   node sound.mjs --video out/one-press.mp4 --bed playful-104/take0 --out out/one-press-sound.mp4
//   --cut story: the story cut's own cue list (below), its own end, and out/story/ for the files
// The cue times come from the same shot list the picture uses (src/shots.js), so a recut moves the sound too.
// Sources: studio-os/design/library (music beds by ACE-Step 1.5, effects by Stable Audio 3, all picked or kept
// by Meow in November 2026). Nothing here is recorded from, or belongs to, a client.
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { SHOTS as S, DURATION, STORY, R9, BEAT0, BEAT } from './src/shots.js';
import { AN_INV, ALL_NIGHT_TURN } from './src/night.js';

const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const LIB = arg('lib', 'C:/Users/Meow/Documents/ChatGPT/Cavies Studio/studio-os/design/library');
const bed = arg('bed', 'playful-104/take0');
const video = arg('video', STORY ? 'out/story/one-press-story.mp4' : 'out/one-press.mp4');
const out = arg('out', STORY ? 'out/story/one-press-story-sound.mp4' : 'out/one-press-sound.mp4');
const cosy = process.argv.includes('--cosy');   // warmer bed, softer clicks
const launch = process.argv.includes('--launch');   // a beat-led bed that leads the mix: the soft clicks of --cosy, the bed left bright and louder
// --stem bed|cues|pre (story fur r3): write only that part of the mix as a WAV at --out, before the loudness pass
// (pre: the whole mix before it), to measure the parts one by one. No picture is touched.
const stem = arg('stem', '');
const notch = (arg('notch', '') || '').split(',').filter(Boolean).map(Number);   // steady pad notes to take out of the bed, in Hz
mkdirSync('out', { recursive: true });

// which take of each effect is used; superseded takes (-v1..-v3 of the five redone families) are never used
const FX = {
  tap: ['ui/tap-v4', 'ui/tap-v5', 'ui/tap-v6'], confirm: ['ui/confirm-v1', 'ui/confirm-v2'], page: ['ui/page-v1', 'ui/page-v2'],
  slide: ['paper-and-card/card-slide-v1', 'paper-and-card/card-slide-v2', 'paper-and-card/card-slide-v3'],
  crumple: ['paper-and-card/crumple-v1', 'paper-and-card/crumple-v2', 'paper-and-card/crumple-v3'],
  turn: ['paper-and-card/page-turn-v1', 'paper-and-card/page-turn-v2', 'paper-and-card/page-turn-v3'], flip: ['paper-and-card/card-flip-v1'],
  light: ['whooshes/light-v1', 'whooshes/light-v2'], swish: ['whooshes/swish-v1', 'whooshes/swish-v2'], heavy: ['whooshes/heavy-v1'],
  pop: ['celebration/confetti-pop-v1'], sparkle: ['celebration/sparkle-v1', 'celebration/sparkle-v2'],
  wheek: ['pets/guinea-pig-wheek-v1', 'pets/guinea-pig-wheek-v2', 'pets/guinea-pig-wheek-v3'], rumble: ['pets/guinea-pig-rumble-v1'],
  soft: ['impacts/soft-v1', 'impacts/soft-v2'], wood: ['impacts/wood-v1', 'impacts/wood-v2'], metal: ['impacts/metal-v1'],
};
const cues = []; const turn = {};
const TRIM = (cosy || launch) ? { tap: -5, confirm: -4, page: -3, pop: -3, metal: -3, wood: -2, swish: -2, light: -2, wheek: 1 } : {};
const cue = (t, name, db = 0) => { const list = FX[name]; db += TRIM[name] || 0; turn[name] = (turn[name] || 0) + 1; cues.push({ t, file: `${LIB}/sfx/${list[turn[name] % list.length]}.wav`, db, name }); };
const each = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };

// ---- the cue sheet: [shot].a + seconds into the shot, the same numbers the picture uses ----
// The owner's day (2 Dec 2026): the three old card swishes moved to the scenes that replaced the cards (arrive, yes,
// everyday); the new shots take effects from the families above, no new files. Nobody has heard this mix yet.
const D = (n) => S[n];
if (!STORY) {
// before: typing that does not stop; the drawing held up; the phone at 9:47
cue(D('before-morning').a + 0.45, 'page', -9); each(8, (i) => cue(D('before-morning').a + 0.3 + i * 0.36, 'tap', -18)); cue(D('before-morning').a + 2.35, 'turn', -13);
each(7, (i) => cue(D('before-lunch').a + 0.2 + i * 0.36, 'tap', -18)); cue(D('before-lunch').a + 1.3, 'page', -11);
each(4, (i) => cue(D('before-night').a + 0.2 + i * 0.22, 'tap', -18)); cue(D('before-night').a + 1.0, 'tap', -6); cue(D('before-night').a + 1.03, 'confirm', -6); cue(D('before-night').a + 1.15, 'light', -12);
cue(S.pile.a + 0.45, 'light', -8); cue(S.pile.a + 1.2, 'page', -6);
cue(S.press.a + 1.16, 'soft', -8); cue(S.press.a + 1.2, 'tap', -2); cue(S.press.a + 1.28, 'confirm', -5);            // the paw on the button
// arrive: out of the in-tray, a somersault each, a soft landing
cue(S.arrive.a, 'swish', -9); each(3, (i) => { const t0 = S.arrive.a + 0.2 + i * 0.24; cue(t0 + 0.05, 'pop', -9); cue(t0 + 0.94, 'soft', -7); }); cue(S.arrive.a + 0.4, 'wheek', -10); cue(S.arrive.a + 0.9, 'wheek', -12);
cue(S.munch.a + 0.35, 'wheek', -9); cue(S.munch.a + 0.75, 'wheek', -12);
each(10, (i) => cue(S.munch.a + 1.45 + i * 0.27, 'crumple', -11 - (i % 3)));            // the pile is eaten
// enquiry: one beat shorter in pass 2, every action 0.15 to 0.2 s sooner
cue(S.enquiry.a + 0.6, 'crumple', -8); cue(S.enquiry.a + 1.05, 'soft', -6); cue(S.enquiry.a + 1.37, 'tap', -8);
cue(S.enquiry.a + 1.75, 'slide', -9); cue(S.enquiry.a + 2.0, 'slide', -10); cue(S.enquiry.a + 1.15, 'wheek', -11);
cue(S.board.a + 0.6, 'tap', -4); cue(S.board.a + 0.66, 'confirm', -9);
cue(S.draft.a + 0.05, 'turn', -7); each(12, (i) => cue(S.draft.a + 0.45 + i * 0.2, 'tap', -17));    // the proposal writes
cue(S.draft.a + 2.95, 'confirm', -8);
cue(S.send.a + 0.05, 'page', -7); cue(S.send.a + 1.3, 'tap', -2); cue(S.send.a + 1.38, 'confirm', -5); cue(S.send.a + 1.5, 'light', -7);
// yes: out of the window as a paper plane, back with a big green tick
cue(S.yes.a, 'swish', -9); cue(S.yes.a + 0.15, 'light', -8); cue(S.yes.a + 1.1, 'light', -10); cue(S.yes.a + 1.75, 'pop', -4); cue(S.yes.a + 1.79, 'sparkle', -8); cue(S.yes.a + 1.9, 'wheek', -10);
cue(S.won.a + 0.2, 'light', -9); cue(S.won.a + 0.85, 'page', -8); cue(S.won.a + 1.05, 'page', -9);
// won: one beat shorter in pass 2, the press at 2.0 s (was 2.2)
cue(S.won.a + 2.0, 'tap', -2); cue(S.won.a + 2.06, 'pop', -3); cue(S.won.a + 2.2, 'sparkle', -8); cue(S.won.a + 2.3, 'wheek', -10); cue(S.won.a + 2.7, 'slide', -9);
cue(S.job.a + 0.05, 'soft', -6); each(5, (i) => cue(S.job.a + 0.5 + i * 0.24, 'slide', -9)); each(4, (i) => cue(S.job.a + 2.0 + i * 0.24, 'turn', -11));
cue(S.job.a + 3.2, 'metal', -9); each(4, (i) => cue(S.job.a + [0.5, 1.6, 2.9, 3.4][i], 'confirm', -12)); cue(S.job.a + 3.7, 'wheek', -11);
// everyday: sunrise, the calendar's pages, the post into the tray, a stretch
cue(S.everyday.a, 'swish', -9); each(3, (i) => cue(S.everyday.a + 0.42 + i * 0.28, 'turn', -9)); each(3, (i) => cue(S.everyday.a + 1.27 + i * 0.22, 'soft', -8)); cue(S.everyday.a + 1.45, 'wheek', -12);
each(2, (i) => { const a = S.inbox.a + 0.3 + i * 1.15; cue(a, 'light', -10); cue(a + 0.9, 'crumple', -9); cue(a + 1.12, 'confirm', -7); cue(a + 1.5, 'slide', -11); });
cue(S.inbox.a + 3.0, 'page', -7);
cue(S.report.a + 0.1, 'slide', -9); each(3, (i) => cue(S.report.a + 0.87 + i * 0.68, 'crumple', -10)); each(4, (i) => cue(S.report.a + 1.1 + i * 0.45, 'confirm', -13));
cue(S.report.a + 2.65, 'page', -7); cue(S.report.a + 3.55, 'tap', -2); cue(S.report.a + 3.65, 'sparkle', -9); cue(S.report.a + 3.8, 'wheek', -11);
each(12, (i) => cue(S.sheet.a + 0.45 + i * 0.2, 'tap', -17)); each(6, (i) => cue(S.sheet.a + 0.85 + i * 0.38, 'confirm', -14)); cue(S.sheet.a + 2.9, 'confirm', -6);
each(7, (i) => cue(S.money.a + 0.35 + i * 0.18, 'tap', -17)); each(3, (i) => cue(S.money.a + 0.7 + i * 0.55, 'crumple', -10));
cue(S.money.a + 1.65, 'slide', -8); cue(S.money.a + 2.25, 'soft', -8); cue(S.money.a + 2.9, 'confirm', -6);
cue(S.wide.a, 'heavy', -12); cue(S.wide.a + 0.95, 'wheek', -12);
// after (pass 2): the empty chair, then the ball (slower: thrown at 0.8 s, lands at 1.95 s);
// the laptop shut (0.8 s), the lamp off (1.12 s), the cavies wave back, the owner gets up; dinner (its own shot); breakfast
{ const a = D('after-lunch').a, m = a + D('after-lunch').mid; cue(a + 0.5, 'crumple', -10); cue(a + 0.6, 'wheek', -12); cue(m + 0.72, 'swish', -7); cue(m + 1.95, 'soft', -8); cue(m + 2.2, 'soft', -12); cue(m + 2.45, 'soft', -15); }
{ const a = D('after-evening').a; cue(a + 0.78, 'wood', -9); cue(a + 1.12, 'tap', -6); cue(a + 1.65, 'wheek', -10); cue(a + 1.8, 'wheek', -12); cue(a + 2.1, 'soft', -11); }
{ const a = D('after-dinner').a; cue(a + 0.25, 'sparkle', -12); cue(a + 0.9, 'tap', -15); cue(a + 1.7, 'tap', -16); }
cue(S.night.a + 0.3, 'rumble', -12); each(3, (i) => { cue(S.night.a + 0.9 + i * 0.85, 'turn', -10); cue(S.night.a + 1.6 + i * 0.85, 'wood', -9); });
cue(D('after-morning').a + 0.4, 'page', -9); cue(D('after-morning').a + 0.95, 'sparkle', -11);
// the end (pass 2): close on the frame, the new photo slides in (0.25 s) and settles (1.3 s); then the card and the cavies
cue(S.end.a + 0.25, 'slide', -8); cue(S.end.a + 1.3, 'sparkle', -9); cue(S.end.a + S.end.mid, 'light', -12);
each(3, (i) => cue(S.end.a + S.end.mid + 0.3 + i * 0.15, 'wheek', -12 - i));
} else {
// ---- the story cut, pass 4 of the animatic (TREATMENT-3.md, 5 Dec 2026): the same families, no new files, cues on
// the shots' actions (src/story.js has the picture's times). The library has no phone ring and no door: the phone is
// the ping and tones of ui/confirm, the door a soft wood knock. Nobody has heard this mix.
const A = (n, s) => S[n].a + s;
// 1: typing, the phone lights up at 1.55 s (a tap and a ping)
each(11, (i) => cue(A('night-desk', 0.3 + i * 0.3), 'tap', -18)); cue(A('night-desk', 1.55), 'tap', -6); cue(A('night-desk', 1.58), 'confirm', -6); cue(A('night-desk', 1.65), 'light', -13);
// 2: the split: the photo's half slides in (0.29 s, story.js SPLIT); at home the partner's phone is put down (2.2 s)
cue(A('split', 0.3), 'slide', -13); cue(A('split', 2.2), 'soft', -15);
// 3: the ping of the enquiry (0.2 s), it lands on the pile (0.7 s); the head sinks (1.4 s); typing through the night
// (2.7 to 3.9 s and 5.3 s on); "Life on hold?" joins (4.47 s, overlay.js ALL_NIGHT_TURN); 9:00 AM (6.12 s)
// r4 (10 beats, was 12): the night after 1.8 s runs faster (story.js AN), so each cue there is set at its r3 time put
// through AN_INV (the same moment of the picture); the typing taps keep their 0.3 s spacing; the turn is ALL_NIGHT_TURN
const AN1 = (s) => A('all-night', AN_INV(s));
cue(A('all-night', 0.2), 'confirm', -5); cue(A('all-night', 0.25), 'light', -11); cue(A('all-night', 0.7), 'page', -7); cue(A('all-night', 0.72), 'soft', -10);
cue(A('all-night', 1.4), 'heavy', -18);
each(4, (i) => cue(AN1(2.75) + i * 0.3, 'tap', -19)); each(4, (i) => cue(AN1(5.4) + i * 0.3, 'tap', -19));
cue(A('all-night', ALL_NIGHT_TURN), 'light', -15); cue(AN1(6.12), 'sparkle', -14);
// 4: the call: two ringing tones
cue(A('call', 0.35), 'confirm', -15); cue(A('call', 1.5), 'confirm', -16);   // r3: 3 dB lower (were -12, -13)
// 5: the handshake: three soft shakes and a wheek
each(3, (i) => cue(A('handshake', 0.75 + i * 0.5), 'soft', -11 - i)); cue(A('handshake', 1.05), 'wheek', -13);
// 6: the case set down (0.55 s), the lid opens (0.8 s), the button out and over (1.3 s), it lands (2.35 s); three
// helpers pop out of the case (1.55, 1.8, 2.05 s), land 0.7 s later, and hop
// (fur r8, the seat's note on r7: the case is already down when the shot opens, so its landing, the wood knock at 0.55 s,
// is gone. Its turn is still counted, so every later wood cue keeps the take it had in r7)
turn.wood = (turn.wood || 0) + 1; cue(A('handover', 0.8), 'flip', -8); cue(A('handover', 1.3), 'swish', -10); cue(A('handover', 2.35), 'soft', -7);
each(3, (i) => { const t0 = A('handover', 1.55 + i * 0.25); cue(t0 + 0.05, 'pop', -9); cue(t0 + 0.7, 'soft', -10); }); cue(A('handover', 2.8), 'wheek', -11); cue(A('handover', 3.05), 'wheek', -13);
// 7: the press at 1.75 s
cue(A('press-one', 1.71), 'soft', -8); cue(A('press-one', 1.75), 'tap', -2); cue(A('press-one', 1.83), 'confirm', -5);
// 8: off they go (ginger first, then lavender, then teal)
cue(A('go', 0.05), 'swish', -12); cue(A('go', 0.3), 'wheek', -11); each(6, (i) => cue(A('go', 0.2 + i * 0.22), 'tap', -21));
// 9 to 13: a light tick on each list cut, the munches (the first eats the enquiry), the thing being made, a hop
for (const n of ['list-draft', 'list-file', 'list-report', 'list-sheet', 'list-invoice']) {
  cue(A(n, 0.0), 'tap', -9); each(3, (i) => cue(A(n, (n === 'list-draft' ? [0.68, 0.85, 1.01] : [0.53, 0.69, 0.85])[i]), 'crumple', -10 - i)); cue(A(n, 1.42), 'wheek', -14);
}
each(5, (i) => cue(A('list-draft', 0.6 + i * 0.15), 'tap', -18)); cue(A('list-draft', 1.35), 'confirm', -12);
cue(A('list-file', 0.55), 'soft', -10); cue(A('list-file', 1.35), 'slide', -10); cue(A('list-file', 1.6), 'slide', -11);
each(3, (i) => cue(A('list-report', 0.6 + i * 0.25), 'confirm', -14)); cue(A('list-report', 1.3), 'page', -11);
each(5, (i) => cue(A('list-sheet', 0.55 + i * 0.18), 'tap', -18)); cue(A('list-sheet', 1.45), 'confirm', -10);
each(4, (i) => cue(A('list-invoice', 0.55 + i * 0.15), 'tap', -18)); cue(A('list-invoice', 1.3), 'slide', -9); cue(A('list-invoice', 1.8), 'soft', -10);
// 14: the card, the paw presses Send at 2.1 s
cue(A('send-one', 0.05), 'page', -7); cue(A('send-one', 2.1), 'tap', -2); cue(A('send-one', 2.18), 'confirm', -5); cue(A('send-one', 2.3), 'sparkle', -11);
// (15, 'overnight', was cut in fur r3 with its cues: the card, the paw on Run overnight, a hop each, the first job)
// 15: the old exit, 0.3 s later: the laptop shut, the cavies answer the wave, the door; results out and stamped
{ const a = S.done.a + S.done.lead; cue(a + 0.78, 'wood', -9); cue(a + 1.65, 'wheek', -10); cue(a + 1.8, 'wheek', -12); cue(a + 2.1, 'soft', -11); cue(a + 3.4, 'wood', -14); }
each(3, (i) => { cue(A('done', 0.5 + i * 1.1), 'turn', -12); cue(A('done', 1.15 + i * 1.1), 'wood', -11); });
// 16: dinner
cue(A('dinner', 0.25), 'sparkle', -12); cue(A('dinner', 0.9), 'tap', -15); cue(A('dinner', 1.7), 'tap', -16);
// 17: the new photo slides in (0.25 s) and settles (1.3 s); the end card (10 beats) and the cavies; on the card each
// element lands on a beat (overlay.js): the two lines (beats 1 and 3), the call to action (beat 5, the strongest
// cue on the card). The music fades over the last four beats. (The address's tap at beat 6 is gone: since ?url=4, the
// default, nothing stands under the call to action; the lockup at the top reads cavies.studio.)
cue(A('photo-end', 0.25), 'slide', -8); cue(A('photo-end', 1.3), 'sparkle', -9);
const CARD = S['photo-end'].mid, BT = 0.57147;
cue(A('photo-end', CARD), 'light', -12);
each(3, (i) => cue(A('photo-end', CARD + 0.3 + i * 0.15), 'wheek', -12 - i));
cue(A('photo-end', CARD + BT), 'light', -14); cue(A('photo-end', CARD + 3 * BT), 'light', -15);
cue(A('photo-end', CARD + 5 * BT), 'pop', -5); cue(A('photo-end', CARD + 5 * BT + 0.04), 'sparkle', -8); cue(A('photo-end', CARD + 5 * BT + 0.25), 'wheek', -12);
// r9 (TREATMENT-4.md, the animatic; rough, as the brief allows): set after every r8 cue, so each r8 cue keeps its take
if (R9) {
  // yes: the reply slides up (0.45 s) and lands (0.85 s); the pair's two hops each (1.05 and 1.62 s)
  cue(A('yes', 0.45), 'slide', -10); cue(A('yes', 0.85), 'confirm', -8); cue(A('yes', 0.9), 'sparkle', -13);
  cue(A('yes', 1.1), 'wheek', -11); cue(A('yes', 1.7), 'wheek', -13);
  // next: typing; the ping (0.2 s) and the envelope lands (0.7 s), as all-night; the press at 1.45 s, as press-one; a hop
  // each, the run (taps, as go) and the cheer
  each(2, (i) => cue(A('next', 0.1 + i * 0.3), 'tap', -19));
  cue(A('next', 0.2), 'confirm', -6); cue(A('next', 0.25), 'light', -11); cue(A('next', 0.7), 'soft', -12);
  cue(A('next', 1.41), 'soft', -8); cue(A('next', 1.45), 'tap', -3); cue(A('next', 1.53), 'confirm', -6);
  cue(A('next', 1.6), 'wheek', -11); cue(A('next', 1.62), 'swish', -12); each(6, (i) => cue(A('next', 1.7 + i * 0.22), 'tap', -21));
  cue(A('next', 3.15), 'wheek', -12); cue(A('next', 3.25), 'sparkle', -12);
  // r9 fur: the envelope lands on its edge (0.7 s, above) and tips back onto the laptop's lid (0.9 s): a light tap. Last in
  // the list, so every cue above keeps its take
  cue(A('next', 0.9), 'tap', -17);
}
}

const missing = [...new Set(cues.map((c) => c.file))].filter((f) => !existsSync(f));
if (missing.length) { console.error('missing effect files:\n' + missing.join('\n')); process.exit(2); }

// ---- the mix: the bed under everything, quieter at night; effects on top; the loudness pass at the end ----
// --bedfile takes a bed made for this film (sound/moods.json), outside the house library
const bedFile = arg('bedfile', `${LIB}/music/${bed}/preview.wav`);
if (!existsSync(bedFile)) { console.error('no such bed: ' + bedFile); process.exit(2); }
const inputs = ['-stream_loop', '-1', '-i', bedFile]; cues.forEach((c) => inputs.push('-i', c.file));
const DUCK = STORY ? S['all-night'] : S.night;   // the bed is quieter under the long runs at night (the story cut: the night at the desk)
// The story cut (fur r3, 6 Dec 2026; Meow: "why does the sound volume suddenly increase at around 15-16 seconds in?"):
// until r2 the bed sat at 0.6 through all-night and came back to 1 in one frame at the call, just as the track itself
// gets louder, and the single-pass loudnorm had raised its own gain through the quiet night. Now the bed rides slowly:
// RIDE is [film seconds, dB], with straight lines (in dB) between the points, so it never steps. The night eases down
// to -1.9 dB (0.8) over 1.5 s, holds through the call while the track builds, and eases back over 3 s. The old cut
// keeps its duck.
const RIDE_DB = -1.9;
// The track's loudest bars start at beat 96 (55.0 s), as the end card comes in: the bed eases 1.5 dB down into them over
// 2 s and stays there to the fade (it jumped 4.6 LU from 55 s to 56 s in r2).
// r9: the music is cut 12 beats longer at beat 77 (R9_IN, below), so the track's own times after it come 12 beats later
const R9_IN = 12 * BEAT, R9_AT = BEAT0 + 77 * BEAT, late = (x) => (R9 && x > R9_AT ? x + R9_IN : x);
const END_RIDE = [[DUCK.a + 1.5 > 53.5 ? 0 : late(53.5), 0], [late(55.5), -1.5]];
// From 20.5 s to 28.5 s (the handover and the press) the track is at its loudest of the first half: the bed comes back
// only to -0.8 dB there and eases to 0 by 31 s (r3's first mix read -13.0 LUFS momentary at 26 s, at the limit).
// Fur r4 (104 beats): the night's points follow the cut (DUCK.a, all-night now starts at 8.13 s, was 8.73 s). The other
// points are the track's own loud stretches, and the music is not re-timed (film second s is the track's 9 + s), so they
// stay where the track has them: 16 to 17 s, 20.5 to 28.5 s and the loud bars from 55.0 s. The call now ends at 16.7 s
// (was 18.4 s), so the hold to 17.5 s covers the track's two loud seconds, as before.
const RIDE = STORY ? [[0, 0], [DUCK.a, 0], [DUCK.a + 1.5, RIDE_DB], [17.5, RIDE_DB], [20.5, -0.8], [28.5, -0.8], [31, 0], ...END_RIDE] : null;
const rideExpr = (pts) => { let e = `${pts[pts.length - 1][1]}`;
  for (let i = pts.length - 2; i >= 0; i--) { const [t0, v0] = pts[i], [t1, v1] = pts[i + 1]; e = `if(lt(t,${t1}),${v0}+(${v1 - v0})*(t-${t0})/${(t1 - t0).toFixed(4)},${e})`; }
  return `pow(10,(${e})/20)`; };
const nightDuck = STORY ? `volume='${rideExpr(RIDE)}':eval=frame` : `volume='if(between(t,${DUCK.a},${DUCK.b}),0.5,1)':eval=frame`;
// the end: the old cut fades the last 1.6 s; the story cut fades over the end card's last 4 beats (2.29 s) to silence on
// the last frame, not a dead stop. Fur r3: with 'overnight' cut the film ends at beat 108, on a bar line one bar before
// the track's loud four-bar stretch (beats 96 to 111) drops back at beat 112, so the fade runs through its third bar
// (r2 ended at beat 115, three beats after that drop)
const FADE = STORY ? 4 * 0.57147 : 1.6;
// r9 (TREATMENT-4.md: "the music is cut longer by whole beats so that the end card lands on it as now"): the 12 beats
// before beat 77 (65 to 77) play again from beat 77, where yes starts, then the track runs on from its beat 77. The bars
// are four beats from beat 0 and 65 is a bar's first beat like 77, so the bars run on unbroken; the one jump (77 back to
// 65) is a 10 ms crossfade that keeps every later sample where it falls; the second join is the track's own next sample.
const T = (k) => (BEAT0 + k * BEAT).toFixed(4), XF = 0.005;
const bedIn = R9 ? `[0:a]asplit=3[m0][m1][m2];[m0]atrim=0:${(+T(77) + XF).toFixed(4)},asetpts=PTS-STARTPTS[p0];[m1]atrim=${(+T(65) - XF).toFixed(4)}:${T(77)},asetpts=PTS-STARTPTS[p1];`
  + `[m2]atrim=start=${T(77)},asetpts=PTS-STARTPTS[p2];[p0][p1]acrossfade=d=${2 * XF}:c1=qsin:c2=qsin[p01];[p01][p2]concat=n=2:v=0:a=1[bedr];[bedr]` : '[0:a]';
const lines = [`${bedIn}atrim=0:${DURATION},aformat=sample_rates=48000:channel_layouts=stereo,${cosy ? `highpass=f=70,${notch.map((f) => `equalizer=f=${f}:t=q:w=5:g=-9`).join(',')}${notch.length ? ',' : ''}equalizer=f=220:t=q:w=0.9:g=-4,highshelf=f=6000:g=-2,volume=-10dB` : launch ? 'highpass=f=35,volume=-6dB' : 'volume=-9dB'},${nightDuck},afade=t=in:st=0:d=0.6,afade=t=out:st=${(DURATION - FADE).toFixed(2)}:d=${FADE}[bed]`];
if (stem !== 'bed') cues.forEach((c, i) => lines.push(`[${i + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${c.db}dB,adelay=${Math.round(c.t * 1000)}:all=1[c${i}]`));
if (stem === 'bed') lines.push('[bed]aresample=48000,apad[mix]');
else if (stem === 'cues') { lines[0] = lines[0].replace(/\[bed\]$/, '[bedx]') + ';[bedx]anullsink'; lines.push(`${cues.map((_, i) => `[c${i}]`).join('')}amix=inputs=${cues.length}:normalize=0:duration=longest,apad[mix]`); }
else if (stem === 'pre') lines.push(`[bed]${cues.map((_, i) => `[c${i}]`).join('')}amix=inputs=${cues.length + 1}:normalize=0:duration=first,apad[mix]`);
// the story cut (fur r3): the mix is written as it is, then measured, then given one fixed gain (loudnorm in two passes,
// linear), so nothing moves its level over time; the old cut keeps its single dynamic pass
else if (STORY) lines.push(`[bed]${cues.map((_, i) => `[c${i}]`).join('')}amix=inputs=${cues.length + 1}:normalize=0:duration=first,apad[mix]`);
else lines.push(`[bed]${cues.map((_, i) => `[c${i}]`).join('')}amix=inputs=${cues.length + 1}:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,apad[mix]`);   // apad: never shorter than the picture
const GRAPH = STORY ? 'out/story/sound-graph.txt' : 'out/sound-graph.txt';
if (STORY) mkdirSync('out/story', { recursive: true });
writeFileSync(GRAPH, lines.join(';\n'));
const wav = out.replace(/\.mp4$/, '.wav');
const raw = STORY && !stem ? wav.replace(/\.wav$/, '-raw.wav') : wav;
let r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-/filter_complex', GRAPH, '-map', '[mix]', '-t', String(DURATION), raw], { stdio: 'inherit' });
if (r.status) process.exit(r.status);
if (stem) { console.log(`wrote the ${stem} stem to ${wav}`); process.exit(0); }
if (STORY) {
  // pass 1 measures the whole mix; pass 2 applies the one gain that brings it to -16 LUFS (linear=true). loudnorm falls
  // back to its dynamic mode when that gain would push the true peak past -1.5 dBTP or the range is past 11 LU; that
  // is refused here, so the level never rides
  const LN = 'loudnorm=I=-16:TP=-1.5:LRA=11';
  const json = (txt) => JSON.parse(txt.slice(txt.lastIndexOf('{'), txt.lastIndexOf('}') + 1));
  const p1 = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', raw, '-af', `${LN}:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8' });
  const m = json(p1.stderr);
  const p2 = spawnSync('ffmpeg', ['-y', '-hide_banner', '-nostats', '-i', raw, '-af', `${LN}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=json,aresample=48000`, '-t', String(DURATION), wav], { encoding: 'utf8' });
  if (p2.status) { console.error(p2.stderr); process.exit(p2.status); }
  const n = json(p2.stderr);
  console.log(`loudness: the mix ${m.input_i} LUFS, ${m.input_tp} dBTP, range ${m.input_lra} LU; ${n.normalization_type}, gain ${(-16 - Number(m.input_i)).toFixed(2)} dB`);
  if (n.normalization_type !== 'linear') { console.error('loudnorm did not stay linear: lower the loud cues or the bed'); process.exit(3); }
  rmSync(raw, { force: true });
}
// the sound is cut to the picture's own length (pass 1 used -shortest, and the mix, 0.03 s short, cut the last frames)
const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], { encoding: 'utf8' });
const vdur = Number((probe.stdout || '').trim()) || DURATION;
r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', video, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'apad', '-c:a', 'aac', '-b:a', '192k', '-t', vdur.toFixed(3), '-movflags', '+faststart', out], { stdio: 'inherit' });
if (r.status) process.exit(r.status);
writeFileSync(out.replace(/\.mp4$/, '.cues.json'), JSON.stringify({ bed: arg('bedfile', bed), duration: DURATION, cues: cues.map((c) => ({ t: +c.t.toFixed(2), ...(STORY ? { frame: +(c.t * 30).toFixed(1) } : {}), effect: c.name, file: c.file.replace(LIB + '/', ''), db: c.db })) }, null, 1));
console.log(`wrote ${out} (${cues.length} cues, bed ${arg('bedfile', bed)})`);
