// The real sets for the owner's day (3 Dec 2026, after animatic pass 2): the home table brought to the accepted
// Blender still (blender/family_still.py, read only: its sizes, colours and what is on and around the table), the
// owner's office, and the bench outside. Same material language as the helpers' desk set (kit.js): plain standard
// materials, rounded shapes, soft colours, canvas textures drawn here. Every prop is three.js, also the ones a family
// member holds; they are placed at the hand points the state exports (day.js).
//
// Film coordinates, y up. family_still.py places things in Blender's (x across, y away from the camera, z up):
// film x = Blender x, film z = -Blender y, film y = Blender z, a turn about Blender z is the same turn about film y.
// Objects flagged userData.floor (floors, the rug, grass, the path) are left out of the depth pass, as the floor is.
import * as THREE from 'three';
import { C, mat, shadowed, canvasTex, box, rng } from './kit.js';

const HALF = Math.PI / 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const floorFlag = (o) => { o.userData.floor = true; o.traverse((m) => { m.userData.floor = true; }); return o; };

// ---------------- the still's numbers (film coordinates, relative to the set's origin) ----------------
export const TABLE = { x: 0, z: -0.5, a: 3.1, b: 2.0, h: 1.6 };        // an oval table: half sizes a (x) and b (z), top at h
export const SEAT_H = 1.45;                                               // the family's seat height (cushion top about 1.43)
// where each sits: x, z, heading, scale (the still's PLACES; heading as the helpers')
export const PLACES = { owner: [-3.8, -1.35, -HALF + 0.56, 1.2], partner: [3.8, -1.35, -HALF - 0.56, 1.2], child: [0, -3.15, -HALF, 0.95] };
export const seatY = (sc) => SEAT_H + 0.06 - 0.04 * sc;                 // the body's origin on the seat, as the still

// ---------------- materials ----------------
const tex = (w, h, draw, rep = [1, 1]) => { const t = canvasTex(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); return t; };
// wood: the still's two-tone bands (#d8a970 / #c4925a)
const woodTex = (base, dark, rep) => tex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h); const R = rng(4);
  for (let i = 0; i < 26; i++) {
    const y0 = R() * h, a = 4 + R() * 10, f = 1 + R() * 2.5, lw = 3 + R() * 9;
    ctx.strokeStyle = dark; ctx.globalAlpha = 0.25 + R() * 0.45; ctx.lineWidth = lw; ctx.beginPath();
    for (let x = 0; x <= w; x += 8) { const y = y0 + Math.sin((x / w) * Math.PI * 2 * f + i) * a; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}, rep);
const WOOD = mat('#ffffff', { map: woodTex('#d8a970', '#c4925a', [1.5, 1]), roughness: 0.55 });
const WOOD2 = mat('#ffffff', { map: woodTex('#d2a068', '#bb874f', [1, 2]), roughness: 0.6 });
const CERAMIC = mat('#f2e9dc', { roughness: 0.25 });
const CUSHION = mat('#eadfcd', { roughness: 0.95 });
const WICKER = mat('#ffffff', { map: tex(64, 64, (ctx, w, h) => { ctx.fillStyle = '#c99a5e'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#b07d43'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) ctx.fillRect(i * 8, j * 8, 8, 4); ctx.fillStyle = '#ddb57c'; for (let j = 0; j < 8; j++) ctx.fillRect(0, j * 8 + 6, w, 1.5); }, [10, 4]), roughness: 0.75 });
const GINGHAM = mat('#ffffff', { map: tex(260, 260, (ctx, w, h) => { const n = 13, s = w / n; ctx.fillStyle = '#efe2cf'; ctx.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i % 2 && j % 2) ctx.fillStyle = '#c2a383'; else if (i % 2 || j % 2) ctx.fillStyle = '#d9c0a4'; else continue; ctx.fillRect(i * s, j * s, s, s); } }), roughness: 0.9, side: THREE.DoubleSide });
const TOAST = mat('#efc78c', { roughness: 0.85 }), CRUST = mat('#b8743c', { roughness: 0.8 }), JAM = mat('#bd4446', { roughness: 0.25 });
const SAGE = mat('#8fa57a', { roughness: 0.4 });

// ---------------- small builders ----------------
const lathe = (prof, m, seg = 48) => { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); return new THREE.Mesh(g, m); };
const tube = (pts, r, m, seg = 24) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, 10), m);
const ell = (sx, sy, sz, m) => { const e = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), m); e.scale.set(sx, sy, sz); return e; };

