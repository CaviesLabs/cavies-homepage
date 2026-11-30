// Shared helpers and prop builders for the film. Everything is procedural: no model files.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C = {
  paper: '#f7f7f2', ground: '#eeeee7', white: '#f8f5ec', ink: '#39292d', muted: '#68615f',
  wine: '#69313e', line: '#deded5', lime: '#dcf59b', limeDeep: '#a9d63f', teal: '#43cfc3',
  lilac: '#dcaee6', lav: '#b9b2dc', cream: '#f6ecd2', manila: '#f0dba6', pink: '#f2a7b6',
  tower: '#2e2327', ginger: '#f1b77c',
};
export const SERIF = '"DM Serif Display", Georgia, serif';
export const SANS = '"Manrope Variable", "Manrope", system-ui, sans-serif';

// ---------- maths ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const E = {
  lin: (k) => k,
  io: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: (k) => 1 - Math.pow(1 - k, 3),
  out5: (k) => 1 - Math.pow(1 - k, 5),
  in: (k) => k * k * k,
  back: (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  smooth: (k) => k * k * k * (k * (k * 6 - 15) + 10),
};
// tween helper: eased 0..1 between a and b
export const tw = (t, a, b, e = E.io) => e(seg(t, a, b));
// a bump that goes 0 -> 1 -> 0 across [a, b]
export const bump = (t, a, b) => { const k = seg(t, a, b); return Math.sin(k * Math.PI); };
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s += 0x6d2b79f5; let r = Math.imul(s ^ (s >>> 15), 1 | s); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}

// ---------- materials ----------
export function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, ...o });
}
export function shadowed(obj, cast = true, receive = true) {
  obj.traverse((m) => { if (m.isMesh) { m.castShadow = cast && !m.userData.noCast; m.receiveShadow = receive; } });
  return obj;
}

// ---------- canvas textures ----------
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.redraw = (fn) => { ctx.clearRect(0, 0, w, h); (fn || draw)(ctx, w, h); tex.needsUpdate = true; };
  return tex;
}
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
export function bar(ctx, x, y, w, h, color) { ctx.fillStyle = color; rr(ctx, x, y, w, h, h / 2); ctx.fill(); }
export function txt(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
}
export function tick(ctx, cx, cy, s, color, lw) {
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(cx - s * 0.5, cy); ctx.lineTo(cx - s * 0.12, cy + s * 0.36); ctx.lineTo(cx + s * 0.52, cy - s * 0.36); ctx.stroke();
}

// ---------- geometry ----------
function rrShape(w, h, r) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
export function rrPlane(w, h, r) {
  const g = new THREE.ShapeGeometry(rrShape(w, h, r), 8);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
  return g;
}
export function slabGeo(w, h, d, r) {
  const bt = Math.min(0.02, d * 0.3);
  const g = new THREE.ExtrudeGeometry(rrShape(w - bt * 2, h - bt * 2, Math.max(0.001, r - bt)), {
    depth: Math.max(0.001, d - bt * 2), bevelEnabled: true, bevelThickness: bt, bevelSize: bt, bevelSegments: 3, curveSegments: 10,
  });
  g.translate(0, 0, bt);
  return g; // spans z 0..d, faces +z
}
export const box = (w, h, d, r = 0.06, seg = 4) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2));

// A flat card in the XY plane facing +Z, with an optional texture on its face.
export function card(w, h, o = {}) {
  const { d = 0.05, r = 0.09, color = C.white, tex = null, back = null } = o;
  const g = new THREE.Group();
  const body = new THREE.Mesh(slabGeo(w, h, d, r), mat(back || color));
  g.add(body);
  if (tex) {
    const face = new THREE.Mesh(rrPlane(w - 0.04, h - 0.04, Math.max(0.01, r - 0.02)), mat('#ffffff', { map: tex, roughness: 0.9 }));
    face.position.z = d + 0.003; face.userData.noCast = true;
    g.add(face); g.userData.face = face;
  }
  g.userData.body = body;
  return shadowed(g);
}

