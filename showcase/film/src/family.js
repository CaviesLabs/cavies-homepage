// STAND-INS for the family (the owner, the partner, the child, the puppy) and the owner's pressing paw.
// Plain clay, no fur: placeholders for the Blender characters, there to judge the story, the timing and the
// staging, and to write the state the Blender worker renders from (passes.js, "The family's state" in README.md).
//
// Sized from the accepted Blender family (blender/family_still.py, round 2, read only): the body is the same shape
// (bshape below is family_still.py's, ported), the shoulders, the arm's reach, the eyes and the nose are where the
// still has them, and each character is scaled as the still scales it (grown-ups 1.2, the child 0.95). So a place, a
// heading and a hand point mean the same thing in both worlds.
//
// Frames (the same as the helpers', cavy_lib.py): film coordinates, y up. A character's own frame: x forward (the
// way its face looks), y up, z to its right. heading is the turn about y: forward = (cos h, 0, -sin h), as the cavies.
// The body's local origin is the bottom centre of the body (its lowest point is at local y 0.04); `place` is that
// origin in the world. Body measures are given unscaled (multiply by the character's scale for world units).
import * as THREE from 'three';
import { C, mat, shadowed } from './kit.js';

export const SCALE = { owner: 1.2, partner: 1.2, child: 0.95 };
// Measured from family_still.py on 2 Dec 2026 (unscaled body units; see README.md).
export const BODY = {
  bottom: 0.04, top: 3.28, back: -1.01, front: 1.25, halfWidth: 1.4,      // front: the muzzle's tip; widest at the cheeks, y 2.0
  eye: [0.83, 2.37, 0.53], nose: [1.19, 2.07, 0], mouth: [1.24, 1.92, 0],
  shoulder: [0.668, 1.55, 0.7875],                                          // ring_pt(1.55, 46 deg) moved 0.2 in
  reach: 1.12,                                                              // the most a paw's middle may be from its shoulder (the still: 0.94 to 1.03)
  wrist: 0.1,                                                               // the arm ends this far short of the paw's middle
  armR: [0.31, 0.2],                                                        // the arm's radius at the shoulder and the wrist
  paw: [0.16, 0.18, 0.15],                                                  // the paw's half sizes (x, y, z)
  rest: [1.12, 1.0, 0.6],                                                   // a paw at rest on the belly (z: times the side)
  mugHold: [1.49, 1.31, 0.42],                                              // the still's paws round the owner's mug (z: times the side)
};
// The clay: a muted tint of each coat, so who is who reads in the animatic. Not the coats themselves.
export const CLAY = { owner: '#8f6a55', partner: '#c9905e', child: '#a9a3a0', pup: '#a3826a', pupCream: '#eadbc6', pad: '#e7a6b1', ink: '#1a1114' };
const clay = (c) => mat(c, { roughness: 1 });

// ---- the body: family_still.py's bshape ----
const RX = 1.0, RY = 1.66, RZ = 1.34, CYB = 1.62;
const MUZ_Y = 1.98, MUZ_H = 0.34, MUZ_W = 0.46, MUZ_A = 0.3, CHK_Y = 1.95, CHK_A = 0.12;
function bshape(x, y, z) {
  const n = 2.4, k = Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, -1 / n);
  x *= k; y *= k; z *= k;
  const w = 1 + 0.12 * -y;
  const X0 = x * RX * w; let Y = y * RY; let Z = z * RZ * w;
  const fl = RY - 0.1; if (Y < -fl) Y = -fl + (Y + fl) * 0.2;
  const Ya = Y + CYB, front = Math.min(1, Math.max(0, X0 / RX));
  const ck = Math.exp(-((Ya - CHK_Y) ** 2) / 0.1) * Math.min(1, Math.max(0, X0 / RX + 0.5));
  Z *= 1 + CHK_A * ck;
  const r2 = ((Ya - MUZ_Y) / MUZ_H) ** 2 + (Z / MUZ_W) ** 2;
  const X = X0 + MUZ_A * Math.max(0, 1 - r2) ** 1.5 * front ** 2;
  return [X, Ya, Z];
}
let BODY_GEO = null;
function bodyGeo() {
  if (BODY_GEO) return BODY_GEO;
  const g = new THREE.SphereGeometry(1, 128, 80); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = bshape(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v[0], v[1], v[2]); }
  g.computeVertexNormals(); BODY_GEO = g; return g;
}
const onBody = (dx, dy, dz, out = 0) => { const l = Math.hypot(dx, dy, dz); const v = bshape(dx / l, dy / l, dz / l); const c = new THREE.Vector3(v[0], v[1] - CYB, v[2]); const len = c.length(); return c.multiplyScalar((len + out) / len).add(new THREE.Vector3(0, CYB, 0)); };

