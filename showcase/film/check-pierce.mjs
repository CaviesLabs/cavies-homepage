// Things through things (fur r6, Meow's note on r5): every shot of the story cut, at its first, middle and last frame
// and every --step frames between (default 2: every pose change lasts longer than that), lists each pair of visible
// solid things that pass into each other by more than --tol (0.03), with the deepest frame, the depth and whether the
// camera sees it. The geometry, the method and what is left out as meant: src/pierce.js (its header).
//   node check-pierce.mjs --cut story [--shots handshake,go] [--step 2] [--tol 0.03] [--json out.json] [--frames 543,600]
//     [--show VISIBLE,reviewed] [--strict]   (fur r7: --strict is r6's test of in view, to compare; src/pierce.js's header)
// Bare browser bodies (the clay stand-ins the Blender bodies follow); the fur (about 0.15) and the felt (0.04) may
// brush. The last line: how many visible pairs are left.
import { createServer } from 'vite';
import net from 'node:net';
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { ORDER, SHOTS, STORY } from './src/shots.js';
import { MEANT_DEPTH, REVIEWED, GROWTH } from './src/pierce.js';
if (!STORY) throw new Error('run it with --cut story');

const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const STEP = Number(arg('step', '2')), TOL = Number(arg('tol', '0.03'));
const shots = arg('shots', null) ? arg('shots').split(',').map((n) => SHOTS[n]) : ORDER;
const only = arg('frames', null) ? new Set(arg('frames').split(',').map(Number)) : null;
const freePort = () => new Promise((res) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const server = await createServer({ server: { port: await freePort(), strictPort: true, host: '127.0.0.1', hmr: false }, logLevel: 'error' });
await server.listen();
const port = server.httpServer.address().port;
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
await page.goto(`http://127.0.0.1:${port}/?capture=1&ss=1&cut=story${process.argv.includes('--r9') ? '&r9=1' : ''}`);
await page.waitForFunction(() => window.film && window.film.ready, null, { timeout: 60000 });

const found = new Map(); let frames = 0; const t0 = Date.now(); const raw = [];
for (const s of shots) {
  const n0 = Math.round(s.a * 30), n1 = Math.round(s.b * 30) - 1, mid = Math.round((n0 + n1) / 2);
  const set = new Set([n0, mid, n1]); for (let n = n0; n <= n1; n += STEP) set.add(n);
  const list = (only ? [...only].filter((n) => n >= n0 && n <= n1) : [...set]).sort((a, b) => a - b);
  const halves = s.name === 'split' ? ['left', 'right'] : [null];
  for (const n of list) for (const half of halves) {
    const r = await page.evaluate(([t, h, a, tol, strict]) => window.film.pierce.measure(t, h, { shotA: a, tol, strict }), [n / 30, half, s.a, TOL, process.argv.includes('--strict')]);
    frames++; raw.push({ shot: s.name, frame: n, half, pairs: r.pairs });
    for (const p of r.pairs) {
      p.a = p.a.replace(/^pile-\d+$/, 'pile'); p.b = p.b.replace(/^pile-\d+$/, 'pile');   // the pile's 26 cards as one
      const key = `${s.name}${half ? `(${half})` : ''}|${p.a}|${p.b}`;
      const f = found.get(key) || { shot: s.name + (half ? `(${half})` : ''), a: p.a, b: p.b, depth: 0, frame: null, at: null, frames: [], vis: [], px: null, meant: p.meant, furry: p.furry };
      if (f.frames[f.frames.length - 1] !== n) f.frames.push(n); if (p.visible && f.vis[f.vis.length - 1] !== n) { f.vis.push(n); if (!f.px) f.px = [n, ...p.px]; }
      if (p.depth > f.depth) { f.depth = p.depth; f.frame = n; f.at = p.at; }
      found.set(key, f);
    }
  }
  process.stderr.write(`${s.name} ${list.length} frames, ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
}
const rows = [...found.values()];
const span = (l) => (l.length ? `${l[0]}-${l[l.length - 1]} (${l.length})` : '-');
// fur r7: each pair's class. meant (pierce.js's list; MEANT_DEPTH its recorded depth), reviewed (REVIEWED: read against
// the fur film and left), hidden (not in view), or VISIBLE: in view and not reviewed, or meant or reviewed but deeper
// than recorded by more than GROWTH, so a later change cannot hide behind either list.
const keyOf = (shot, a, b) => `${shot}|${[a, b].sort().join('|')}`;
const rev = new Map(REVIEWED.map((r) => [keyOf(r.shot, r.a, r.b), r]));
for (const f of rows) {
  const k = keyOf(f.shot, f.a, f.b), r = rev.get(k), md = MEANT_DEPTH[k];
  if (f.meant) f.cls = md !== undefined && f.depth <= md + GROWTH ? 'meant' : (f.note = md === undefined ? `meant (${f.meant}), not recorded` : `meant (${f.meant}), deeper than recorded ${md}`, 'VISIBLE');
  else if (!f.vis.length) f.cls = 'hidden';
  else if (r && f.depth <= r.depth + GROWTH) f.cls = 'reviewed';
  else { f.cls = 'VISIBLE'; if (r) f.note = `deeper than reviewed ${r.depth}`; }
}
const only_ = arg('show', null);   // --show VISIBLE,reviewed: print only those classes
for (const f of rows) if (!only_ || only_.split(',').includes(f.cls)) console.log(`${f.cls.padEnd(8)} ${f.shot.padEnd(16)} ${f.a}  x  ${f.b}   depth ${f.depth.toFixed(3)} at frame ${f.frame} [${f.at}]   frames ${span(f.frames)}   seen ${span(f.vis)}${f.px ? ` first seen ${f.px[0]} at px ${f.px[1]},${f.px[2]}` : ''}${f.note ? `   (${f.note})` : ''}`);
if (arg('json', null)) writeFileSync(arg('json'), JSON.stringify({ rows, raw }, null, 1));
const n = (c) => rows.filter((f) => f.cls === c).length;
console.log(`frames ${frames} (step ${STEP}, tol ${TOL}) in ${((Date.now() - t0) / 1000).toFixed(0)} s; pairs ${rows.length}: meant ${n('meant')}, hidden ${n('hidden')}, reviewed ${n('reviewed')}; visible pairs left: ${n('VISIBLE')} (reviewed and left: ${n('reviewed')})`);
await browser.close(); await server.close();
