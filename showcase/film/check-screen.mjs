// The run screen check (fur r5, Meow's note B on r4): in every frame of 'done', each helper's browser outline (the mask
// pass) against the "Overnight runs" screen's text block (the title, the rows, their bars and ticks; story.js runBlock).
//   node check-screen.mjs [--frames 1324-1443] [--grow 14] [--json out.json]
// Per frame and helper: the pixels of its outline inside the block, and the least distance in pixels from its outline
// to the block (negative: inside). --grow: how far the fur stands out past the browser outline, in pixels (the coat is
// about 0.15 long; at this camera a helper's body, 1.3 wide, is about 120 px, so 0.15 is about 14 px). A helper clears
// the block when its distance is over --grow. Also each helper's outline box and the owner's (yellow), to read against
// the photo frame and the wave.
import { createServer } from 'vite';
import net from 'node:net';
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { SHOTS } from './src/shots.js';

const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const shot = SHOTS.done; const GROW = Number(arg('grow', '14'));
const range = arg('frames', `${Math.round(shot.a * 30)}-${Math.round(shot.b * 30) - 1}`);
const frames = range.split(',').flatMap((x) => { const [a, b] = x.split('-').map(Number); return b === undefined ? [a] : Array.from({ length: b - a + 1 }, (_, i) => a + i); });
const freePort = () => new Promise((res) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const server = await createServer({ server: { port: await freePort(), strictPort: true, host: '127.0.0.1', hmr: false }, logLevel: 'error' });
await server.listen();
const port = server.httpServer.address().port;
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
await page.goto(`http://127.0.0.1:${port}/?capture=1&ss=1&cut=story`);
await page.waitForFunction(() => window.film && window.film.ready, null, { timeout: 60000 });

// the least distance from (x, y) to a convex quad (0 inside; inside is reported as a negative depth to its nearest edge)
const segD = (px, py, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - ax - k * dx, py - ay - k * dy); };
const inQuad = (px, py, q) => { let s = 0; for (let i = 0; i < 4; i++) { const [ax, ay] = q[i], [bx, by] = q[(i + 1) % 4]; const c = (bx - ax) * (py - ay) - (by - ay) * (px - ax); if (c !== 0) { if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } } return true; };
const sdQuad = (px, py, q) => { const d = Math.min(...[0, 1, 2, 3].map((i) => segD(px, py, q[i], q[(i + 1) % 4]))); return inQuad(px, py, q) ? -d : d; };

const rows = []; let worst = { d: 1e9 };
for (const n of frames) {
  const t = n / 30;
  await page.evaluate((tt) => new Promise((res) => { window.film.pass(tt, 'mask'); requestAnimationFrame(() => requestAnimationFrame(res)); }), t);
  const block = await page.evaluate(() => window.film.screenBlock());
  const r = await page.evaluate(() => window.film.read());
  const buf = Buffer.from(r.data, 'base64'), W = r.width, H = r.height;
  const xs = block.map((p) => p[0]), ys = block.map((p) => p[1]);
  const bx0 = Math.min(...xs) - 200, bx1 = Math.max(...xs) + 200, by0 = Math.min(...ys) - 200, by1 = Math.max(...ys) + 200;
  const hel = [0, 1, 2].map(() => ({ inside: 0, d: 1e9, box: null })); const own = { box: null };
  const grow = (o, x, y) => { if (!o.box) o.box = [x, y, x, y]; else { o.box[0] = Math.min(o.box[0], x); o.box[1] = Math.min(o.box[1], y); o.box[2] = Math.max(o.box[2], x); o.box[3] = Math.max(o.box[3], y); } };
  for (let yy = 0; yy < H; yy++) {
    const y = H - 1 - yy;                                     // rows bottom up
    for (let x = 0; x < W; x++) {
      const i = (yy * W + x) * 4, R = buf[i], G = buf[i + 1], B = buf[i + 2];
      const k = R > 200 && G < 50 && B < 50 ? 0 : G > 200 && R < 50 && B < 50 ? 1 : B > 200 && R < 50 && G < 50 ? 2 : R > 200 && G > 200 && B < 50 ? 'o' : null;
      if (k === null) continue;
      if (k === 'o') { grow(own, x, y); continue; }
      const h = hel[k]; grow(h, x, y);
      if (x < bx0 || x > bx1 || y < by0 || y > by1) continue;
      const d = sdQuad(x + 0.5, y + 0.5, block); if (d < h.d) h.d = d; if (d < 0) h.inside++;
    }
  }
  const row = { frame: n, block: block.map((p) => p.map(Math.round)), helpers: hel.map((h) => ({ inside: h.inside, d: h.d === 1e9 ? null : +h.d.toFixed(1), box: h.box })), owner: own.box };
  rows.push(row);
  for (const [i, h] of row.helpers.entries()) if (h.d !== null && h.d < worst.d) worst = { d: h.d, frame: n, helper: i };
  console.log(`${n} ${row.helpers.map((h, i) => `h${i} ${h.d === null ? '-' : h.d}${h.inside ? ` IN ${h.inside}px` : ''} box ${h.box ? h.box.join(',') : '-'}`).join(' | ')} | owner ${own.box ? own.box.join(',') : '-'}`);
}
const clearN = rows.filter((r) => r.helpers.every((h) => h.d === null || h.d > GROW)).length;
console.log(`block (first frame): ${rows[0].block.map((p) => p.join(',')).join(' ')}`);
console.log(`frames ${rows.length}; every helper more than ${GROW} px off the block in ${clearN}; least ${worst.d.toFixed(1)} px (helper ${worst.helper}, frame ${worst.frame})`);
if (arg('json', null)) writeFileSync(arg('json'), JSON.stringify(rows));
await browser.close(); await server.close();
