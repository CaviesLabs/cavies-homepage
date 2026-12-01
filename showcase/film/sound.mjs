// Builds the film's sound from the studio's house library and lays it under a rendered picture.
//   node sound.mjs --video out/one-press.mp4 --bed playful-104/take0 --out out/one-press-sound.mp4
// The cue times come from the same shot list the picture uses (src/shots.js), so a recut moves the sound too.
// Sources: studio-os/design/library (music beds by ACE-Step 1.5, effects by Stable Audio 3, all picked or kept
// by Meow in November 2026). Nothing here is recorded from, or belongs to, a client.
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { SHOTS as S, DURATION } from './src/shots.js';

const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const LIB = arg('lib', 'C:/Users/Meow/Documents/ChatGPT/Cavies Studio/studio-os/design/library');
const bed = arg('bed', 'playful-104/take0');
const video = arg('video', 'out/one-press.mp4');
const out = arg('out', 'out/one-press-sound.mp4');
const cosy = process.argv.includes('--cosy');   // warmer bed, softer clicks
const launch = process.argv.includes('--launch');   // a beat-led bed that leads the mix: the soft clicks of --cosy, the bed left bright and louder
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
cue(S.pile.a + 0.45, 'light', -8); cue(S.pile.a + 1.2, 'page', -6);
cue(S.press.a + 1.2, 'tap', -2); cue(S.press.a + 1.28, 'confirm', -5);
cue(S.cardB.a, 'swish', -9);
cue(S.munch.a + 0.35, 'wheek', -9); cue(S.munch.a + 0.75, 'wheek', -12);
each(10, (i) => cue(S.munch.a + 1.45 + i * 0.27, 'crumple', -11 - (i % 3)));            // the pile is eaten
cue(S.enquiry.a + 0.75, 'crumple', -8); cue(S.enquiry.a + 1.25, 'soft', -6); cue(S.enquiry.a + 1.57, 'tap', -8);
cue(S.enquiry.a + 1.95, 'slide', -9); cue(S.enquiry.a + 2.2, 'slide', -10); cue(S.enquiry.a + 1.35, 'wheek', -11);
cue(S.board.a + 0.6, 'tap', -4); cue(S.board.a + 0.66, 'confirm', -9);
cue(S.draft.a + 0.05, 'turn', -7); each(12, (i) => cue(S.draft.a + 0.45 + i * 0.2, 'tap', -17));    // the proposal writes
cue(S.draft.a + 2.95, 'confirm', -8);
cue(S.send.a + 0.05, 'page', -7); cue(S.send.a + 1.3, 'tap', -2); cue(S.send.a + 1.38, 'confirm', -5); cue(S.send.a + 1.5, 'light', -7);
cue(S.cardC.a, 'swish', -9);
cue(S.won.a + 0.2, 'light', -9); cue(S.won.a + 0.85, 'page', -8); cue(S.won.a + 1.05, 'page', -9);
cue(S.won.a + 2.2, 'tap', -2); cue(S.won.a + 2.26, 'pop', -3); cue(S.won.a + 2.4, 'sparkle', -8); cue(S.won.a + 2.5, 'wheek', -10); cue(S.won.a + 2.9, 'slide', -9);
cue(S.job.a + 0.05, 'soft', -6); each(5, (i) => cue(S.job.a + 0.5 + i * 0.24, 'slide', -9)); each(4, (i) => cue(S.job.a + 2.0 + i * 0.24, 'turn', -11));
cue(S.job.a + 3.2, 'metal', -9); each(4, (i) => cue(S.job.a + [0.5, 1.6, 2.9, 3.4][i], 'confirm', -12)); cue(S.job.a + 3.7, 'wheek', -11);
cue(S.cardD.a, 'swish', -9);
each(2, (i) => { const a = S.inbox.a + 0.3 + i * 1.25; cue(a, 'light', -10); cue(a + 0.9, 'crumple', -9); cue(a + 1.22, 'confirm', -7); cue(a + 1.6, 'slide', -11); });
cue(S.inbox.a + 3.3, 'page', -7);
cue(S.report.a + 0.1, 'slide', -9); each(3, (i) => cue(S.report.a + 0.87 + i * 0.72, 'crumple', -10)); each(4, (i) => cue(S.report.a + 1.1 + i * 0.5, 'confirm', -13));
cue(S.report.a + 2.9, 'page', -7); cue(S.report.a + 3.8, 'tap', -2); cue(S.report.a + 3.9, 'sparkle', -9); cue(S.report.a + 4.05, 'wheek', -11);
each(14, (i) => cue(S.sheet.a + 0.45 + i * 0.2, 'tap', -17)); each(6, (i) => cue(S.sheet.a + 0.85 + i * 0.47, 'confirm', -14)); cue(S.sheet.a + 3.2, 'confirm', -6);
each(8, (i) => cue(S.money.a + 0.35 + i * 0.2, 'tap', -17)); each(3, (i) => cue(S.money.a + 0.76 + i * 0.62, 'crumple', -10));
cue(S.money.a + 2.0, 'slide', -8); cue(S.money.a + 2.6, 'soft', -8); cue(S.money.a + 3.3, 'confirm', -6);
cue(S.night.a + 0.3, 'rumble', -12); each(3, (i) => { cue(S.night.a + 0.9 + i * 0.85, 'turn', -10); cue(S.night.a + 1.6 + i * 0.85, 'wood', -9); });
cue(S.wide.a, 'heavy', -12); cue(S.wide.a + 0.95, 'wheek', -12);
cue(S.end.a + 0.5, 'sparkle', -9); each(3, (i) => cue(S.end.a + 0.72 + i * 0.15, 'wheek', -12 - i));