// An arm: a tapered tube from the shoulder (local y 0) to the wrist (local y 1), scaled to length along y.
const ARM_GEO = new THREE.CylinderGeometry(BODY.armR[1], BODY.armR[0], 1, 28, 1); ARM_GEO.translate(0, 0.5, 0);
const UP = new THREE.Vector3(0, 1, 0);

// One of the three. role: 'owner' | 'partner' | 'child'.
export function figure(role) {
  const sc = SCALE[role], col = CLAY[role];
  const g = new THREE.Group(); g.name = role;
  const lean = new THREE.Group(); g.add(lean);
  const body = new THREE.Group(); body.scale.setScalar(sc); lean.add(body);
  body.add(new THREE.Mesh(bodyGeo(), clay(col)));
  const ink = mat(CLAY.ink, { roughness: 0.3 });
  const eyes = [1, -1].map((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 16), ink); e.scale.set(0.55, 1.05, 0.9); e.position.set(BODY.eye[0] + 0.02, BODY.eye[1], BODY.eye[2] * s); body.add(e); return e; });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), mat('#e98fa3', { roughness: 0.6 })); nose.scale.set(0.7, 0.75, 1.2); nose.position.set(BODY.nose[0] + 0.03, BODY.nose[1], 0); body.add(nose);
  for (const s of [1, -1]) {   // the ears: soft petals high on the sides, hanging out and down
    const at = onBody(0.12, 0.8, 0.72 * s, 0.06);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), clay(col)); ear.scale.set(0.42, 0.11, 0.5);
    const piv = new THREE.Group(); piv.position.copy(at); piv.rotation.set(0.8 * s, 0.3 * s, 0); ear.position.set(0, 0, 0.36 * s); piv.add(ear); body.add(piv);
  }
  if (role === 'owner') {     // the glasses: two round rims in front of the eyes and a bridge
    const gold = mat('#b88c47', { roughness: 0.3, metalness: 0.7 });
    const rims = [1, -1].map((s) => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 10, 40), gold);
      r.position.set(BODY.eye[0] + 0.26, BODY.eye[1] - 0.06, BODY.eye[2] * s + 0.03 * s); r.lookAt(r.position.clone().add(new THREE.Vector3(1, 0.05, 0.32 * s))); body.add(r); return r;
    });
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, rims[0].position.distanceTo(rims[1].position) - 0.6, 8), gold); br.rotation.x = Math.PI / 2; br.position.set(BODY.eye[0] + 0.33, BODY.eye[1] - 0.02, 0); body.add(br);
  }
  if (role === 'partner') {   // the scarf: a thick wrap at the neck and a hanging end
    const sm = mat('#ebdec6', { roughness: 0.95 });
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 16, 48), sm); wrap.rotation.x = Math.PI / 2; wrap.scale.set(1.08, 1.38, 1.2); wrap.position.y = 1.5; body.add(wrap);
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 0.36), sm); end.position.set(0.95, 1.05, -0.72); end.rotation.z = 0.12; body.add(end);
  }
  if (role === 'child') {     // the bow on top
    const coral = mat('#cf5d53', { roughness: 0.9 }), top = onBody(0.42, 1.0, 0.1, 0.12);
    for (const s of [1, -1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), coral); l.scale.set(0.16, 0.22, 0.3); l.position.copy(top).add(new THREE.Vector3(0, 0, 0.27 * s)); body.add(l); }
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), coral); k.position.copy(top); body.add(k);
  }
  // the arms: arms[0] is the left (-z), arms[1] the right (+z)
  const arms = [-1, 1].map((s) => {
    const sh = new THREE.Vector3(BODY.shoulder[0], BODY.shoulder[1], BODY.shoulder[2] * s);
    const tube = new THREE.Mesh(ARM_GEO, clay(col)); tube.position.copy(sh); body.add(tube);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), clay(CLAY.pad)); paw.scale.set(...BODY.paw); body.add(paw);
    return { s, sh, tube, paw, at: new THREE.Vector3(), world: new THREE.Vector3() };
  });
  g.userData = { role, sc, lean, body, eyes, arms, pose: null, family: role };
  poseFigure(g, {});
  return shadowed(g);
}
export const REST = (s) => [BODY.rest[0], BODY.rest[1], BODY.rest[2] * s];

