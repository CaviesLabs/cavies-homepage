// The browser half of the Blender cavies: for every frame of one shot, write the passes the join needs.
//   node passes.mjs --shot munch [--dir out/munch] [--ss 2] [--only plate,overlay,depth,mask,held,state,film] [--frames 333,360]
//   --cut story: a shot of the story cut (src/shots.js); the default dir is out/story/<shot>
//   --half left|right: one half of the split, full frame (out/story/split-<half>)
// Writes into <dir>:
//   plate/NNNN.png    the set without the cavies' colour, with their shadows, no captions (1920x1080)
//   overlay/NNNN.png  the captions alone, clear background
//   depth/NNNN.f32    float32 camera-space depth of the set without cavies, (1080*ss) rows of (1920*ss), bottom row first
//   mask/NNNN.rgba    the browser cavies as flat red, green, blue (1920x1080, 4 bytes a pixel, bottom row first)
//   film/NNNN.png     the frame as the current film draws it (only with --only ...film)
//   state.json        the camera, the sun and the cavies for every frame
// NNNN is the frame number in the whole film (t = NNNN / 30), so the frames line up with render.mjs.
import { createServer } from 'vite';
import net from 'node:net';
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { SHOTS } from './src/shots.js';

const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const shot = SHOTS[arg('shot', 'munch')];
if (!shot) throw new Error('no such shot');
const cut = arg('cut', null);
// --half left|right: the split's one half (story cut, pass 4), drawn full frame as a plain view; dir out/story/split-<half>
const half = arg('half', null);
const dir = arg('dir', cut ? `out/${cut}/${shot.name}${half ? `-${half}` : ''}` : `out/${shot.name}`);
const ss = arg('ss', '2');
const only = new Set(arg('only', 'plate,overlay,depth,mask,state').split(','));
mkdirSync(dir, { recursive: true });
for (const k of ['plate', 'overlay', 'depth', 'mask', 'held', 'film', 'clean']) if (only.has(k)) mkdirSync(`${dir}/${k}`, { recursive: true });

// a free port of our own (6 Dec 2026): `port: 0` is Vite's default 5173, and another thread's server there made the
// page load time out; strictPort so Vite never moves to a port someone else holds, and no HMR socket
const freePort = () => new Promise((res) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const server = await createServer({ server: { port: await freePort(), strictPort: true, host: '127.0.0.1', hmr: false }, logLevel: 'error' });
await server.listen();
const port = server.httpServer.address().port;
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
await page.goto(`http://127.0.0.1:${port}/?capture=1&ss=${ss}${cut ? `&cut=${cut}` : ''}${half ? `&half=${half}` : ''}${process.argv.includes('--r9') ? '&r9=1' : ''}${arg('q', null) ? `&${arg('q')}` : ''}`);
await page.waitForFunction(() => window.film && window.film.ready, null, { timeout: 60000 });
const fps = await page.evaluate(() => window.film.fps);
const clip = { x: 0, y: 0, width: 1920, height: 1080 };
const pass = (t, mode) => page.evaluate(([tt, m]) => new Promise((res) => { window.film.pass(tt, m); requestAnimationFrame(() => requestAnimationFrame(res)); }), [t, mode]);
const read = async () => { const r = await page.evaluate(() => window.film.read()); return Buffer.from(r.data, 'base64'); };

const n0 = Math.round(shot.a * fps), n1 = Math.round(shot.b * fps);
const frames = arg('frames', null) ? arg('frames').split(',').map(Number) : Array.from({ length: n1 - n0 }, (_, i) => n0 + i);
const states = [], clears = {}; const started = Date.now();
for (const [k, n] of frames.entries()) {
  const t = n / fps, id = String(n).padStart(4, '0');
  if (only.has('film')) { await pass(t, 'film'); await page.screenshot({ path: `${dir}/film/${id}.png`, clip }); }
  if (only.has('clean')) { await pass(t, 'clean'); await page.screenshot({ path: `${dir}/clean/${id}.png`, clip }); }   // r9: the film's frame, no captions (the animatic's new shots)
  if (only.has('plate')) { await pass(t, 'plate'); await page.screenshot({ path: `${dir}/plate/${id}.png`, clip }); }
  if (only.has('overlay')) { await pass(t, 'overlay'); await page.screenshot({ path: `${dir}/overlay/${id}.png`, clip, omitBackground: true }); }
  if (only.has('depth')) { await pass(t, 'depth'); writeFileSync(`${dir}/depth/${id}.f32`, await read()); }
  if (only.has('mask')) { await pass(t, 'mask'); writeFileSync(`${dir}/mask/${id}.rgba`, await read()); }
  if (only.has('held')) { await pass(t, 'held'); writeFileSync(`${dir}/held/${id}.rgba`, await read()); }
  if (only.has('state')) { await pass(t, 'plate'); states.push(await page.evaluate(() => window.film.state())); }
  if (only.has('clear')) { await pass(t, 'plate'); clears[n] = await page.evaluate(() => window.film.clear()); }   // fur r4: the set's surfaces for the 3D check
  if (k % 20 === 0) console.log(`frame ${k + 1}/${frames.length}  ${((Date.now() - started) / 1000).toFixed(0)}s`);
}
if (only.has('clear')) writeFileSync(`${dir}/clear.json`, JSON.stringify(clears));
if (only.has('state')) writeFileSync(`${dir}/state.json`, JSON.stringify({ shot: shot.name, a: shot.a, b: shot.b, fps, ss: Number(ss), frames: states }));
console.log(`done: ${frames.length} frames in ${((Date.now() - started) / 1000).toFixed(1)}s`);
await browser.close(); await server.close();