const missing = [...new Set(cues.map((c) => c.file))].filter((f) => !existsSync(f));
if (missing.length) { console.error('missing effect files:\n' + missing.join('\n')); process.exit(2); }

// ---- the mix: the bed under everything, quieter at night; effects on top; one loudness pass at the end ----
// --bedfile takes a bed made for this film (sound/moods.json), outside the house library
const bedFile = arg('bedfile', `${LIB}/music/${bed}/preview.wav`);
if (!existsSync(bedFile)) { console.error('no such bed: ' + bedFile); process.exit(2); }
const inputs = ['-stream_loop', '-1', '-i', bedFile]; cues.forEach((c) => inputs.push('-i', c.file));
const nightDuck = `volume='if(between(t,${S.night.a},${S.night.b}),0.5,1)':eval=frame`;
const lines = [`[0:a]atrim=0:${DURATION},aformat=sample_rates=48000:channel_layouts=stereo,${cosy ? `highpass=f=70,${notch.map((f) => `equalizer=f=${f}:t=q:w=5:g=-9`).join(',')}${notch.length ? ',' : ''}equalizer=f=220:t=q:w=0.9:g=-4,highshelf=f=6000:g=-2,volume=-10dB` : launch ? 'highpass=f=35,volume=-6dB' : 'volume=-9dB'},${nightDuck},afade=t=in:st=0:d=0.6,afade=t=out:st=${(DURATION - 1.6).toFixed(2)}:d=1.6[bed]`];
cues.forEach((c, i) => lines.push(`[${i + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${c.db}dB,adelay=${Math.round(c.t * 1000)}:all=1[c${i}]`));
lines.push(`[bed]${cues.map((_, i) => `[c${i}]`).join('')}amix=inputs=${cues.length + 1}:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[mix]`);
writeFileSync('out/sound-graph.txt', lines.join(';\n'));
const wav = out.replace(/\.mp4$/, '.wav');
let r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-/filter_complex', 'out/sound-graph.txt', '-map', '[mix]', '-t', String(DURATION), wav], { stdio: 'inherit' });
if (r.status) process.exit(r.status);
r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', video, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
if (r.status) process.exit(r.status);
writeFileSync(out.replace(/\.mp4$/, '.cues.json'), JSON.stringify({ bed: arg('bedfile', bed), duration: DURATION, cues: cues.map((c) => ({ t: +c.t.toFixed(2), effect: c.name, file: c.file.replace(LIB + '/', ''), db: c.db })) }, null, 1));
console.log(`wrote ${out} (${cues.length} cues, bed ${arg('bedfile', bed)})`);
