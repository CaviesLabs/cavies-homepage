// The /in-action page's layout check: at every step of every example and at the menu, at rest, at
// 1440 x 900 and 390 x 844 (and the menu's states at 1920 x 1080 and 1902 x 1425), nothing sits on
// text, no thread of light crosses words, and text reads.
//   (a) the boxes of every text, pill and button on screen: two must not intersect. The scenes draw
//       their text into canvases: each canvas records where its text went (fillText is watched from the
//       first script), and each box is carried to the screen through its pane. A text box must also be
//       clear of the canvas's own lines and symbols (the canvas is drawn again without its text and the
//       box must come out empty).
//   (b) every thread's path, sampled on the screen and hidden where a pane is in front of it, must not
//       cross a text box.
//   (c) from the screenshot: each text that is meant to be read has a contrast of 4.5 to 1 or more
//       against what is right behind it, at rest and just as a press lands; the words, the navbar and
//       the tags sit on calm dark (what the scene shows behind them holds no lines or text); behind the
//       chrome (the mark's tag and the menu row) nothing of the scene shows at all.
//   (d) the big line never touches the rim of a pane in focus, and the subject keeps 12 px or more
//       clear of the chrome's words.
//   (h) the sound's switch: there in every state, whole, in view, on top, 44 px or more, on no text,
//       under no text and clear of every other control.
//   (i) a drawing in focus (the drawing, layout and lab scenes' steps in `flat` below), at every size: flat
//       (its four corners on the screen make a rectangle: top and bottom level, left and right upright,
//       within 1 degree), still (the camera's place and aim the same in two frames a second apart, with
//       the pointer moved between them) and in the middle (its centre within 2 % of the frame's width of
//       the centre line). The stage names the drawing (its test hook's subject()); a stage without that
//       hook is read by its largest lit canvas in view.
//   (j) at those same steps (a drawing in focus): no word of the scene lit at all (light 0.05 or more, blurred
//       or not) lies behind the page's words or its controls. Until 10 Dec a blurred label of the drawing
//       showed behind a phone's ticks and arrows, and the services sheet's lime ticks behind the big line.
// Run it beside the smoke test, against a running build:
//   SITE_TEST_URL=http://127.0.0.1:3217 node --test tests/in-action-layout.test.mjs
//   LAYOUT_OUT=<folder>   also write each state's screenshot and the list of failures (JSON) there
//   LAYOUT_ONLY=<regex>   only the states whose name matches (the walk still goes through the rest)
//   LAYOUT_SIZES=laptop,phone,wide,owner
//   LAYOUT_CYCLE=1        the menu also with each of the eight drawing fields' markups lit by its cycle
//   LAYOUT_PARTS=menu,player,drawing,layout,calc,lab,email,invoice,reai,report,playable,website   walk only these parts
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { inflateSync } from "node:zlib";
import { launchBrowser } from "./browser.mjs";