// A flat coil of round cord: a braided rug, a trivet. R outer radius, r cord radius, ry squash in z, flat squash in y.
export function coil(R, turns, r, m, ry = 1, flat = 0.5) {
  const n = Math.round(turns * 90), pts = [];
  for (let i = 0; i < n; i++) { const th = (i / (n - 1)) * Math.PI * 2 * turns, rr = r * 1.2 + (R - r * 1.2) * (i / (n - 1)); pts.push(V(rr * Math.cos(th), r, -rr * ry * Math.sin(th))); }
  const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, r, 8), m); o.scale.y = flat;
  return shadowed(o, false, true);
}
// A slice of bread seen face on (its own y up, x across), the still's slice_outline.
function sliceShape() {
  const w = 0.27, h = 0.3, top = 0.32, pts = [];
  for (let i = 0; i < 9; i++) { const a = -HALF + (HALF * i) / 8; pts.push([w - 0.06 + 0.06 * Math.cos(a), -h + 0.06 + 0.06 * Math.sin(a)]); }
  pts.push([w, 0.05]);
  for (let i = 0; i <= 40; i++) { const a = (Math.PI * i) / 40; pts.push([top * Math.cos(a), 0.08 + 0.24 * Math.sin(a) + 0.03 * Math.sin(a) ** 8]); }
  pts.push([-w, 0.05]);
  for (let i = 0; i < 9; i++) { const a = Math.PI + (HALF * i) / 8; pts.push([-w + 0.06 + 0.06 * Math.cos(a), -h + 0.06 + 0.06 * Math.sin(a)]); }
  const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s;
}
export function toast({ jam = false } = {}) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sliceShape(), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 6 }), [TOAST, CRUST]);
  m.position.z = -0.03; g.add(m);
  if (jam) { const j = new THREE.Mesh(new THREE.CircleGeometry(0.18, 28), JAM); j.position.set(0, 0.02, 0.05); g.add(j); }
  return shadowed(g);
}
// The still's mug (radius 0.31, height 0.52, before the holder's scale): its middle at the group's origin, the
// handle toward +z (the holder's right) unless turned.
export function ceramicMug() {
  const g = new THREE.Group(), r = 0.31, h = 0.52;
  const body = lathe([[0, -h / 2], [r * 0.92, -h / 2], [r, -h / 2 + 0.04], [r, h / 2], [r - 0.035, h / 2], [r - 0.035, h / 2 - 0.08], [0, h / 2 - 0.08]], CERAMIC); g.add(body);
  const tea = new THREE.Mesh(new THREE.CircleGeometry(r - 0.035, 32), mat('#6a3a1e', { roughness: 0.1 })); tea.rotation.x = -HALF; tea.position.y = h / 2 - 0.075; g.add(tea);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.034, 10, 24, Math.PI), CERAMIC); hd.rotation.set(0, HALF, -HALF); hd.position.set(0, 0, r - 0.02); g.add(hd);
  return shadowed(g);
}
// A bowl for dinner, held at the chest: radius 0.42, with food in it.
export function bowl() {
  const g = new THREE.Group();
  const b = lathe([[0, -0.2], [0.3, -0.2], [0.38, -0.12], [0.44, 0.08], [0.46, 0.12], [0.43, 0.12], [0.4, 0.06], [0.33, -0.12], [0, -0.14]], CERAMIC); g.add(b);
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 12, 0, Math.PI * 2, 0, 0.6), mat('#e7b45f', { roughness: 0.7 })); f.scale.y = 0.5; f.position.y = -0.1; g.add(f);
  for (const [c, x, z] of [[C.limeDeep, 0.12, 0.08], ['#c2543f', -0.1, 0.12], [C.limeDeep, -0.05, -0.14]]) { const p = ell(0.08, 0.05, 0.08, mat(c)); p.position.set(x, 0.07, z); g.add(p); }
  return shadowed(g);
}
// A laptop: base at y 0, the hinge on the far side (+z local); the typist sits on the -z side, the screen faces them.
export function laptop(scale = 1) {
  const g = new THREE.Group(); const m = mat('#4a3a40', { roughness: 0.5 });
  const s = new THREE.Group(); s.scale.setScalar(scale); g.add(s);
  const base = new THREE.Mesh(box(1.9, 0.08, 1.3, 0.04), m); base.position.y = 0.04; s.add(base);
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.55), mat('#2e2327', { roughness: 0.7 })); keys.rotation.x = -HALF; keys.position.set(0, 0.082, 0.12); s.add(keys);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.08, 0.62); s.add(hinge);
  const lid = new THREE.Mesh(box(1.9, 1.28, 0.06, 0.04), m); lid.position.set(0, 0.64, 0); hinge.add(lid);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.1), new THREE.MeshStandardMaterial({ color: '#dff0ff', emissive: '#dff0ff', emissiveIntensity: 0.5 })); scr.position.set(0, 0.64, -0.035); scr.rotation.y = Math.PI; hinge.add(scr);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), mat(C.lime)); dot.position.set(0, 0.7, 0.035); hinge.add(dot);
  shadowed(g); g.userData = { hinge, screen: scr, lidTop: new THREE.Object3D() };
  g.userData.lidTop.position.set(0, 1.22, 0.04); hinge.add(g.userData.lidTop);   // the top edge of the lid, where a paw closes it
  return g;
}
// A table lamp with a fabric drum shade that glows when the lamp is on and goes plainly dark when it is off.
export function tableLamp() {
  const g = new THREE.Group();
  const base = lathe([[0, 0], [0.42, 0], [0.44, 0.06], [0.3, 0.16], [0.12, 0.3], [0, 0.3]], mat(C.wine, { roughness: 0.45 })); g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 12), mat('#b88c47', { roughness: 0.3, metalness: 0.6 })); stem.position.y = 1.0; g.add(stem);
  const sw = new THREE.Mesh(box(0.2, 0.12, 0.14, 0.04), mat(C.ink)); sw.position.set(0, 0.62, 0.08); g.add(sw);
  const shadeM = new THREE.MeshStandardMaterial({ color: '#f3e6cc', emissive: '#ffcf8a', emissiveIntensity: 0, roughness: 0.95, side: THREE.DoubleSide });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 0.8, 40, 1, true), shadeM); shade.position.y = 1.9; g.add(shade);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.03, 8, 40), mat(C.wine)); trim.rotation.x = HALF; trim.position.y = 1.5; g.add(trim);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), new THREE.MeshStandardMaterial({ color: '#d9d2c4', emissive: '#ffe2a8', emissiveIntensity: 0 })); bulb.position.y = 1.72; bulb.userData.noCast = true; g.add(bulb);
  shadowed(g); shade.castShadow = false;
  g.userData = { shadeM, bulb, switchAt: new THREE.Object3D(), lightAt: new THREE.Object3D() };
  g.userData.switchAt.position.set(0, 0.62, 0.18); g.add(g.userData.switchAt);
  g.userData.lightAt.position.set(0, 1.55, 0); g.add(g.userData.lightAt);
  g.userData.set = (on) => { shadeM.emissiveIntensity = on * 1.15; bulb.material.emissiveIntensity = on * 6; bulb.material.color.set(on ? '#fff3d0' : '#cfc8bb'); shadeM.color.set(on ? '#fff1d6' : '#d9cdb6'); };
  return g;
}
// A chair like the still's: seat, cushion, four legs, two back posts and two rails. The sitter faces +x.
// deep (fur r5, the story cut's home chairs): the seat that much deeper at the back, its front edge where it was
export function homeChair(sc, deep = 0) {
  const g0 = new THREE.Group(), g = new THREE.Group(); g0.add(g); g.position.x = -deep / 2; const W = 2.75 * sc, D = 2.2 * sc + deep, h = SEAT_H - 0.18;
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  // (fur r5: each piece tagged, so the 3D check, film.clear, measures the cushion, the seat board, the legs and the back apart)
  add(box(D, 0.14, W, 0.04), WOOD2, 0, h - 0.07, 0).userData.part = 'seat';
  add(box(D * 0.9, 0.16, W * 0.92, 0.07), CUSHION, 0.02, h + 0.08, 0).userData.part = 'cushion';
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(0.09, 0.09, h - 0.14, 14), WOOD2, sx * (D / 2 - 0.15), (h - 0.14) / 2, sz * (W / 2 - 0.15)).userData.part = 'legs';
  for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(0.09, 0.09, 2.1 * sc, 14), WOOD2, -D / 2 + 0.12, h + 1.05 * sc, sz * (W / 2 - 0.12)).userData.part = 'back';
  add(box(0.12, 0.34 * sc, W - 0.1, 0.05), WOOD2, -D / 2 + 0.12, h + 1.95 * sc, 0).userData.part = 'back';
  add(box(0.08, 0.14, W - 0.2, 0.03), WOOD2, -D / 2 + 0.12, h + 1.15 * sc, 0).userData.part = 'back';
  return shadowed(deep ? g0 : g);
}
// A plate (the still's), with something on it.
export function plate(food = 'toast') {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.38, 0], [0.5, 0.05], [0.56, 0.075], [0.54, 0.08], [0.48, 0.06], [0.36, 0.02], [0, 0.02]], CERAMIC));
  if (food === 'toast') { const t = toast({ jam: true }); t.rotation.set(-HALF + 0.06, 0, 0.3); t.position.y = 0.07; g.add(t); }
  if (food === 'dinner') for (const [c, x, z, r] of [['#c2543f', -0.15, 0.02, 0.17], [C.limeDeep, 0.14, 0.1, 0.15], ['#f2dca0', 0.04, -0.17, 0.16]]) { const f = ell(r, r * 0.55, r, mat(c, { roughness: 0.7 })); f.position.set(x, 0.07, z); g.add(f); }
  return shadowed(g);
}