const tmpD = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
// Pose one of the three. o: { at: [x, y, z] in its set's frame (the parent group), heading, lean (radians, + is
// forward), hop (world units, up), squash (y scale; x and z take 1/sqrt), seated, hands: [left, right] (body frame,
// unscaled, [x, y, z]; null: at rest), holds: [left, right] (what each paw holds: 'mug', 'drawing', 'ball',
// 'laptop', ... or null), look (a world point or null), face ('happy' | 'flat' | 'tired'), blink }.
export function poseFigure(fig, o) {
  const u = fig.userData;
  const { at = [0, 0, 0], heading = 0, lean = 0, hop = 0, squash = 1, seated = true, hands = [null, null], holds = [null, null], look = null, face = 'flat', blink = false } = o;
  fig.position.set(at[0], at[1], at[2]); fig.rotation.set(0, heading, 0);
  u.lean.rotation.set(0, 0, -lean);
  u.body.position.y = hop; const q = 1 / Math.sqrt(squash); u.body.scale.set(u.sc * q, u.sc * squash, u.sc * q);
  u.arms.forEach((a, i) => {
    const h = hands[i] || REST(a.s);
    tmpD.set(h[0], h[1], h[2]).sub(a.sh); const len = Math.min(tmpD.length(), BODY.reach); tmpD.normalize();
    a.at.copy(a.sh).addScaledVector(tmpD, len);                     // the paw's middle, clamped to the reach
    a.paw.position.copy(a.at); a.paw.quaternion.setFromUnitVectors(UP, tmpD);
    a.tube.quaternion.copy(tmpQ.setFromUnitVectors(UP, tmpD)); a.tube.scale.set(1, Math.max(0.05, len - BODY.wrist), 1);
  });
  const ey = blink ? 0.12 : face === 'happy' ? 0.3 : face === 'tired' ? 0.5 : 1;
  u.eyes.forEach((e) => { e.scale.y = 1.05 * ey; });
  fig.updateMatrixWorld(true);
  u.arms.forEach((a) => u.body.localToWorld(a.world.copy(a.at)));
  u.pose = { seated, heading, lean, hop, squash, face, blink, look: look ? look.clone() : null, holds: [...holds] };
  return u.arms.map((a) => a.world);
}
// A world point in a figure's body frame (unscaled), for aiming a paw at something in the set.
export const toBody = (fig, p) => { fig.updateMatrixWorld(true); return fig.userData.body.worldToLocal(p.clone()).toArray(); };
export const handWorld = (fig, i) => fig.userData.arms[i].world;

// ---- the puppy: a clay loaf on four stubs, nose toward +x (the helpers' and the family's forward) ----
// Stand-in measures (the Blender puppy is not built yet; it should match these): standing, the head's top at 1.6
// and the nose at x 1.25; sitting, the head's top at 1.5. Body scale PUP (all numbers below are before it).
export const PUP = 0.9;
export function puppy() {
  const g = new THREE.Group(); g.name = 'pup';
  const rig = new THREE.Group(); rig.scale.setScalar(PUP); g.add(rig);
  const m = clay(CLAY.pup), cream = clay(CLAY.pupCream);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), m); body.scale.set(0.85, 0.48, 0.5); body.position.y = 0.85; rig.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), cream); belly.scale.set(0.6, 0.36, 0.42); belly.position.set(0.3, 0.72, 0); rig.add(belly);
  const head = new THREE.Group(); head.position.set(0.8, 1.3, 0); rig.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 32, 22), m); head.add(skull);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), cream); snout.scale.set(1.2, 0.8, 0.9); snout.position.set(0.38, -0.1, 0); head.add(snout);
  const ink = mat(CLAY.ink, { roughness: 0.35 });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), ink); nose.position.set(0.66, -0.04, 0); head.add(nose);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), ink); e.position.set(0.32, 0.14, s * 0.26); head.add(e);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), clay('#7d5f4c')); ear.scale.set(0.7, 1.2, 0.35); ear.position.set(-0.05, -0.05, s * 0.44); ear.rotation.x = s * 0.25; head.add(ear);
  }
  const mouth = new THREE.Object3D(); mouth.position.set(0.55, -0.24, 0); head.add(mouth);   // where a held thing sits
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 10, 32), mat(C.wine)); collar.position.set(0.55, 1.0, 0); collar.rotation.set(Math.PI / 2, 0.9, 0); rig.add(collar);
  const legs = [[0.5, 0.28], [0.5, -0.28], [-0.5, 0.28], [-0.5, -0.28]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, 0.62, z); rig.add(p);
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.36, 4, 10), m); l.position.y = -0.33; p.add(l); return p;
  });
  const tail = new THREE.Group(); tail.position.set(-0.78, 1.05, 0); rig.add(tail);
  const tm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.36, 4, 8), m); tm.position.y = 0.2; tail.add(tm); tail.rotation.z = 0.6;
  g.userData = { rig, legs, tail, head, collar, mouth, family: 'pup', pose: null, mouthW: new THREE.Vector3() };
  return shadowed(g);
}
// sit: 0 standing, 1 sitting. run: 0..1 how much it runs (the legs cycle with t). wag: the tail's swing.
// look: [yaw, pitch] of the head against the body. holds: what is in its mouth ('lead', 'ball' or null).
export function posePup(p, t, { sit = 0, run = 0, wag = 1, look = [0, 0], holds = null } = {}) {
  const u = p.userData;
  u.rig.rotation.z = sit * 0.42; u.rig.position.y = -sit * 0.12 * PUP; u.rig.position.x = sit * 0.22 * PUP;
  const phase = t * 22;
  u.legs.forEach((l, i) => { const back = i >= 2; l.rotation.z = back ? sit * -1.3 : sit * -0.42; if (run) l.rotation.z += Math.sin(phase + (i % 2) * Math.PI + (back ? 1.2 : 0)) * 0.7 * run; });
  u.rig.position.y += run ? Math.abs(Math.sin(phase)) * 0.18 * run * PUP : 0;
  const wagPh = t * 14; u.tail.rotation.x = Math.sin(wagPh) * 0.6 * wag;
  u.head.rotation.set(0, look[0], -sit * 0.3 + look[1]);
  p.updateMatrixWorld(true); u.mouth.getWorldPosition(u.mouthW);
  u.pose = { sit, run, runPhase: run ? phase % (Math.PI * 2) : null, wag, wagPhase: wagPh % (Math.PI * 2), look: [...look], holds };
  return u.mouthW;
}