const base = process.env.SITE_TEST_URL || "http://127.0.0.1:3100";
const out = process.env.LAYOUT_OUT || "";
const only = process.env.LAYOUT_ONLY ? new RegExp(process.env.LAYOUT_ONLY) : null;
const SIZES = [
  { name: "laptop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
  // the menu's states on large screens (1902 x 1425 is Meow's own window)
  { name: "wide", width: 1920, height: 1080, menuOnly: true },
  { name: "owner", width: 1902, height: 1425, menuOnly: true },
].filter((s) => !process.env.LAYOUT_SIZES || process.env.LAYOUT_SIZES.split(",").includes(s.name));
const parts = process.env.LAYOUT_PARTS ? process.env.LAYOUT_PARTS.split(",") : null;
const stageSel = 'section[aria-labelledby="in-action-line"]';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- limits ----------
const READ = 4.5; // contrast for text meant to be read
const LEGIBLE = 2.0; // a scene text at or over this contrast can be read, so nothing may sit on it
const CALM = 2.2; // what the scene shows behind the page's words stays under this
const SUBJECT = 0.75; // a pane's light (gain x opacity) at or over this: its text is meant to be read
const OVERLAP = 2; // px both ways before two boxes count as touching
const CHROME_CALM = 1.3; // behind the chrome's words the scene shows nothing (stricter than CALM)
const CHROME_GAP = 12; // px between the chrome's words and the subject
const RIM_SHARP = 3; // px of blur or less: a pane's rim is in focus
const PLAYER_CALM = 1.05; // behind the player's words the page shows nothing at all
const PANE_PX = 12; // px, the least size of a word on a drawing field's pane at 390 x 844
const FLAT_DEG = 1; // degrees: a drawing in focus is square on within this
const STILL = 1e-3; // the camera's place (scene units) and aim (unit vector) move no more than this at rest
const MIDDLE = 0.02; // a drawing in focus: its centre this share of the width from the centre line, or less
const UNLIT = 0.05; // (j) a scene word lit under this is out (the light rule (c) calls a word there at all)

// ---------- in the page, before anything loads: watch the canvases' text ----------
const WATCH = `(() => {
  window.__IN_ACTION_PROBE__ = true;
  const P = CanvasRenderingContext2D.prototype;
  const fill = P.fillText;
  const opaque = (s) => typeof s === "string" && (/^#[0-9a-f]{6}$/i.test(s) || /^#[0-9a-f]{3}$/i.test(s) || /^rgb\\(/.test(s));
  const corners = (ctx, l, t, r, b) => {
    const m = ctx.getTransform();
    const xs = [], ys = [];
    for (const [x, y] of [[l, t], [r, t], [r, b], [l, b]]) {
      xs.push(m.a * x + m.c * y + m.e);
      ys.push(m.b * x + m.d * y + m.f);
    }
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  P.fillText = function (s, x, y, mw) {
    if (window.__noText) return;
    try {
      if (String(s).trim()) {
        const m = this.measureText(s);
        const box = corners(this, x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent, x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent);
        (this.canvas.__t || (this.canvas.__t = [])).push({ s: String(s), box, font: this.font, color: String(this.fillStyle) });
      }
    } catch {}
    return fill.call(this, s, x, y, mw);
  };
  const clear = P.clearRect;
  P.clearRect = function (x, y, w, h) {
    if (x <= 0 && y <= 0 && x + w >= this.canvas.width && y + h >= this.canvas.height) this.canvas.__t = [];
    return clear.call(this, x, y, w, h);
  };
  const rect = P.fillRect;
  P.fillRect = function (x, y, w, h) {
    // an opaque fill over text hides it (the phone's header over its scrolled messages)
    const list = this.canvas.__t;
    if (list && list.length && opaque(this.fillStyle) && this.globalAlpha >= 0.99) {
      const [l, t, r, b] = corners(this, x, y, x + w, y + h);
      this.canvas.__t = list.filter((e) => !(e.box[0] >= l - 1 && e.box[1] >= t - 1 && e.box[2] <= r + 1 && e.box[3] <= b + 1));
    }
    return rect.call(this, x, y, w, h);
  };
})();`;

// ---------- in the page: where each text and thread lands on the screen ----------
function probeScene(RIM_SHARP) {
  const P = window.__IN_ACTION_PROBE__;
  if (!P || P === true) return null;
  const { scene, camera } = P;
  const [W, H] = P.size();
  camera.updateMatrixWorld();
  const V = camera.matrixWorldInverse.elements;
  const Pm = camera.projectionMatrix.elements;
  const mul = (m, x, y, z, w = 1) => [
    m[0] * x + m[4] * y + m[8] * z + m[12] * w,
    m[1] * x + m[5] * y + m[9] * z + m[13] * w,
    m[2] * x + m[6] * y + m[10] * z + m[14] * w,
    m[3] * x + m[7] * y + m[11] * z + m[15] * w,
  ];
  const screen = (w) => {
    const v = mul(V, w[0], w[1], w[2]);
    const c = mul(Pm, v[0], v[1], v[2], v[3]);
    if (c[3] <= 1e-6) return null;
    return [(c[0] / c[3] * 0.5 + 0.5) * W, (-c[1] / c[3] * 0.5 + 0.5) * H, -v[2]];
  };
  const toWorld = (o, x, y, z) => mul(o.matrixWorld.elements, x, y, z).slice(0, 3);
  const inv = (o) => {
    const e = o.matrixWorld.clone().invert().elements;
    return (w) => mul(e, w[0], w[1], w[2]).slice(0, 3);
  };
  const camPos = camera.matrixWorld.elements.slice(12, 15);
  const texOf = (mt) => mt && (mt.map || mt.uniforms?.map?.value || mt.uniforms?.lines?.value || null);
  const lightOf = (m) => {
    const mt = m.material;
    const u = mt.uniforms;
    let k = 1;
    if (u?.gain) k *= u.gain.value;
    if (u?.opacity) k *= u.opacity.value;
    if (mt.isMeshBasicMaterial) k *= Math.max(mt.color.r, mt.color.g, mt.color.b) * (mt.transparent ? mt.opacity : 1);
    return k;
  };
  const panes = [];
  const texts = [];
  const threads = [];
  let id = 0;
  scene.traverseVisible((m) => {
    if (!m.isMesh || !m.material) return;
    const mt = m.material;
    const u = mt.uniforms;
    if (u?.p0 && u?.p3) {
      if (u.intensity.value > 0.05) threads.push(m);
      return;
    }
    const t = texOf(mt);
    if (!t || !t.image || !m.geometry) return;
    const g = m.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox;
    const opacity = u?.opacity ? u.opacity.value : mt.opacity ?? 1;
    const flat = bb.max.z - bb.min.z < 0.03;
    // a layer of data (the lab's smoke, a DataTexture) is coloured light over what is under it: it hides
    // nothing, so the words under it are judged as they show through it
    const see = !(t.image instanceof HTMLCanvasElement || (typeof OffscreenCanvas !== "undefined" && t.image instanceof OffscreenCanvas));
    const pane = { id: id++, m, bb, toLocal: inv(m), opacity, light: lightOf(m), flat, see };
    panes.push(pane);
    const c = t.image;
    const list = c.__t;
    if (!list || !list.length) return;
    const cw = c.width;
    const ch = c.height;
    const reveal = u?.reveal ? u.reveal.value : 1;
    const zc = (bb.min.z + bb.max.z) / 2;
    // a mesh may show only part of its canvas (its uvs a sub-rect, as the drawing's markups do): map
    // canvas px through that part, and skip the text outside it
    let u0 = 0, u1 = 1, v0 = 0, v1 = 1;
    const uvA = m.geometry.attributes.uv;
    if (uvA) {
      u0 = Infinity; u1 = -Infinity; v0 = Infinity; v1 = -Infinity;
      for (let i = 0; i < uvA.count; i++) {
        u0 = Math.min(u0, uvA.getX(i)); u1 = Math.max(u1, uvA.getX(i));
        v0 = Math.min(v0, uvA.getY(i)); v1 = Math.max(v1, uvA.getY(i));
      }
    }
    const local = (x, y) => [
      bb.min.x + ((x / cw - u0) / (u1 - u0)) * (bb.max.x - bb.min.x),
      bb.min.y + ((1 - y / ch - v0) / (v1 - v0)) * (bb.max.y - bb.min.y),
      zc,
    ];
    for (const e of list) {
      const [l, tp, r, b] = e.box;
      if (l / cw < u0 - 1e-3 || r / cw > u1 + 1e-3 || 1 - b / ch < v0 - 1e-3 || 1 - tp / ch > v1 + 1e-3) continue;
      if (1 - b / ch > reveal) continue;
      const pts = [[l, tp], [r, tp], [r, b], [l, b]].map(([x, y]) => screen(toWorld(m, ...local(x, y))));
      if (pts.some((q) => !q)) continue;
      const xs = pts.map((q) => q[0]);
      const ys = pts.map((q) => q[1]);
      const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      if (box[2] < 0 || box[0] > W || box[3] < 0 || box[1] > H) continue;
      const px = Number((e.font.match(/(\d+(?:\.\d+)?)px/) || [0, 0])[1]);
      // screen px per canvas px, from the box's left edge
      const scale = Math.hypot(pts[3][0] - pts[0][0], pts[3][1] - pts[0][1]) / Math.max(1, b - tp);
      // a drawing lying in the dark is lit in a pool round where the camera looks (fx.ts sheetMaterial)
      let light = pane.light;
      if (u?.pool && u?.poolR) {
        const w = toWorld(m, ...local((l + r) / 2, (tp + b) / 2));
        const d2 = (w[0] - u.pool.value.x) ** 2 + (w[2] - u.pool.value.z) ** 2;
        light *= 0.06 + 0.95 * Math.exp(-d2 / (u.poolR.value * u.poolR.value));
      }
      const mid = toWorld(m, ...local((l + r) / 2, (tp + b) / 2));
      const quad = pts.map((q) => [q[0], q[1]]);
      texts.push({ pane: pane.id, mesh: m.name || "", s: e.s, box, quad, cbox: e.box, z: (pts[0][2] + pts[2][2]) / 2, light, fontPx: px * scale, color: e.color, mid, cut: box[0] < 0 || box[1] < 0 || box[2] > W || box[3] > H });
    }
    pane.canvas = c;
    pane.tex = t;
  });
  // is world point w hidden behind a pane (a pane crosses the line from the camera to it)?
  const hidden = (w, self = -1) => {
    for (const p of panes) {
      if (p.opacity < 0.5 || !p.flat || p.see || p.id === self) continue;
      const a = p.toLocal(camPos);
      const b = p.toLocal(w);
      const zc = (p.bb.min.z + p.bb.max.z) / 2;
      if ((a[2] - zc) * (b[2] - zc) >= 0) continue;
      const k = (a[2] - zc) / (a[2] - b[2]);
      if (k >= 0.995) continue;
      const x = a[0] + (b[0] - a[0]) * k;
      const y = a[1] + (b[1] - a[1]) * k;
      if (x > p.bb.min.x && x < p.bb.max.x && y > p.bb.min.y && y < p.bb.max.y) return true;
    }
    return false;
  };
  const bez = (u, t) => {
    const v = 1 - t;
    const P0 = u.p0.value, P1 = u.p1.value, P2 = u.p2.value, P3 = u.p3.value;
    return ["x", "y", "z"].map((k) => v * v * v * P0[k] + 3 * v * v * t * P1[k] + 3 * v * t * t * P2[k] + t * t * t * P3[k]);
  };
  const lines = threads.map((m) => {
    const u = m.material.uniforms;
    const from = u.from.value;
    const to = u.to.value;
    const pts = [];
    for (let i = 0; i <= 80; i++) {
      const w = toWorld(m, ...bez(u, from + (to - from) * (i / 80)));
      const q = screen(w);
      pts.push(q ? [q[0], q[1], hidden(w) ? 0 : 1] : null);
    }
    return { intensity: u.intensity.value, pts };
  });
  // the canvas drawn again without its text: what of its own lines and symbols lies in each text's box
  const ink = {};
  for (const p of panes) {
    if (!p.canvas || !p.canvas.__t?.length || !p.tex.last) continue;
    const c = document.createElement("canvas");
    c.width = p.canvas.width;
    c.height = p.canvas.height;
    const ctx = c.getContext("2d");
    window.__noText = true;
    try {
      p.tex.last(ctx, c.width, c.height);
    } catch {}
    window.__noText = false;
    ink[p.id] = p.canvas.__t.map((e) => {
      const x0 = Math.max(0, Math.floor(e.box[0]));
      const y0 = Math.max(0, Math.floor(e.box[1]));
      const x1 = Math.min(c.width, Math.ceil(e.box[2]));
      const y1 = Math.min(c.height, Math.ceil(e.box[3]));
      if (x1 - x0 < 2 || y1 - y0 < 2) return 0;
      const d = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
      const count = new Map();
      for (let i = 0; i < d.length; i += 4) {
        const key = ((d[i] >> 4) << 12) | ((d[i + 1] >> 4) << 8) | ((d[i + 2] >> 4) << 4) | (d[i + 3] >> 4);
        count.set(key, (count.get(key) || 0) + 1);
      }
      let bg = 0, best = -1;
      for (const [k, n] of count) if (n > best) (best = n), (bg = k);
      const br = (bg >> 12) & 15, bgc = (bg >> 8) & 15, bb2 = (bg >> 4) & 15, ba = bg & 15;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) {
        const dd = Math.abs((d[i] >> 4) - br) + Math.abs((d[i + 1] >> 4) - bgc) + Math.abs((d[i + 2] >> 4) - bb2) + Math.abs((d[i + 3] >> 4) - ba);
        if (dd > 3) n++;
      }
      return n / (d.length / 4) > 0.006 && n >= 8 ? n / (d.length / 4) : 0;
    });
  }
  const textInk = texts.map((t) => {
    const p = panes.find((q) => q.id === t.pane);
    const k = p.canvas.__t.findIndex((e) => e.box === t.cbox || (e.s === t.s && e.box[0] === t.cbox[0] && e.box[1] === t.cbox[1]));
    return ink[t.pane]?.[k] ?? 0;
  });
  texts.forEach((t, i) => (t.ink = textInk[i]));
  // a text behind a nearer pane of glass is not seen (the glass hides what is behind it); a text far
  // off the focus plane is soft on purpose (what is not the subject), so it is not text meant to be read
  const lens = P.lens ? P.lens() : null;
  for (const t of texts) {
    t.hidden = hidden(t.mid, t.pane);
    const dist = Math.hypot(t.mid[0] - camPos[0], t.mid[1] - camPos[1], t.mid[2] - camPos[2]);
    t.blurPx = lens ? (Math.abs(dist - lens.focus) / dist) * lens.aperture * H : 0;
    t.sharp = t.blurPx <= Math.max(1.2, 0.22 * (t.box[3] - t.box[1]));
    delete t.mid;
  }
  // the rims of the panes in focus: glass and paper, which have a rim (a drawing and its markups lying on
  // the floor are covered by the calm rule). The big line must not touch them; the subject keeps clear
  // of the chrome
  const rims = panes
    .filter((p) => p.opacity > 0.5 && p.m.material.uniforms?.rim && p.light >= 0.3)
    .map((p) => {
      const bb = p.bb;
      const zc = (bb.min.z + bb.max.z) / 2;
      const pts = [[bb.min.x, bb.min.y], [bb.max.x, bb.min.y], [bb.max.x, bb.max.y], [bb.min.x, bb.max.y]].map(([x, y]) => screen(toWorld(p.m, x, y, zc)));
      if (pts.some((q) => !q)) return null;
      const mid = toWorld(p.m, (bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, zc);
      const dist = Math.hypot(mid[0] - camPos[0], mid[1] - camPos[1], mid[2] - camPos[2]);
      const blur = lens ? (Math.abs(dist - lens.focus) / dist) * lens.aperture * H : 0;
      const quad = pts.map((q) => [q[0], q[1]]);
      const xs = quad.map((q) => q[0]), ys = quad.map((q) => q[1]);
      const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      if (box[2] < 0 || box[0] > W || box[3] < 0 || box[1] > H) return null;
      return { quad, box, blur, light: p.light };
    })
    .filter((r) => r && r.blur <= RIM_SHARP);
  // each lit pane's height on the screen (the subject's size)
  const lit = panes
    .filter((p) => p.light >= 0.75 && p.opacity > 0.5)
    .map((p) => {
      const bb = p.bb;
      const pts = [[bb.min.x, bb.min.y], [bb.max.x, bb.min.y], [bb.max.x, bb.max.y], [bb.min.x, bb.max.y]].map(([x, y]) => screen(toWorld(p.m, x, y, 0)));
      if (pts.some((q) => !q)) return null;
      const ys = pts.map((q) => q[1]);
      const xs = pts.map((q) => q[0]);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    })
    .filter(Boolean);
  // the dots drawn (THREE.Points: the lab's people), each as its square on the screen
  const dots = [];
  scene.traverseVisible((o) => {
    // the people only (a PointsMaterial); the lens's dust is a shader of its own
    if (!o.isPoints || !o.material?.isPointsMaterial || (o.material.opacity ?? 1) < 0.05) return;
    const a = o.geometry.attributes.position;
    const from = o.geometry.drawRange.start;
    const to = Math.min(a.count, from + o.geometry.drawRange.count);
    const r = (o.material.size || 1) / 2;
    for (let i = from; i < to; i++) {
      const w = toWorld(o, a.getX(i), a.getY(i), a.getZ(i));
      const q = screen(w);
      // [left, top, right, bottom, the dot's height in the world]
      if (q) dots.push([q[0] - r, q[1] - r, q[0] + r, q[1] + r, w[1]]);
    }
  });
  return { W, H, texts: texts.filter((t) => !t.hidden).map(({ cbox, ...t }) => t), lines, lit, rims, dots };
}

// ---------- in the page: the camera, and the drawing in focus as four corners on the screen ----------
function probeFlat() {
  const P = window.__IN_ACTION_PROBE__;
  if (!P || P === true) return null;
  const { scene, camera } = P;
  const [W, H] = P.size();
  camera.updateMatrixWorld();
  const e = camera.matrixWorld.elements;
  const cam = { pos: [e[12], e[13], e[14]], aim: [-e[8], -e[9], -e[10]] };
  if (P.subject) return { W, H, cam, quad: P.subject(), hook: true };
  // no hook: the largest lit canvas in view, by the area of its corners on the screen
  const V = camera.matrixWorldInverse.elements;
  const Pm = camera.projectionMatrix.elements;
  const mul = (m, x, y, z, w = 1) => [0, 1, 2, 3].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r] * w);
  const screen = (o, x, y, z) => {
    const w = mul(o.matrixWorld.elements, x, y, z);
    const v = mul(V, w[0], w[1], w[2]);
    const c = mul(Pm, v[0], v[1], v[2], v[3]);
    return c[3] > 1e-6 ? [(c[0] / c[3] * 0.5 + 0.5) * W, (-c[1] / c[3] * 0.5 + 0.5) * H] : null;
  };
  let best = null;
  let bestA = 0;
  scene.traverseVisible((m) => {
    if (!m.isMesh || !m.material || !m.geometry) return;
    const u = m.material.uniforms;
    const t = m.material.map || u?.map?.value;
    if (!t || !(t.image instanceof HTMLCanvasElement)) return;
    if ((u?.opacity ? u.opacity.value : m.material.opacity ?? 1) < 0.5 || (u?.gain && u.gain.value < 0.3)) return;
    const g = m.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox;
    if (b.max.z - b.min.z > 0.03) return;
    const q = [[b.min.x, b.max.y], [b.max.x, b.max.y], [b.max.x, b.min.y], [b.min.x, b.min.y]].map(([x, y]) => screen(m, x, y, 0));
    if (q.some((c) => !c)) return;
    const cl = q.map(([x, y]) => [Math.min(W, Math.max(0, x)), Math.min(H, Math.max(0, y))]);
    let a = 0;
    for (let i = 0; i < 4; i++) a += cl[i][0] * cl[(i + 1) % 4][1] - cl[(i + 1) % 4][0] * cl[i][1];
    if (Math.abs(a) / 2 > bestA) {
      bestA = Math.abs(a) / 2;
      best = q;
    }
  });
  return { W, H, cam, quad: best, hook: false };
}

