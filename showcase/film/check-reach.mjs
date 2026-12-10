// The reach check (sets r2): every frame of every shot with the family in it, posed in the browser, and two checks:
//   asked: every paw a pose asks for further than BODY.reach (1.35, the Blender arm's limit) from its shoulder's root
//          (poseFigure stops it short, so the paw would not meet what it reaches for)
//   state: every hand in film.state() (its `body` point), measured from the shoulder's root; none may pass 1.35
//   node check-reach.mjs [--shots after-evening,after-lunch]
//   node check-reach.mjs --cut story    (the story cut's shots with the family in them)
import { createServer } from 'vite';
import net from 'node:net';
import { chromium } from 'playwright-core';
import { SHOTS, ORDER, STORY, R9 } from './src/shots.js';

const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const FAMILY = STORY ? ['night-desk', 'split', 'all-night', 'handshake', 'handover', ...(R9 ? ['next'] : []), 'done', 'dinner'] : ['before-morning', 'before-lunch', 'before-night', 'after-lunch', 'after-evening', 'after-dinner', 'after-morning'];
const shots = arg('shots', FAMILY.join(',')).split(',').map((n) => SHOTS[n]);
// a free port of our own (6 Dec 2026): `port: 0` is Vite's default 5173, and another thread's server there made the
// page load time out; strictPort so Vite never moves to a port someone else holds, and no HMR socket
const freePort = () => new Promise((res) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const server = await createServer({ server: { port: await freePort(), strictPort: true, host: '127.0.0.1', hmr: false }, logLevel: 'error' });
await server.listen();
const port = server.httpServer.address().port;
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
await page.goto(`http://127.0.0.1:${port}/?capture=1&ss=1${STORY ? '&cut=story' : ''}${process.argv.includes('--r9') ? '&r9=1' : ''}`);
await page.waitForFunction(() => window.film && window.film.ready, null, { timeout: 60000 });
const REACH = 1.35, SH = [0.668, 1.55, 0.7875];
let worstAsked = { d: 0 }, worstState = { d: 0 }, frames = 0;
for (const s of shots) {
  const n0 = Math.round(s.a * 30), n1 = Math.round(s.b * 30);
  let shotAsked = { d: 0 }, shotState = { d: 0 };
  for (let n = n0; n < n1; n++) {
    const r = await page.evaluate((t) => {
      window.film.arm.log = []; window.film.pass(t, 'overlay');
      const log = window.film.arm.log; window.film.arm.log = null;
      const st = window.film.state();
      return { log, fam: st.family, view: st.view };
    }, n / 30);
    frames++;
    for (const e of r.log) if (e.d > shotAsked.d) shotAsked = { ...e, frame: n, view: r.view };
    for (const role of ['owner', 'partner', 'child', 'rep']) {
      const f = r.fam[role]; if (!f || !f.visible) continue;
      for (const h of f.hands) { const s2 = h.side === 'right' ? 1 : -1; const d = Math.hypot(h.body[0] - SH[0], h.body[1] - SH[1], h.body[2] - SH[2] * s2);
        if (d > shotState.d) shotState = { role, side: h.side, d, frame: n, view: r.view }; }
    }
  }
  const over = (x) => (x.d > REACH ? `${(x.d - REACH).toFixed(3)} over` : 'within');
  console.log(`${s.name.padEnd(15)} asked max ${shotAsked.d.toFixed(3)} (${over(shotAsked)}${shotAsked.role ? `, ${shotAsked.role} ${shotAsked.side}, frame ${shotAsked.frame}` : ''})   state max ${shotState.d.toFixed(3)} (${over(shotState)}, ${shotState.role} ${shotState.side}, frame ${shotState.frame})`);
  if (shotAsked.d > worstAsked.d) worstAsked = { ...shotAsked, shot: s.name };
  if (shotState.d > worstState.d) worstState = { ...shotState, shot: s.name };
}
console.log(`frames ${frames}; worst asked ${worstAsked.d.toFixed(3)} (${worstAsked.shot || '-'} ${worstAsked.role || ''} ${worstAsked.side || ''} frame ${worstAsked.frame ?? '-'}); worst state ${worstState.d.toFixed(3)} (${worstState.shot} ${worstState.role} ${worstState.side} frame ${worstState.frame}); limit ${REACH}`);
await browser.close(); await server.close();