// ---- the owner's pressing paw: the paw and a short forearm, nothing else ----
// The paw's middle is the group's origin; the forearm runs up +y (toward the elbow), so the paw presses with its
// end, palm facing -y, as a plush front leg does. Unit size is the Blender owner's own paw (BODY.paw and armR at the
// owner's scale, 1.2); the group's scale is that times `size`. FORE: the forearm's length in those units, enough to
// leave the frame in every press (posePaw sets it per press; the state carries it).
export const FORE = 7;
export function pressPaw() {
  const g = new THREE.Group(); g.name = 'paw';
  const u = new THREE.Group(); u.scale.setScalar(SCALE.owner); g.add(u);
  const pad = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), clay(CLAY.pad)); pad.scale.set(BODY.paw[2] * 1.15, BODY.paw[0], BODY.paw[1] * 1.1); u.add(pad);
  for (let i = 0; i < 3; i++) { const toe = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), clay(CLAY.pad)); const a = (i - 1) * 0.62; toe.position.set(Math.sin(a) * 0.13, -0.06, Math.cos(a) * 0.13); u.add(toe); }
  const g0 = new THREE.CylinderGeometry(BODY.armR[1], BODY.armR[0], 1.0, 28, 1); g0.translate(0, 0.5, 0);
  const wrist = new THREE.Mesh(g0, clay(CLAY.owner)); wrist.position.y = BODY.wrist * 0.5; u.add(wrist);
  const gf = new THREE.CylinderGeometry(BODY.armR[0], BODY.armR[0], 1, 28, 1); gf.translate(0, 0.5, 0);
  const fore = new THREE.Mesh(gf, clay(CLAY.owner)); fore.position.y = BODY.wrist * 0.5 + 1; fore.scale.y = FORE - 1; u.add(fore);
  g.userData = { family: 'paw', pose: null, fore };
  return shadowed(g);
}
// Put the paw at `at` (world), the forearm along `dir` (unit, from the paw toward the elbow). press: 0..1.
// fore: the forearm's length from the paw's middle, in the owner's paw units (world: fore * 1.2 * size).
export function posePaw(g, at, dir, size, press = 0, fore = FORE) {
  g.position.copy(at); g.quaternion.setFromUnitVectors(UP, dir);
  g.scale.set(size, size * (1 - press * 0.12), size);
  g.userData.fore.scale.y = Math.max(0.1, fore - 1 - BODY.wrist * 0.5);
  g.updateMatrixWorld(true);
  g.userData.pose = { size, press, dir: dir.clone(), fore };
}