// ---------- in the page: the page's own words, presses and buttons ----------
function probeDom(stageSel) {
  const stage = document.querySelector(stageSel);
  const W = innerWidth;
  const H = innerHeight;
  const alphaOf = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return c === "transparent" ? 0 : 1;
    const p = m[1].split(/[ ,/]+/).filter(Boolean);
    return p.length > 3 ? Number(p[3]) : 1;
  };
  const look = (el) => {
    let k = 1;
    let clip = [0, 0, W, H];
    let fill = false;
    for (let e = el; e && e !== stage.parentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden") return null;
      if (e.classList.contains("visually-hidden")) return null;
      k *= Number(cs.opacity);
      if (cs.overflowX !== "visible" || cs.overflowY !== "visible") {
        const r = e.getBoundingClientRect();
        clip = [Math.max(clip[0], r.left), Math.max(clip[1], r.top), Math.min(clip[2], r.right), Math.min(clip[3], r.bottom)];
      }
      if (e !== el || e.tagName !== "SPAN") if (alphaOf(cs.backgroundColor) >= 0.85) fill = fill || e !== stage;
    }
    return { k, clip, fill };
  };
  const cut = (r, c) => {
    const b = [Math.max(r[0], c[0]), Math.max(r[1], c[1]), Math.min(r[2], c[2]), Math.min(r[3], c[3])];
    return b[2] - b[0] > 1 && b[3] - b[1] > 1 ? b : null;
  };
  const texts = [];
  const walker = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (el.closest("noscript")) continue;
    const l = look(el);
    if (!l) continue;
    const cs = getComputedStyle(el);
    const k = l.k * alphaOf(cs.color);
    if (k < 0.2) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      const b = cut([r.left, r.top, r.right, r.bottom], l.clip);
      if (!b || b[2] - b[0] < 6) continue;
      // near the edge of a row that scrolls, where it fades out on purpose
      const edge = l.clip[2] - l.clip[0] < W - 1 && (b[0] < l.clip[0] + 28 || b[2] > l.clip[2] - 28);
      texts.push({ s: n.textContent.trim().slice(0, 60), box: b, fill: l.fill, el: elId(el), para: elId(el.closest("p, li, button, a, h2, h3, div") || el), edge, fontPx: parseFloat(cs.fontSize), big: !!el.closest("[data-big]"), chrome: !!el.closest("[data-chrome]") });
    }
  }
  // controls: anything with a visible background or border that is not a page-sized layer
  const controls = [];
  for (const el of stage.querySelectorAll("*")) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width < 6 || r.height < 6 || r.width * r.height > W * H * 0.3) continue;
    const bg = alphaOf(cs.backgroundColor) > 0.2 || cs.backgroundImage !== "none";
    const border = parseFloat(cs.borderTopWidth) > 0 && alphaOf(cs.borderTopColor) > 0.2 && cs.borderTopStyle !== "none";
    if (!bg && !border) continue;
    // a backdrop (a dark band or a soft shade behind words) is not a control: it is there to sit under text
    if (el.getAttribute("aria-hidden") === "true" && cs.pointerEvents === "none" && !el.textContent.trim()) continue;
    if (el.tagName === "IMG" || el.tagName === "svg") continue;
    const l = look(el);
    if (!l || l.k < 0.2) continue;
    const b = cut([r.left, r.top, r.right, r.bottom], l.clip);
    if (b) controls.push({ s: (el.getAttribute("aria-label") || el.textContent || el.className).trim().slice(0, 40), box: b, el: elId(el) });
  }
  function elId(e) {
    if (!e.__lid) e.__lid = (window.__lidN = (window.__lidN || 0) + 1);
    return e.__lid;
  }
  // which control holds each text (its own label is not an overlap)
  const within = (t) => {
    const el = [...stage.querySelectorAll("*")].find((x) => x.__lid === t.el);
    return controls.filter((c) => {
      const ce = [...stage.querySelectorAll("*")].find((x) => x.__lid === c.el);
      return ce && el && ce.contains(el);
    }).map((c) => c.el);
  };
  texts.forEach((t) => (t.owners = within(t)));
  // controls inside controls (a pill inside its press)
  controls.forEach((c) => {
    const ce = [...stage.querySelectorAll("*")].find((x) => x.__lid === c.el);
    c.owners = controls.filter((o) => o !== c && [...stage.querySelectorAll("*")].find((x) => x.__lid === o.el)?.contains(ce)).map((o) => o.el);
  });
  // a focus ring: its lime pixels are the ring's, never a scene word's ink, so a scene word's contrast
  // is measured outside it (it is not a control: it covers nothing)
  const rings = [];
  const active = document.activeElement;
  if (active && stage.contains(active) && active.matches(":focus-visible")) {
    const cs = getComputedStyle(active);
    if (cs.outlineStyle !== "none") {
      // the ring's stroke only, as four bands round the element (a ring round a pane's press leaves the
      // pane's words inside it measured as they are)
      const r = active.getBoundingClientRect();
      const o = parseFloat(cs.outlineOffset) || 0;
      const i = o - 1;
      const g = o + (parseFloat(cs.outlineWidth) || 0) + 1;
      rings.push(
        [r.left - g, r.top - g, r.right + g, r.top - i],
        [r.left - g, r.bottom + i, r.right + g, r.bottom + g],
        [r.left - g, r.top - g, r.left - i, r.bottom + g],
        [r.right + i, r.top - g, r.right + g, r.bottom + g],
      );
    }
  }
  return { texts, controls, rings };
}

