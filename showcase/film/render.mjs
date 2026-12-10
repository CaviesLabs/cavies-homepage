// Draws the film frame by frame in a real browser and pipes the frames to ffmpeg.
//   node render.mjs --stills 2,6,9            -> out/still-<t>.png (for checking a moment)
//   node render.mjs [--from 0 --to 57] [--out out/one-press.mp4] [--ss 2]
//   --cut story: the story cut (src/shots.js); stills and the film go to out/story/ (out/story/one-press-story.mp4)
import { createServer } from 'vite';
import net from 'node:net';
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const stills = arg('stills', null);
const ss = arg('ss', '2');
const cut = arg('cut', null), OUT = arg('dir', cut ? `out/${cut}` : 'out');   // --dir: where stills go (r4: scratch)
mkdirSync(OUT, { recursive: true });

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
await page.goto(`http://127.0.0.1:${port}/${arg('page', '')}?capture=1&ss=${ss}${cut ? `&cut=${cut}` : ''}${process.argv.includes('--r9') ? '&r9=1' : ''}${arg('q', '')}`);
await page.waitForFunction(() => window.film && window.film.ready, null, { timeout: 60000 });
const info = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return { gpu: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?', duration: window.film.duration, fps: window.film.fps }; });
console.log('GPU:', info.gpu);
const clip = { x: 0, y: 0, width: 1920, height: 1080 };
const draw = (t) => page.evaluate((tt) => new Promise((res) => { window.film.render(tt); requestAnimationFrame(() => requestAnimationFrame(res)); }), t);

if (stills) {
  const list = stills.split(',');
  for (let i = 0; i < list.length; i++) {
    const t = Number(list[i]); await draw(t);
    await page.screenshot({ path: arg('names', null) ? `${OUT}/${arg('names').split(',')[i]}.png` : `${OUT}/still-${String(i + 1).padStart(2, '0')}.png`, clip });
    console.log('still', i + 1, 'at', t);
  }
} else {
  const from = Number(arg('from', 0)), to = Number(arg('to', info.duration)), out = arg('out', cut ? `${OUT}/one-press-${cut}.mp4` : 'out/one-press.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(info.fps), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n0 = Math.round(from * info.fps), n1 = Math.round(to * info.fps); const started = Date.now();
  for (let n = n0; n < n1; n++) {
    await draw(n / info.fps);
    const buf = await page.screenshot({ type: 'png', clip });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((n - n0) % 150 === 0) console.log(`frame ${n - n0}/${n1 - n0}  ${((Date.now() - started) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  console.log('wrote', out);
}
await browser.close(); await server.close();