// ================= home: the breakfast table (the accepted still) =================
// Builds into group K. Returns the parts day.js moves.
export function buildHome(K) {
  const out = {};
  // the floor (warm, as the still's) and the braided coil rug (sets r2: a step lighter, to the still's tone)
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), mat('#f3ece2', { roughness: 0.95 })); fl.rotation.x = -HALF; fl.position.set(0, 0.004, 2.5); fl.receiveShadow = true; K.add(floorFlag(fl));
  const rugT = tex(64, 16, (ctx, w, h) => { ctx.fillStyle = '#f0e4d0'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#e2d2b8'; ctx.lineWidth = 5; for (let x = -16; x < w + 16; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 12, h); ctx.stroke(); } }, [2600, 1]);
  const rug = coil(5.7, 24, 0.115, mat('#ffffff', { map: rugT, roughness: 0.95 }), 0.7, 0.45); rug.position.set(TABLE.x, 0.006, -0.9); K.add(floorFlag(rug));
  // the table: an oval top on four splayed legs
  const table = new THREE.Group(); table.position.set(TABLE.x, 0, TABLE.z); K.add(table); table.name = 'clr-table';   // clr-: sampled by film.clear (fur r4)
  { const top = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16, 96), WOOD); top.scale.set(TABLE.a, 1, TABLE.b); top.position.y = TABLE.h - 0.08; table.add(top);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, TABLE.h - 0.16, 18), WOOD); l.position.set(sx * TABLE.a * 0.55, (TABLE.h - 0.16) / 2, sz * TABLE.b * 0.5); l.rotation.set(sz * 0.08, 0, sx * 0.08); table.add(l); }
    shadowed(table); }
  // the linen runner along the table, hanging over the near and far edges, two red stripes each side
  { const runT = canvasTex(256, 64, (ctx, w, h) => { ctx.fillStyle = '#efe6d6'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#c24a43'; for (const xs of [-0.68, -0.6, 0.6, 0.68]) ctx.fillRect(((xs + 0.85) / 1.7) * w - 2.7, 0, 5.4, h); });
    const nx = 12, nz = 120, x0 = -0.85, x1 = 0.85, z0 = 2.05, z1 = -2.9; const pos = [], uv = [], idx = [];
    const yEdge = (x) => TABLE.b * Math.sqrt(Math.max(0, 1 - ((x - TABLE.x) / TABLE.a) ** 2));
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx, zz = z0 + ((z1 - z0) * j) / nz, e = yEdge(x), zn = TABLE.z + e, zf = TABLE.z - e;
      let px = x, py = TABLE.h + 0.006, pz = zz;
      if (zz > zn) { pz = zn + 0.012 + 0.02 * Math.min(1, (zz - zn) / 0.1); py = TABLE.h + 0.006 - (zz - zn); }
      else if (zz < zf) { pz = zf - 0.012; py = TABLE.h + 0.006 - (zf - zz); }
      pos.push(px, py, pz); uv.push(i / nx, j / nz);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 2, d = a + nx + 1; idx.push(a, d, b, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const runner = new THREE.Mesh(g, mat('#ffffff', { map: runT, roughness: 0.95, side: THREE.DoubleSide })); runner.receiveShadow = true; runner.castShadow = true; K.add(runner); }
  // breakfast: the teapot on a woven trivet, the toast basket with its cloth, a plate of jam toast
  const breakfast = new THREE.Group(); K.add(breakfast); out.breakfast = breakfast;
  { const tv = coil(0.62, 6, 0.035, WICKER, 1, 0.5); tv.position.set(-0.5, TABLE.h + 0.006, -1.8); breakfast.add(tv);
    const tp = new THREE.Group(); tp.position.set(-0.5, TABLE.h + 0.05, -1.8); tp.scale.setScalar(1.3); tp.rotation.y = -0.08; breakfast.add(tp);
    tp.add(lathe([[0, 0], [0.42, 0], [0.55, 0.12], [0.62, 0.34], [0.58, 0.55], [0.42, 0.7], [0, 0.7]], CERAMIC));
    tp.add(lathe([[0, 0.82], [0.3, 0.72], [0.34, 0.68], [0, 0.68]].reverse(), CERAMIC));
    const kn = ell(0.08, 0.07, 0.08, CERAMIC); kn.position.y = 0.86; tp.add(kn);
    tp.add(tube([[0.5, 0.3, 0], [0.75, 0.42, 0], [0.9, 0.64, 0]], 0.07, CERAMIC, 12));
    tp.add(tube(Array.from({ length: 11 }, (_, i) => [-0.55 - 0.28 * Math.sin((Math.PI * i) / 10), 0.5 - (0.3 * i) / 10, 0]), 0.045, CERAMIC, 16));
    for (const [ya, za, rt] of [[0.36, 0, 0], [0.44, -0.13, 0.7], [0.28, -0.12, -0.7], [0.47, 0.11, -0.6], [0.3, 0.13, 0.6]]) { const ang = Math.atan2(za, 0.6); const lf = ell(0.035, 0.075, 0.012, SAGE); lf.position.set(Math.sin(ang) * 0.615, ya, Math.cos(ang) * 0.615); lf.rotation.set(0, ang, rt); tp.add(lf); }
    shadowed(tp);
    const bk = new THREE.Group(); bk.position.set(-1.95, TABLE.h + 0.005, -1.5); bk.scale.setScalar(1.1); bk.rotation.y = 0.2; breakfast.add(bk);
    bk.add(lathe([[0, 0], [0.42, 0], [0.56, 0.1], [0.64, 0.3], [0.66, 0.36], [0.61, 0.37], [0.55, 0.14], [0.4, 0.05], [0, 0.05]], WICKER));
    { const n = 28, pos = [], uv = [], idx = [];
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const u = -1 + (2 * i) / n, v = -1 + (2 * j) / n, r = Math.hypot(u, v) * 0.78, an = Math.atan2(v, u); let rad, y;
        if (r < 0.56) { rad = r; y = 0.07 + 0.26 * (r / 0.56) ** 2; } else { const e = r - 0.56; rad = 0.6 + 0.12 * Math.min(e, 0.1) + 0.02 * e; y = 0.33 + 0.06 * Math.min(e / 0.1, 1) - Math.max(0, e - 0.1) * 1.3; }
        y += 0.015 * Math.sin(6 * an + 1); pos.push(rad * Math.cos(an), y, rad * Math.sin(an)); uv.push((u + 1) / 2, (v + 1) / 2);
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      bk.add(new THREE.Mesh(g, GINGHAM)); }
    [[-0.18, 0.05, -0.3], [0, -0.04, 0.05], [0.17, 0.06, 0.35]].forEach(([dx, dz, tl], k) => { const t = toast(); t.position.set(dz, 0.5, dx); t.rotation.set(tl * 0.5, HALF + 0.25 + 0.2 * k, 0.15); bk.add(t); });
    shadowed(bk);
    const pl = plate('toast'); pl.position.set(1.75, TABLE.h + 0.01, -1.75); pl.scale.setScalar(1.05); pl.rotation.y = -0.5; breakfast.add(pl); }
  // dinner: a pot in the middle and three plates
  const dinner = new THREE.Group(); K.add(dinner); out.dinner = dinner;
  { const pot = new THREE.Group(); pot.position.set(-0.4, TABLE.h, -1.5); dinner.add(pot); pot.name = 'clr-pot';
    pot.add(lathe([[0, 0], [0.62, 0], [0.7, 0.08], [0.72, 0.5], [0.66, 0.52], [0, 0.52]], mat(C.wine, { roughness: 0.4 })));
    const stew = new THREE.Mesh(new THREE.CircleGeometry(0.64, 32), mat('#c8743f', { roughness: 0.6 })); stew.rotation.x = -HALF; stew.position.y = 0.48; pot.add(stew);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 16, Math.PI), mat(C.wine)); h.position.set(s * 0.74, 0.42, 0); h.rotation.set(0, 0, s > 0 ? -HALF : HALF); pot.add(h); }
    shadowed(pot);
    for (const [x, z] of [[-2.0, -0.6], [1.9, -0.7], [0.5, -2.0]]) { const p = plate('dinner'); p.position.set(x, TABLE.h + 0.01, z); dinner.add(p); p.name = `clr-plate${x < 0 ? 'L' : z < -1.5 ? 'F' : 'R'}`; } }
  // the chairs, where the still puts them
  out.chairs = {};
  for (const [nm, [x, z, hd, sc]] of Object.entries(PLACES)) { const ch = homeChair(Math.max(sc, 0.9)); ch.position.set(x, 0, z); ch.rotation.y = hd; K.add(ch); out.chairs[nm] = ch; ch.name = `clr-chair-${nm}`; }
  return out;
}