// ---------- in the page: the player (the film or a recording) and the page's text behind it ----------
function probePlayer(stageSel) {
  const stage = document.querySelector(stageSel);
  const dialog = stage.querySelector('[role="dialog"]');
  if (!dialog) return null;
  const W = innerWidth, H = innerHeight;
  const seen = (el) => {
    let k = 1;
    for (let e = el; e && e !== stage.parentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden" || e.classList.contains("visually-hidden")) return 0;
      k *= Number(cs.opacity);
    }
    return k;
  };
  const player = [];
  const behind = [];
  const walker = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (el.closest("noscript")) continue;
    if (seen(el) < 0.2) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      const box = [Math.max(0, r.left), Math.max(0, r.top), Math.min(W, r.right), Math.min(H, r.bottom)];
      if (box[2] - box[0] < 4 || box[3] - box[1] < 4) continue;
      (dialog.contains(el) ? player : behind).push({ s: n.textContent.trim().slice(0, 60), box });
    }
  }
  return { player, behind };
}

// ---------- the screenshot ----------
function decodePng(buf) {
  let i = 8;
  let w = 0, h = 0, type = 0;
  const idat = [];
  while (i < buf.length) {
    const len = buf.readUInt32BE(i);
    const kind = buf.toString("ascii", i + 4, i + 8);
    const data = buf.subarray(i + 8, i + 8 + len);
    if (kind === "IHDR") {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      type = data[9];
      if (data[8] !== 8 || data[12] !== 0) throw new Error("png: 8-bit, not interlaced only");
    } else if (kind === "IDAT") idat.push(data);
    else if (kind === "IEND") break;
    i += 12 + len;
  }
  const bpp = type === 6 ? 4 : type === 2 ? 3 : 0;
  if (!bpp) throw new Error(`png: colour type ${type}`);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const px = Buffer.alloc(w * h * 3);
  const prev = Buffer.alloc(stride);
  const cur = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let v = row[x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 255;
    }
    for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) px[(y * w + x) * 3 + k] = cur[x * bpp + k];
    cur.copy(prev);
  }
  return { w, h, px };
}
const LIN = new Float32Array(256).map((_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
/** Contrast of a box: the lightest against the darkest of what is in it, in chunks along a line of
 * text (so a glow at one end does not lend its contrast to the other); the worst chunk. */
function contrast(img, box, hiP = 0.95, loP = 0.08, mask = [], rings = []) {
  // a one-letter word ("I", "a") is nearly all ink: give it the width of a square, so its own
  // background is in the sample
  const grow = Math.max(0, (box[3] - box[1] - (box[2] - box[0])) / 2);
  const x0 = Math.max(0, Math.round(box[0] - grow));
  const y0 = Math.max(0, Math.round(box[1]));
  const x1 = Math.min(img.w, Math.round(box[2] + grow));
  const y1 = Math.min(img.h, Math.round(box[3]));
  const h = y1 - y0;
  if (x1 - x0 < 2 || h < 2) return null;
  const chunk = Math.max(8, h * 4);
  const n = Math.max(1, Math.floor((x1 - x0) / chunk));
  let worst = Infinity;
  // the part of the box outside the mask, if there is enough of it to read
  const hidden = (x, y) => mask.some((m) => x >= m[0] && x < m[2] && y >= m[1] && y < m[3]);
  let open = 0;
  if (mask.length) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (!hidden(x, y)) open++;
  const masked = mask.length > 0 && open < (x1 - x0) * h && open >= 0.3 * (x1 - x0) * h;
  for (let c = 0; c < n; c++) {
    const a = x0 + Math.round(((x1 - x0) * c) / n);
    const b = x0 + Math.round(((x1 - x0) * (c + 1)) / n);
    const L = [];
    for (let y = y0; y < y1; y++)
      for (let x = a; x < b; x++) {
        if (masked && hidden(x, y)) continue;
        // a focus ring's pixels are never the word's
        if (rings.some((m) => x >= m[0] && x < m[2] && y >= m[1] && y < m[3])) continue;
        const i = (y * img.w + x) * 3;
        L.push(0.2126 * LIN[img.px[i]] + 0.7152 * LIN[img.px[i + 1]] + 0.0722 * LIN[img.px[i + 2]]);
      }
    if (L.length < 4) continue;
    L.sort((p, q) => p - q);
    // dark ink on paper: the ink is the few darkest pixels, as light ink on dark glass is the few lightest
    const paper = L[Math.floor(L.length / 2)] > 0.3;
    const hi = L[Math.min(L.length - 1, Math.floor(L.length * (paper ? 0.6 : hiP)))];
    const lo = L[Math.floor(L.length * (paper ? Math.min(loP, 0.03) : loP))];
    worst = Math.min(worst, (hi + 0.05) / (lo + 0.05));
  }
  return worst === Infinity ? null : worst;
}

// ---------- geometry ----------
const meet = (a, b, pad = OVERLAP) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > pad && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > pad;
/** Do two things on the screen overlap by more than pad px? A scene text is its four projected
 * corners (a word on a sheet seen at a slant is a slanted shape, not its bounding box); anything else
 * is its box. Separating axes: they overlap unless some edge's normal parts them. */
const corners = (o) => o.quad ?? [[o.box[0], o.box[1]], [o.box[2], o.box[1]], [o.box[2], o.box[3]], [o.box[0], o.box[3]]];
function shapesMeet(a, b, pad = OVERLAP) {
  if (!meet(a.box, b.box, pad)) return false;
  const A = corners(a), B = corners(b);
  for (const poly of [A, B])
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 1e-6) continue;
      const nx = -(q[1] - p[1]) / len, ny = (q[0] - p[0]) / len;
      const span = (P) => P.reduce(([lo, hi], v) => { const d = v[0] * nx + v[1] * ny; return [Math.min(lo, d), Math.max(hi, d)]; }, [Infinity, -Infinity]);
      const [a0, a1] = span(A), [b0, b1] = span(B);
      if (Math.min(a1, b1) - Math.max(a0, b0) <= pad) return false;
    }
  return true;
}
const inside = (a, b) => a[0] >= b[0] - 1 && a[1] >= b[1] - 1 && a[2] <= b[2] + 1 && a[3] <= b[3] + 1;
/** Does the segment p-q pass through the box (grown by g)? */
function crosses(p, q, box, g = 1) {
  const [x0, y0, x1, y1] = [box[0] - g, box[1] - g, box[2] + g, box[3] + g];
  let t0 = 0, t1 = 1;
  const dx = q[0] - p[0], dy = q[1] - p[1];
  for (const [pp, qq] of [[-dx, p[0] - x0], [dx, x1 - p[0]], [-dy, p[1] - y0], [dy, y1 - p[1]]]) {
    if (pp === 0) {
      if (qq < 0) return false;
    } else {
      const r = qq / pp;
      if (pp < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
      if (t0 > t1) return false;
    }
  }
  return true;
}
const r0 = (b) => b.map((v) => Math.round(v));
const q = (s) => JSON.stringify(s.length > 32 ? `${s.slice(0, 30)}…` : s);

/** All the failures in one state. */
function judge(state, scene, dom, full, calm, { pressFrame = false } = {}) {
  const fails = [];
  const add = (rule, what, box) => fails.push({ state, rule, what, box: r0(box) });
  // what of the scene's text can be read (in the frame with the page's words made clear)
  for (const t of scene.texts) {
    // measured outside the page's controls: a button's fill over a dark word is not the word's
    // contrast (a word wholly under a control is measured as it shows through it)
    t.contrast = contrast(pressFrame ? full : calm, t.box, 0.95, 0.08, dom.controls.map((c) => c.box), dom.rings ?? []) ?? 0;
    // a word blurred by more than half its height is a smudge of light, not a word (its height: the
    // font's on the screen, as a slanted word's box is taller than its letters); and a word on a face
    // lit under 5 % is not there at all (what lights its box is something else)
    const tall = Math.min(t.box[3] - t.box[1], 0.8 * (t.fontPx || Infinity));
    t.legible = t.contrast >= LEGIBLE && t.box[3] - t.box[1] >= 4 && t.blurPx <= 0.5 * tall && t.light >= 0.05;
    t.subject = t.light >= SUBJECT && t.sharp;
  }
  const seen = scene.texts.filter((t) => t.legible);
  if (!pressFrame) {
    // (a) scene text on scene text, and the canvas's own lines and symbols in a text's box
    for (let i = 0; i < seen.length; i++) {
      const a = seen[i];
      if (a.ink) add("a", `${q(a.s)} sits on a line or a symbol of its own pane (${Math.round(a.ink * 100)} % of its box)`, a.box);
      for (let j = i + 1; j < seen.length; j++) {
        const b = seen[j];
        if (shapesMeet(a, b)) add("a", `${q(a.s)} and ${q(b.s)} overlap`, [Math.min(a.box[0], b.box[0]), Math.min(a.box[1], b.box[1]), Math.max(a.box[2], b.box[2]), Math.max(a.box[3], b.box[3])]);
      }
    }
    // the page's words and presses on each other and on the scene's text
    for (let i = 0; i < dom.texts.length; i++) {
      const a = dom.texts[i];
      for (let j = i + 1; j < dom.texts.length; j++) {
        const b = dom.texts[j];
        // two pieces of one paragraph (a line and its accent word) share its lines
        if (a.para !== b.para && meet(a.box, b.box)) add("a", `${q(a.s)} and ${q(b.s)} overlap`, a.box);
      }
      for (const c of dom.controls) if (!a.owners.includes(c.el) && meet(a.box, c.box)) add("a", `the control ${q(c.s)} covers ${q(a.s)}`, c.box);
      for (const t of seen) if (shapesMeet(a, t)) add("a", `${q(a.s)} sits on the scene's ${q(t.s)}`, t.box);
    }
    for (let i = 0; i < dom.controls.length; i++) {
      const c = dom.controls[i];
      for (let j = i + 1; j < dom.controls.length; j++) {
        const d = dom.controls[j];
        if (c.owners.includes(d.el) || d.owners.includes(c.el)) continue;
        if (meet(c.box, d.box)) add("a", `the controls ${q(c.s)} and ${q(d.s)} overlap`, c.box);
      }
      for (const t of seen) if (shapesMeet(c, t)) add("a", `the control ${q(c.s)} covers the scene's ${q(t.s)}`, t.box);
    }
    // (b) threads across words: the visible stretches, less a few px at each end
    for (const line of scene.lines) {
      if (line.intensity < 0.15) continue;
      const pts = line.pts;
      const hits = new Set();
      for (let i = 0; i + 1 < pts.length; i++) {
        const p = pts[i], r = pts[i + 1];
        if (!p || !r || !p[2] || !r[2]) continue;
        const first = pts.find(Boolean), last = [...pts].reverse().find(Boolean);
        if (Math.hypot(p[0] - first[0], p[1] - first[1]) < 4 || Math.hypot(r[0] - last[0], r[1] - last[1]) < 4) continue;
        for (const t of seen) if (!hits.has(t) && crosses(p, r, t.box)) hits.add(t);
        for (const t of dom.texts) if (!hits.has(t) && crosses(p, r, t.box)) hits.add(t);
      }
      for (const t of hits) add("b", `a thread crosses ${q(t.s)}`, t.box);
    }
    // (c) the page's words sit on calm dark: what the scene shows behind them
    for (const t of dom.texts) {
      if (t.fill) continue;
      const k = contrast(calm, t.box, 0.9, 0.05);
      if (k !== null && k >= CALM) add("c", `behind ${q(t.s)} the scene shows lines or light (${k.toFixed(1)}:1)`, t.box);
      else if (t.chrome && !t.edge && k !== null && k >= CHROME_CALM) add("c", `behind the chrome's ${q(t.s)} the scene shows through (${k.toFixed(2)}:1)`, t.box);
    }
    // (d) the big line and the rims of the panes in focus; the chrome's words and the subject
    for (const t of dom.texts) {
      if (t.big) for (const r of scene.rims) if (shapesMeet(t, r, 0)) add("d", `the big line's ${q(t.s)} touches a pane's rim`, t.box);
      if (t.chrome) {
        const g = CHROME_GAP;
        const grown = { box: [t.box[0] - g, t.box[1] - g, t.box[2] + g, t.box[3] + g] };
        for (const r of scene.rims) if (r.light >= SUBJECT && shapesMeet(grown, r, 0)) add("d", `the subject sits within ${g} px of the chrome's ${q(t.s)}`, t.box);
      }
    }
  }
  // (c) contrast of what is meant to be read
  for (const t of scene.texts) {
    // a lone "-" or "·" is not a word to read
    if (!t.subject || t.box[3] - t.box[1] < 5 || !/[\p{L}\p{N}]/u.test(t.s)) continue;
    if (t.contrast < READ) add("c", `${q(t.s)} reads at ${t.contrast.toFixed(1)}:1`, t.box);
  }
  for (const t of dom.texts) {
    if (t.edge) continue;
    const k = contrast(full, t.box);
    if (k !== null && k < READ) add("c", `the page's ${q(t.s)} reads at ${k.toFixed(1)}:1`, t.box);
  }
  return fails;
}

// ---------- the walk ----------
async function shot(page) {
  const { data } = await page.send("Page.captureScreenshot", { format: "png" });
  return Buffer.from(data, "base64");
}

const failures = [];
const measures = [];
const flats = [];

for (const size of SIZES) {
  await test(`the in-action page at ${size.width}x${size.height}: nothing on text, no thread across words, text that reads`, async (t) => {
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const page = await browser.newPage({ width: size.width, height: size.height });
    await page.send("Page.addScriptToEvaluateOnNewDocument", { source: WATCH });
    await page.goto(new URL("/in-action", base).href);
    const S = (sel) => `document.querySelector(${JSON.stringify(stageSel + sel)})`;
    await page.waitFor(`!!${S("[data-ready]")}`, 90000);
    const dir = out ? path.join(out, size.name) : "";
    if (dir) mkdirSync(dir, { recursive: true });
    // after a press the flag still reads the last rest for a frame or two: wait for the move to start
    const settle = async (moved = true) => {
      if (moved) await page.waitFor(`${S("")}.dataset.settled === "false"`, 3000).catch(() => {});
      await page.waitFor(`${S("")}.dataset.settled === "true"`, 60000);
      await wait(1700);
    };
    // (j) the step walked is one of a scene's `flat` steps (set by the walk below)
    let flatNow = false;
    const check = async (name, opts = {}) => {
      if (only && !only.test(name)) return;
      const scene = await page.evaluate(`(${probeScene.toString()})(${RIM_SHARP})`);
      const dom = await page.evaluate(`(${probeDom.toString()})(${JSON.stringify(stageSel)})`);
      const fullBuf = await shot(page);
      let calmBuf = fullBuf;
      if (!opts.pressFrame) {
        await page.evaluate(`(() => { const s = document.createElement("style"); s.id = "__clear"; s.textContent = ${JSON.stringify(`${stageSel} *:not(canvas){color:transparent!important;text-shadow:none!important;transition:none!important;-webkit-text-fill-color:transparent!important}${stageSel} svg{visibility:hidden!important}${stageSel} img{visibility:hidden!important}`)}; document.head.append(s); })()`);
        await page.evaluate("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))");
        calmBuf = await shot(page);
        await page.evaluate(`document.getElementById("__clear")?.remove()`);
      }
      const full = decodePng(fullBuf);
      const calm = decodePng(calmBuf);
      const state = `${size.name} ${name}`;
      const f = judge(state, scene, dom, full, calm, opts);
      // (e) the menu: a word of the plan is whole inside the frame or wholly out of it, never cut by its
      // edge; on the phone every word on a drawing field's pane is 12 px or more
      if (!opts.pressFrame && /^(menu|field )/.test(name)) {
        for (const x of scene.texts) {
          if (x.mesh === "plan" && x.legible && x.cut) f.push({ state, rule: "e", what: `the plan's ${q(x.s)} is cut by the frame's edge`, box: r0(x.box) });
          if (x.mesh === "field-pane" && size.name === "phone" && x.light >= 0.3 && x.fontPx < PANE_PX) f.push({ state, rule: "e", what: `the field pane's ${q(x.s)} is ${x.fontPx.toFixed(1)} px (under ${PANE_PX})`, box: r0(x.box) });
        }
      }
      // (f) a field's list of examples. At a laptop or larger: every press whole on the screen, none cut by
      // the list's box, and one width for them all. On a phone a list too long for its box scrolls in it: the
      // first press whole at the top, the next one cut by the box's edge under its fade (a visitor sees there
      // is more), and every press whole, clear of the fades, when the list is scrolled to it.
      if (!opts.pressFrame && /^field /.test(name)) {
        const measure = `((g) => {
          const r = g.getBoundingClientRect();
          return { box: [r.left, r.top, r.right, r.bottom], scrolls: g.scrollHeight > g.clientHeight + 1, sideways: g.scrollWidth > g.clientWidth + 1,
            above: g.dataset.above === "true", more: g.dataset.more === "true",
            presses: [...g.querySelectorAll("button")].map((b) => { const q = b.getBoundingClientRect(); return { s: b.textContent.trim(), box: [q.left, q.top, q.right, q.bottom] }; }) };
        })`;
        const groupSel = JSON.stringify(`${stageSel} [role="group"]`);
        const list = await page.evaluate(`(() => { const g = document.querySelector(${groupSel}); return g ? (${measure})(g) : null; })()`);
        if (list) {
          // (the fade is 24 px, stage.module.css)
          const whole = (b, l) => b.box[1] >= Math.max(0, l.box[1] + (l.above ? 24 : 0)) - 1 && b.box[3] <= Math.min(size.height, l.box[3] - (l.more ? 24 : 0)) + 1;
          // and side to side: no press wider than its list or the screen (a long line once cut every press's end)
          if (list.sideways) f.push({ state, rule: "f", what: "the list scrolls sideways: a press is wider than it", box: r0(list.box) });
          for (const b of list.presses)
            if (b.box[0] < Math.max(0, list.box[0]) - 1 || b.box[2] > Math.min(size.width, list.box[2]) + 1) f.push({ state, rule: "f", what: `the press ${q(b.s)} is cut at the side`, box: r0(b.box) });
          if (!list.scrolls) {
            for (const b of list.presses) if (!whole(b, list)) f.push({ state, rule: "f", what: `the press ${q(b.s)} is not whole (cut by the list or under its fade)`, box: r0(b.box) });
          } else if (size.width > 700) {
            f.push({ state, rule: "f", what: `the list scrolls (${list.presses.length} presses); at this size all show whole`, box: r0(list.box) });
          } else {
            const first = list.presses[0];
            if (!first || !whole(first, list)) f.push({ state, rule: "f", what: `the first press ${q(first?.s ?? "")} is not whole at the top of the list`, box: r0(first?.box ?? list.box) });
            const cut = list.presses.some((b) => b.box[1] < list.box[3] - 4 && b.box[3] > list.box[3] + 1);
            if (!cut || !list.more) f.push({ state, rule: "f", what: `the list scrolls but shows no press cut by its edge under a fade`, box: r0(list.box) });
            // each press in turn: the list scrolled to bring it to the middle of its box
            for (let i = 0; i < list.presses.length; i++) {
              const at = await page.evaluate(`(async () => {
                const g = document.querySelector(${groupSel});
                const b = g.querySelectorAll("button")[${i}];
                g.scrollTop += b.getBoundingClientRect().top - g.getBoundingClientRect().top - (g.clientHeight - b.offsetHeight) / 2;
                await new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go)));
                return (${measure})(g);
              })()`);
              const b = at.presses[i];
              if (!whole(b, at)) f.push({ state: `${state} scrolled`, rule: "f", what: `the press ${q(b.s)} is not whole when the list is scrolled to it`, box: r0(b.box) });
            }
            await page.evaluate(`(async () => { const g = document.querySelector(${groupSel}); g.scrollTop = 0; await new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go))); })()`);
          }
          const widths = list.presses.map((b) => b.box[2] - b.box[0]);
          if (size.width > 700 && Math.max(...widths) - Math.min(...widths) > 1) f.push({ state, rule: "f", what: `the presses are not one width (${widths.map((x) => Math.round(x)).join(", ")} px)`, box: r0(list.box) });
        }
      }
      // (g) the lab's run: every word in its frame reads, or is not there at all. Nothing is half seen
      // through the smoke (until 9 Dec the smoke layer counted as a pane that hides what is under it, so
      // the floor's faint labels under it were never judged)
      if (!opts.pressFrame && /^lab 4/.test(name))
        for (const x of scene.texts) {
          if (x.light < 0.05 || x.box[3] - x.box[1] < 4 || !/[\p{L}\p{N}]/u.test(x.s)) continue;
          if (x.box[2] < 0 || x.box[0] > size.width || x.box[3] < 0 || x.box[1] > size.height) continue;
          if (x.contrast < READ) f.push({ state, rule: "g", what: `${q(x.s)} is half seen in the run (${x.contrast.toFixed(1)}:1)`, box: r0(x.box) });
          // no people dot is drawn on a word or its plate (a dot sat on the last letter of P2's)
          const on = (scene.dots ?? []).find((d) => d[0] < x.box[2] + 2 && d[2] > x.box[0] - 2 && d[1] < x.box[3] + 2 && d[3] > x.box[1] - 2);
          if (on) f.push({ state, rule: "g", what: `a people dot is on ${q(x.s)}`, box: r0(on) });
        }
      // (g) and in every step of the lab: no people dot under the page's words, its controls or its step ticks
      // (at the run's end on a phone, people who had left were drawn under the ticks)
      if (!opts.pressFrame && /^lab /.test(name)) {
        const ticks = await page.evaluate(`(() => { const o = document.querySelector(${JSON.stringify(`${stageSel} ol[aria-hidden="true"]`)}); if (!o || !o.getClientRects().length) return null; const r = o.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()`);
        const boxes = [...dom.texts.map((t) => ({ s: t.s, box: t.box })), ...dom.controls, ...(ticks ? [{ s: "the step ticks", box: ticks }] : [])];
        // a person who has left is not drawn at all (they were parked under the floor, still drawn)
        // (the walking people share one height above the slice; a dot well under the highest is one of those)
        const top = Math.max(...(scene.dots ?? []).map((d) => d[4]));
        const below = (scene.dots ?? []).filter((d) => d[4] < top - 0.5);
        if (below.length) f.push({ state, rule: "g", what: `${below.length} people dots drawn under the floor (people who have left)`, box: r0(below[0].slice(0, 4)) });
        for (const d of (scene.dots ?? []).filter((x) => x[2] > 0 && x[0] < size.width && x[3] > 0 && x[1] < size.height)) {
          const hit = boxes.find((b) => d[0] < b.box[2] && d[2] > b.box[0] && d[1] < b.box[3] && d[3] > b.box[1]);
          if (hit) {
            f.push({ state, rule: "g", what: `a people dot is under the page's ${q(hit.s)}`, box: r0(d) });
            break;
          }
        }
      }
      // (e) in an example: a word on a lit pane is whole inside the frame or wholly out of it, never cut by its
      // edge (until 9 Dec this rule looked only at the menu's plan, so the services plan's words cut by a
      // phone's edge passed)
      if (!opts.pressFrame && !/^(menu|field )/.test(name))
        for (const x of scene.texts)
          if (x.legible && x.cut && x.light >= 0.3) f.push({ state, rule: "e", what: `${q(x.s)} is cut by the frame's edge`, box: r0(x.box) });
      // (j) a drawing in focus: nothing of the scene's words lit behind the page's words and controls
      if (flatNow)
        for (const x of scene.texts) {
          if (x.light < UNLIT || !/[\p{L}\p{N}]/u.test(x.s)) continue;
          if (x.box[2] <= 0 || x.box[0] >= size.width || x.box[3] <= 0 || x.box[1] >= size.height) continue;
          const under = [...dom.texts, ...dom.controls].find((d) => meet(d.box, x.box, 0));
          if (under) f.push({ state, rule: "j", what: `the scene's ${q(x.s)} (light ${x.light.toFixed(2)}) lies behind the page's ${q(under.s)}`, box: r0(x.box) });
        }
      // (h) the sound's switch, in every state (the menu, each field, every step walked): there, whole and
      // in view, on top at its centre and its corners, 44 px or more, on no text and under no text (the
      // page's words and the scene's), and clear of every other control
      if (!opts.pressFrame) {
        const sw = await page.evaluate(`(() => {
          const b = document.querySelector(${JSON.stringify(`${stageSel} button[aria-label="Sound"]`)});
          if (!b || !b.getClientRects().length) return null;
          const r = b.getBoundingClientRect();
          const cs = getComputedStyle(b);
          const pts = [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]].map(([x, y]) => document.elementFromPoint(r.left + r.width * x, r.top + r.height * y));
          return { box: [r.left, r.top, r.right, r.bottom], shown: cs.visibility !== "hidden" && Number(cs.opacity) > 0.9, top: pts.every((e) => !!e && b.contains(e)) };
        })()`);
        if (!sw) f.push({ state, rule: "h", what: "the sound's switch is not there", box: [0, 0, 0, 0] });
        else {
          const [l, t2, r, b] = sw.box;
          if (l < 0 || t2 < 0 || r > size.width || b > size.height) f.push({ state, rule: "h", what: "the sound's switch is not whole in view", box: r0(sw.box) });
          if (!sw.shown || !sw.top) f.push({ state, rule: "h", what: "the sound's switch is hidden or under something", box: r0(sw.box) });
          if (r - l < 44 || b - t2 < 44) f.push({ state, rule: "h", what: `the sound's switch is ${Math.round(r - l)} x ${Math.round(b - t2)} px (under 44)`, box: r0(sw.box) });
          for (const x of dom.texts) if (meet(sw.box, x.box, 0)) f.push({ state, rule: "h", what: `the sound's switch meets the page's ${q(x.s)}`, box: r0(x.box) });
          for (const c of dom.controls) if (c.s !== "Sound" && meet(sw.box, c.box, 0)) f.push({ state, rule: "h", what: `the sound's switch meets the control ${q(c.s)}`, box: r0(c.box) });
          for (const x of scene.texts) if (x.legible && meet(sw.box, x.box, 0)) f.push({ state, rule: "h", what: `the sound's switch sits on the scene's ${q(x.s)}`, box: r0(x.box) });
        }
      }
      failures.push(...f);
      const subject = scene.texts.filter((x) => x.subject && x.legible);
      const smallest = subject.length ? Math.min(...subject.map((x) => x.fontPx)) : null;
      const tallest = scene.lit.length ? Math.max(...scene.lit.map((b) => (Math.min(b[3], size.height) - Math.max(0, b[1])) / size.height)) : 0;
      measures.push({ state, smallestPx: smallest && Number(smallest.toFixed(1)), smallestText: subject.find((x) => x.fontPx === smallest)?.s, subjectHeight: Number(tallest.toFixed(2)), fails: f.length });
      if (dir) {
        const file = name.replace(/[^a-z0-9-]+/gi, "_");
        writeFileSync(path.join(dir, `${file}.png`), fullBuf);
        writeFileSync(path.join(dir, `${file}.json`), JSON.stringify({ scene, dom, fails: f }, null, 1));
      }
    };
    // (i) a drawing in focus: flat, still and in the middle (see the top of this file)
    const checkFlat = async (name) => {
      if (only && !only.test(name)) return;
      const state = `${size.name} ${name}`;
      const a = await page.evaluate(`(${probeFlat.toString()})()`);
      const box = await page.evaluate(`(() => { const r = ${S("")}.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`);
      // the pointer crosses the stage between the two frames, then goes back to its middle (no lean)
      for (const [fx, fy] of [[0.2, 0.3], [0.8, 0.7]]) {
        await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box[0] + box[2] * fx, y: box[1] + box[3] * fy });
        await wait(500);
      }
      const b = await page.evaluate(`(${probeFlat.toString()})()`);
      await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box[0] + box[2] / 2, y: box[1] + box[3] / 2 });
      const f = [];
      const moved = Math.max(...a.cam.pos.map((v, i) => Math.abs(v - b.cam.pos[i])), ...a.cam.aim.map((v, i) => Math.abs(v - b.cam.aim[i])));
      if (moved > STILL) f.push({ state, rule: "i", what: `the camera moves at rest (${moved.toFixed(4)} in a second, the pointer moved)`, box: [0, 0, 0, 0] });
      const q = b.quad;
      let tilt = null;
      let off = null;
      if (!q) f.push({ state, rule: "i", what: "no drawing in focus found", box: [0, 0, 0, 0] });
      else {
        // each edge's angle from level (top, bottom) or upright (left, right), in degrees, either way round
        const ang = (p0, p1, upright) => {
          const d = (Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) * 180) / Math.PI;
          const m = (((d - (upright ? 90 : 0)) % 180) + 180) % 180;
          return Math.min(m, 180 - m);
        };
        tilt = Math.max(ang(q[0], q[1], false), ang(q[3], q[2], false), ang(q[0], q[3], true), ang(q[1], q[2], true));
        off = Math.abs(q.reduce((t, c) => t + c[0], 0) / 4 - b.W / 2) / b.W;
        const at = r0([Math.min(...q.map((c) => c[0])), Math.min(...q.map((c) => c[1])), Math.max(...q.map((c) => c[0])), Math.max(...q.map((c) => c[1]))]);
        if (tilt > FLAT_DEG) f.push({ state, rule: "i", what: `the drawing in focus is not square on (an edge ${tilt.toFixed(1)} degrees off)`, box: at });
        if (off > MIDDLE) f.push({ state, rule: "i", what: `the drawing in focus is ${(off * 100).toFixed(1)} % of the width off the middle`, box: at });
      }
      failures.push(...f);
      flats.push({ state, hook: b.hook, tiltDeg: tilt === null ? null : Number(tilt.toFixed(2)), offShare: off === null ? null : Number(off.toFixed(3)), moved: Number(moved.toFixed(5)), fails: f.length });
    };
    // the player (the film's or a recording's): its backdrop hides the page, so no page text can be read
    // behind the player's own words. The player's words are hidden for a second picture; where a page text
    // box lies behind one of them, that picture must show nothing there.
    const checkPlayer = async (name) => {
      if (only && !only.test(name)) return;
      await page.waitFor(`!!${S(' [role="dialog"]')}`, 15000);
      await wait(900);
      const got = await page.evaluate(`(${probePlayer.toString()})(${JSON.stringify(stageSel)})`);
      const fullBuf = await shot(page);
      await page.evaluate(`(() => { const s = document.createElement("style"); s.id = "__clear"; s.textContent = ${JSON.stringify(`${stageSel} [role="dialog"] *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;text-decoration-color:transparent!important}`)}; document.head.append(s); })()`);
      await page.evaluate("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))");
      const calmBuf = await shot(page);
      await page.evaluate(`document.getElementById("__clear")?.remove()`);
      const full = decodePng(fullBuf);
      const calm = decodePng(calmBuf);
      const state = `${size.name} ${name}`;
      const f = [];
      for (const t of got.player) {
        const g = [t.box[0] - 6, t.box[1] - 6, t.box[2] + 6, t.box[3] + 6];
        const under = got.behind.filter((b) => meet(g, b.box, 0));
        const k = contrast(calm, g, 0.98, 0.05);
        if (under.length && k !== null && k >= PLAYER_CALM) f.push({ state, rule: "p", what: `the page's ${q(under[0].s)} shows through behind the player's ${q(t.s)} (${k.toFixed(2)}:1)`, box: r0(t.box) });
        const r = contrast(full, t.box);
        if (r !== null && r < READ) f.push({ state, rule: "p", what: `the player's ${q(t.s)} reads at ${r.toFixed(1)}:1`, box: r0(t.box) });
      }
      failures.push(...f);
      measures.push({ state, smallestPx: null, smallestText: "", subjectHeight: 0, fails: f.length });
      if (dir) {
        const file = name.replace(/[^a-z0-9-]+/gi, "_");
        writeFileSync(path.join(dir, `${file}.png`), fullBuf);
        writeFileSync(path.join(dir, `${file}.json`), JSON.stringify({ got, fails: f }, null, 1));
      }
    };
    const closePlayer = async () => {
      await page.evaluate(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);
      await page.waitFor(`!${S(' [role="dialog"]')}`, 15000);
    };
    const click = async (js) => {
      await page.waitFor(`!!(${js})`, 60000);
      await page.evaluate(`(${js}).click()`);
    };
    const byText = (sel, text) => `[...document.querySelectorAll(${JSON.stringify(`${stageSel} ${sel}`)})].find((b) => b.textContent.trim().startsWith(${JSON.stringify(text)}) && b.getClientRects().length)`;
    const nav = (name) => byText('nav[aria-label="Fields"] button', name);
    const example = (line) => byText('[role="group"] button', line);
    const next = S(' button[aria-label="Next"]');
    const fieldNames = await page.evaluate(`[...document.querySelectorAll(${JSON.stringify(`${stageSel} nav[aria-label="Fields"] button`)})].map((b) => b.textContent.trim())`);

    await settle(false);
    // The menu lights one drawing field's markups at a time, a new one every 3.6 s; a check caught half-way
    // through a fade read low. Focus rests on the first press (Architectural), as after a Tab: that field
    // shows and the cycle stops, so the check sees one settled state. (Not the pointer: the menu's camera
    // follows it.)
    const focusOn = async (js) => {
      await page.evaluate(`(${js}).focus({ preventScroll: true })`);
    };
    const glowing = `[...document.querySelectorAll(${JSON.stringify(`${stageSel} nav[aria-label="Fields"] button`)})].findIndex((b) => b.dataset.glow)`;
    const swapped = async () => {
      const was = await page.evaluate(glowing);
      await page.waitFor(`(${glowing}) !== ${was}`, 8000).catch(() => {});
      await wait(1000);
    };
    if (!parts || parts.includes("menu")) {
      // LAYOUT_CYCLE=1: first the menu with each drawing field's markups lit in turn, by the cycle
      if (process.env.LAYOUT_CYCLE)
        for (let n = 0; n < 7; n++) {
          await swapped();
          await check(`menu lit ${await page.evaluate(glowing)}`);
        }
      await focusOn(nav(fieldNames[0]));
      await wait(1500);
      await check("menu");
    }
    for (const name of !parts || parts.includes("menu") ? fieldNames : []) {
      await click(nav(name));
      await settle();
      await check(`field ${name}`);
    }
    // each field's film in the player: Architectural's, Access's, Fire's two and Office work's
    if (!parts || parts.includes("menu") || parts.includes("player")) {
      for (const [name, press, label] of [
        ["Architectural", "Watch one job", "architectural film player"],
        ["Access", "Watch one job", "access film player"],
        ["Fire", "Watch one job", "film player"],
        ["Fire", "Watch one fire services job", "fire services film player"],
        ["Office work", "Watch one job", "office film player"],
      ]) {
        await click(nav(name));
        await settle();
        // the press brought into view inside its list (scrollIntoView would scroll the page too)
        await page.evaluate(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(`${stageSel} [role="group"] button`)})].find((x) => x.textContent.trim().startsWith(${JSON.stringify(press)})); if (b) { const g = b.closest('[role="group"]'); g.scrollTop += b.getBoundingClientRect().top - g.getBoundingClientRect().top - (g.clientHeight - b.offsetHeight) / 2; } })()`);
        await wait(300);
        await click(example(press));
        await checkPlayer(label);
        await closePlayer();
      }
    }
    // Each example, step by step. On the two large sizes only the steps in `large` are checked (every step
    // of the three Fire scenes of group 2), and a recording's player wherever there is one. The layout scene
    // is walked twice: once with each answer (the second checks from its own step on).
    // a scene's own step: press its n-th choice, or move its slider, then check what it shows
    const ownPress = (at, n) => async ({ page, k, label, look, check, wait, S }) => {
      if (k !== at) return;
      await page.waitFor(`!!${S(" button[data-own]")}`, 30000);
      await page.evaluate(`${S("")}.querySelectorAll("button[data-own]")[${n}].click()`);
      await wait(90);
      if (look(k)) await check(`${label} press lands`, { pressFrame: true });
      await wait(2600);
      if (look(k)) await check(`${label} pressed`);
    };
    const ownSlide = (at, v) => async ({ page, k, label, look, check, wait, S }) => {
      if (k !== at) return;
      await page.waitFor(`!!${S(" input[type=range]")}`, 30000);
      await page.evaluate(`(() => {
        const r = ${S(" input[type=range]")};
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(r, ${JSON.stringify(String(v))});
        r.dispatchEvent(new Event("input", { bubbles: true }));
      })()`);
      await wait(1800);
      if (look(k)) await check(`${label} moved`);
    };
    // the playable's own step: press Play, wait for the demo, then tap it once with a real mouse
    const ownGame = (at) => async ({ page, k, label, look, check, wait, S }) => {
      if (k !== at) return;
      const play = `${S(" button[data-front][data-kind=approve]:not([hidden])")}`;
      await page.waitFor(`!!${play}`, 30000);
      await page.evaluate(`${play}.click()`);
      await wait(90);
      if (look(k)) await check(`${label} press lands`, { pressFrame: true });
      await page.waitFor(`!!(window.__inActionGame && window.__inActionGame.loaded)`, 30000);
      await wait(2500);
      if (look(k)) await check(`${label} game`);
      const at2 = await page.evaluate(`(() => { const b = ${S(" iframe")}.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * 0.55]; })()`);
      await page.click(at2[0], at2[1]);
      await page.waitFor(`window.__inActionGame.moves > 0`, 15000);
      await wait(1500);
      if (look(k)) await check(`${label} played`);
    };
    const walks = [
      // `flat`: the steps whose subject is a drawing in focus (rule i, at every size)
      { field: "Fire", line: "A marked-up drawing becomes a report.", id: "drawing", large: [], rec: 5, flat: [1, 2, 3, 4] },
      // the three Fire scenes of group 2, each with its own step: a choice, a slider, a choice
      { field: "Fire", line: "A plan becomes a services layout.", id: "layout", large: [1, 2, 3, 4, 5], own: ownPress(4, 0), flat: [1, 2, 3, 4, 5] },
      // the other answer: keep the head with a note
      { field: "Fire", line: "A plan becomes a services layout.", id: "layout-keep", large: [4, 5], own: ownPress(4, 1), from: 4, flat: [4, 5] },
      { field: "Fire", line: "Every number shows its working.", id: "calc", large: [1, 2, 3, 4, 5], rec: 4, own: ownSlide(3, 1.5) },
      { field: "Fire", line: "Draw a floor. Watch the fire run.", id: "lab", large: [1, 2, 3, 4, 5], rec: 5, own: ownPress(2, 0), flat: [1, 2, 4] },
      { field: "Office work", line: "An email becomes a job.", id: "email", large: [] },
      { field: "Office work", line: "The invoice is ready when it is due.", id: "invoice", large: [] },
      { field: "Assistants", line: "Customers get an answer at midnight.", id: "reai", large: [] },
      // group 3: on the large sizes, each scene's own step and its Out
      { field: "Office work", line: "A report comes back checked.", id: "report", large: [5, 6], flat: [6] },
      { field: "Playable ads", line: "A game becomes an ad you can play.", id: "playable", large: [3, 4], own: ownGame(3) },
      { field: "Websites", line: "And the website it all sits behind.", id: "website", large: [4, 5] },
    ];
    for (const w of walks) {
      if (parts && !parts.includes(w.id.replace(/-.*/, ""))) continue;
      const large = !!size.menuOnly;
      if (large && !w.large.length && !w.rec) continue;
      const look = (k) => !large || w.large.includes(k);
      await click(nav(w.field));
      await settle();
      await click(example(w.line));
      const n = await page.evaluate(`${S(" nav[aria-label=\"Example steps\"] ol")}.children.length`);
      for (let k = 1; k <= n + 1; k++) {
        await page.waitFor(`${S("")}.dataset.stop === "${k}"`, 30000);
        await settle();
        flatNow = !!w.flat?.includes(k) && k >= (w.from ?? 1);
        const label = k === n + 1 ? "end" : String(k);
        if (look(k) && k >= (w.from ?? 1)) await check(`${w.id} ${label}`);
        if (w.flat?.includes(k) && k >= (w.from ?? 1)) await checkFlat(`${w.id} ${label} flat`);
        if (k === n + 1) break;
        // the real tool's recording, where the scene has one
        if (w.rec === k && (await page.evaluate(`!!${S(" button[data-watch]")}`))) {
          await page.evaluate(`${S(" button[data-watch]")}.click()`);
          await checkPlayer(`${w.id} recording`);
          await closePlayer();
          await wait(400);
        }
        // the visitor's own presses
        const onePress = `[...document.querySelectorAll(${JSON.stringify(`${stageSel} button[data-front]:not([data-i])`)})].find((b) => !b.hidden)`;
        const cards = `document.querySelectorAll(${JSON.stringify(`${stageSel} button[data-i]:not([hidden])`)}).length`;
        if (w.own) {
          await w.own({ page, k, label: `${w.id} ${label}`, look, check, settle, S, wait });
        } else if (await page.evaluate(`!!(${onePress})`)) {
          await page.evaluate(`(${onePress}).click()`);
          await wait(90);
          if (look(k)) await check(`${w.id} ${label} press lands`, { pressFrame: true });
          await wait(1700);
          if (look(k)) await check(`${w.id} ${label} pressed`);
        } else if (w.id === "drawing" && (await page.evaluate(cards)) >= 4) {
          for (let done = 1; done <= 3; done++) {
            await page.waitFor(`!!${S(" button[data-i][data-front]:not([hidden])")}`, 30000);
            await wait(700);
            await page.evaluate(`${S(" button[data-i][data-front]")}.click()`);
            if (done === 1 && look(k)) {
              await wait(90);
              await check(`${w.id} ${label} press lands`, { pressFrame: true });
            }
            await page.waitFor(`document.querySelectorAll(${JSON.stringify(`${stageSel} button[data-kind="approved"]`)}).length === ${done}`, 30000);
          }
          await wait(1800);
          if (look(k)) await check(`${w.id} ${label} approved`);
        }
        await click(next);
      }
    }
  });
}

await test("the layout check's list", () => {
  const lines = failures.map((f) => `${f.state} | ${f.rule} | ${f.what} | at ${f.box.join(",")}`);
  if (out) {
    writeFileSync(path.join(out, "failures.json"), JSON.stringify(failures, null, 1));
    writeFileSync(path.join(out, "measures.json"), JSON.stringify(measures, null, 1));
    writeFileSync(path.join(out, "flats.json"), JSON.stringify(flats, null, 1));
  }
  if (flats.length) console.log(`\n${flats.map((x) => `${x.state}: edge ${x.tiltDeg ?? "-"} degrees, centre ${x.offShare === null ? "-" : (x.offShare * 100).toFixed(1)} % off, camera moved ${x.moved}${x.hook ? "" : " (no hook)"}`).join("\n")}`);
  console.log(`\n${measures.map((m) => `${m.state}: smallest subject text ${m.smallestPx ?? "-"} px (${m.smallestText ?? ""}), lit pane ${Math.round(m.subjectHeight * 100)} % of the height, ${m.fails} failures`).join("\n")}\n`);
  assert.equal(failures.length, 0, `${failures.length} failures:\n${lines.join("\n")}`);
});