// ---------- cavy ----------
// A blob guinea pig, nose toward +X, standing on y = 0. Two coat colours and a cream blaze, like the studio mark.
export function cavy(coatA, coatB, o = {}) {
  const g = new THREE.Group(); const b = new THREE.Group(); g.add(b);
  const R = { x: 0.66, y: 0.47, z: 0.5 };
  const coat = canvasTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = coatA; ctx.fillRect(0, 0, w, h);
    // rear patch (u near 0 and 1 is the rump), with a soft wavy edge
    ctx.fillStyle = coatB;
    for (const [x0, dir] of [[0, 1], [w, -1]]) {
      ctx.beginPath(); ctx.moveTo(x0, 0);
      for (let y = 0; y <= h; y += 8) ctx.lineTo(x0 + dir * (w * 0.27 + Math.sin(y * 0.021 + (dir > 0 ? 0 : 2)) * w * 0.035), y);
      ctx.lineTo(x0, h); ctx.closePath(); ctx.fill();
    }
    // cream blaze down the face and around the muzzle (u = 0.5 is the nose)
    ctx.fillStyle = C.cream;
    ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.3, w * 0.03, h * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.6, w * 0.075, h * 0.17, 0, 0, Math.PI * 2); ctx.fill();
    // belly
    ctx.fillRect(0, h * 0.86, w, h * 0.14);
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), mat('#ffffff', { map: coat, roughness: 0.95 }));
  body.scale.set(R.x, R.y, R.z); body.position.y = R.y; b.add(body);
  const on = (dx, dy, dz, push = 1) => { const v = new THREE.Vector3(dx, dy, dz).normalize(); return new THREE.Vector3(v.x * R.x * push, R.y + v.y * R.y * push, v.z * R.z * push); };
  const eyes = [];
  for (const s of [1, -1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 16), mat('#1c1416', { roughness: 0.25 }));
    eye.position.copy(on(0.82, 0.3, 0.5 * s, 0.97)); b.add(eye); eyes.push(eye);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    hl.position.set(0.035, 0.03, 0.02 * s); eye.add(hl);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), mat(o.ear || C.pink, { roughness: 0.9 }));
    ear.scale.set(0.42, 0.78, 1); ear.position.copy(on(0.36, 0.86, 0.6 * s, 1.0)); ear.rotation.set(0.5 * s, 0, -0.5); b.add(ear);
    for (const fx of [0.36, -0.34]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), mat(C.cream)); foot.scale.set(1.25, 0.6, 1);
      foot.position.set(fx, 0.05, 0.27 * s); g.add(foot);
    }
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), mat(C.pink, { roughness: 0.5 }));
  nose.scale.set(0.7, 0.7, 1.25); nose.position.copy(on(1, -0.08, 0, 1.0)); b.add(nose);
  shadowed(g);
  g.userData = { b, eyes };
  return g;
}

// ---------- cursor ----------
export function cursor() {
  const g = new THREE.Group();
  const pts = [[0, 0], [0, -1.0], [0.25, -0.77], [0.43, -1.18], [0.58, -1.11], [0.4, -0.71], [0.72, -0.71]];
  const mk = (scale, depth, color, z) => {
    const s = new THREE.Shape(); pts.forEach(([x, y], i) => { const px = 0.3 + (x - 0.3) * scale, py = -0.62 + (y + 0.62) * scale; i ? s.lineTo(px, py) : s.moveTo(px, py); });
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.03, bevelSegments: 3 }), mat(color, { roughness: 0.5 }));
    m.position.z = z; return m;
  };
  g.add(mk(1.0, 0.05, C.ink, 0.03)); g.add(mk(1.2, 0.03, '#ffffff', 0));
  return shadowed(g);
}

// ---------- folder ----------
// Upright folder facing +Z, bottom at y = 0. tabX is the tab's centre offset; tabTex labels the tab.
export function folder(w, h, o = {}) {
  const { color = C.manila, tabX = -w * 0.25, tabW = w * 0.42, tabTex = null, frontTex = null, d = 0.07 } = o;
  const g = new THREE.Group();
  const m = mat(color);
  const body = new THREE.Mesh(slabGeo(w, h, d, 0.07), m); body.position.y = h / 2; g.add(body);
  const tabH = 0.3;
  const tab = new THREE.Mesh(slabGeo(tabW, tabH + 0.12, d, 0.07), m); tab.position.set(tabX, h + tabH / 2 - 0.06, 0); g.add(tab);
  if (tabTex) {
    const p = new THREE.Mesh(rrPlane(tabW - 0.06, tabH - 0.04, 0.04), mat('#ffffff', { map: tabTex })); p.position.set(tabX, h + tabH / 2 - 0.02, d + 0.004); p.userData.noCast = true; g.add(p);
  }
  if (frontTex) {
    const p = new THREE.Mesh(rrPlane(w * 0.78, h * 0.42, 0.05), mat('#ffffff', { map: frontTex })); p.position.set(0, h * 0.52, d + 0.004); p.userData.noCast = true; g.add(p); g.userData.label = p;
  }
  return shadowed(g);
}

// ---------- small set dressing ----------
export function mug() {
  const g = new THREE.Group();
  const m = mat(C.wine, { roughness: 0.4 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.62, 40), m); cup.position.y = 0.31; g.add(cup);
  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 40), mat('#4b2e22', { roughness: 0.3 })); coffee.position.y = 0.6; g.add(coffee);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 12, 28, Math.PI), m); handle.position.set(0.33, 0.32, 0); handle.rotation.z = -Math.PI / 2; g.add(handle);
  return shadowed(g);
}
export function plant() {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.6, 40), mat(C.cream)); pot.position.y = 0.3; g.add(pot);
  const r = rng(7);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, s = 0.26 + r() * 0.16;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 14), mat(i % 3 ? '#8fcf9a' : '#6fbf85'));
    leaf.position.set(Math.cos(a) * 0.26, 0.85 + r() * 0.5, Math.sin(a) * 0.26); g.add(leaf);
  }
  return shadowed(g);
}
export function lamp() {
  const g = new THREE.Group();
  const m = mat(C.wine, { roughness: 0.45 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.1, 40), m); base.position.y = 0.05; g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.5, 16), m); stem.position.y = 1.3; g.add(stem);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.2, 16), m); arm.position.set(0.5, 2.55, 0); arm.rotation.z = Math.PI / 2 - 0.25; g.add(arm);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.55, 40, 1, true), mat(C.wine, { roughness: 0.45, side: THREE.DoubleSide })); shade.position.set(1.1, 2.5, 0); g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffd58a', emissiveIntensity: 0 })); bulb.position.set(1.1, 2.3, 0); bulb.userData.noCast = true; g.add(bulb);
  shadowed(g);
  g.userData.bulb = bulb;
  return g;
}