// ================= the bench outside =================
export function buildBench(P, skyTexOf) {
  const out = {};
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(90, 44), mat('#cfe4b2', { roughness: 1 })); grass.rotation.x = -HALF; grass.position.set(2, 0.006, -6); grass.receiveShadow = true; P.add(floorFlag(grass));
  // a path: a ribbon of gravel from the front right to the back left
  { const curve = new THREE.CatmullRomCurve3([V(16, 0, 9), V(9, 0, 3.8), V(3, 0, 2.6), V(-3, 0, 1.6), V(-9, 0, -2), V(-16, 0, -9)]);
    const n = 120, w = 1.5, pos = [], idx = [];
    for (let i = 0; i <= n; i++) { const p = curve.getPoint(i / n), tg = curve.getTangent(i / n); const nx = -tg.z, nz = tg.x; pos.push(p.x + nx * w, 0.012, p.z + nz * w, p.x - nx * w, 0.012, p.z - nz * w); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const path = new THREE.Mesh(g, mat('#ecdfc6', { roughness: 1, side: THREE.DoubleSide })); path.receiveShadow = true; P.add(floorFlag(path)); }
  // the sky and the far hills: a backdrop well behind
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(110, 40), new THREE.MeshBasicMaterial({ map: skyTexOf('day') })); sky.position.set(2, 14, -24); P.add(sky); out.sky = sky;
  const hillM = mat('#b9d99a', { roughness: 1 });
  for (const [x, z, r, s] of [[-14, -20, 9, 0.35], [4, -22, 12, 0.28], [20, -19, 9, 0.33]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, HALF), hillM); h.scale.y = s; h.position.set(x, 0, z); P.add(h); }
  // two trees and a few bushes
  const tree = (x, z, s, seed) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); P.add(t);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 4.6, 16), mat('#9a7a62')); trunk.position.y = 2.3; t.add(trunk);
    const R = rng(seed); for (let i = 0; i < 10; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(1.2 + R() * 0.7, 24, 16), mat(i % 3 ? '#8fcf9a' : '#6fbf85')); l.position.set((R() - 0.5) * 3.2, 5.0 + R() * 1.8, (R() - 0.5) * 2.4); t.add(l); }
    return shadowed(t);
  };
  tree(-7.0, -5.2, 1.0, 9); tree(11.5, -8.5, 1.25, 13);
  const R = rng(17); for (const [x, z, s] of [[-4.4, -6.8, 1.1], [4.6, -9.5, 0.9], [15.5, -6, 1]]) { const b = new THREE.Group(); b.position.set(x, 0, z); P.add(b); for (const [dx, dy, dz, r] of [[0, 0.55, 0, 0.9], [-0.75, 0.4, 0.2, 0.65], [0.7, 0.42, -0.1, 0.7], [0.15, 0.9, -0.25, 0.6]]) { const l = new THREE.Mesh(new THREE.SphereGeometry(r * s * (0.9 + R() * 0.2), 20, 14), mat(R() > 0.5 ? '#86c48f' : '#74b884')); l.position.set(dx * s, dy * s, dz * s); b.add(l); } shadowed(b); }
  // the bench: wooden slats on dark iron legs, its seat at the family's seat height
  const bench = new THREE.Group(); bench.position.set(-1.6, 0, -2.4); P.add(bench); out.bench = bench;
  { const wood = mat('#ffffff', { map: woodTex('#c99a5e', '#ad7d45', [1, 1]), roughness: 0.6 }), iron = mat('#3a2f33', { roughness: 0.5, metalness: 0.3 });
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(box(5.4, 0.12, 0.5, 0.05), wood); s.position.set(0, SEAT_H - 0.08, 0.75 - i * 0.55); bench.add(s); }
    for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(box(5.4, 0.45, 0.12, 0.05), wood); s.rotation.x = -0.15; s.position.set(0, 2.15 + i * 0.6, -1.25 - i * 0.09); bench.add(s); }
    for (const x of [-2.3, 2.3]) {
      const leg = new THREE.Mesh(box(0.16, SEAT_H - 0.14, 1.9, 0.05), iron); leg.position.set(x, (SEAT_H - 0.14) / 2, -0.1); bench.add(leg);
      const back = new THREE.Mesh(box(0.14, 2.2, 0.14, 0.05), iron); back.position.set(x, SEAT_H + 1.0, -1.15); back.rotation.x = -0.15; bench.add(back);
      const arm = new THREE.Mesh(box(0.18, 0.12, 1.6, 0.05), iron); arm.position.set(x, SEAT_H + 0.75, 0.0); bench.add(arm);
    }
    shadowed(bench); }
  return out;
}
