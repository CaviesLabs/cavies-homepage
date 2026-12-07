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

export const SCALE = { owner: 1.2, partner: 1.2, child: 0.95, rep: 1.2 };   // rep: the Cavies rep (story cut round 3), the owner's size
// Measured from family_still.py on 2 Dec 2026 (unscaled body units; see README.md).
export const BODY = {
  bottom: 0.04, top: 3.28, back: -1.01, front: 1.25, halfWidth: 1.4,      // front: the muzzle's tip; widest at the cheeks, y 2.0
  eye: [0.83, 2.37, 0.53], nose: [1.19, 2.07, 0], mouth: [1.24, 1.92, 0],
  shoulder: [0.668, 1.55, 0.7875],                                          // the shoulder's root: ring_pt(1.55, 46 deg), 0.2 in along its normal (family_lib _shoulder)
  // sets r2: family_lib.py's limit. Its arm runs from the shoulder's root to the wrist, at most ARM_MAX 1.25, and the
  // paw's middle is 0.1 past the wrist, so a paw's middle is at most 1.35 from the root (the still: 0.94 to 1.03).
  reach: 1.35,
  wrist: 0.1,                                                               // the arm ends this far short of the paw's middle
  armR: [0.31, 0.2],                                                        // the arm's radius at the shoulder and the wrist
  paw: [0.16, 0.18, 0.15],                                                  // the paw's half sizes (x, y, z)
  rest: [1.12, 1.0, 0.6],                                                   // a paw at rest on the belly (z: times the side)
  mugHold: [1.49, 1.31, 0.42],                                              // the still's paws round the owner's mug (z: times the side)
};
// The clay: a muted tint of each coat, so who is who reads in the animatic. Not the coats themselves.
export const CLAY = { owner: '#8f6a55', partner: '#c9905e', child: '#a9a3a0', pup: '#a3826a', pupCream: '#eadbc6', pad: '#e7a6b1', ink: '#1a1114',
  // the rep (story cut round 3): the coat of the Cavies mark (studio/public/brand/cavies-mark.png): teal on its right
  // side (+z, the viewer's left when it faces us), lilac on its left, a cream blaze down the middle of the face
  rep: '#3fc2b6', repLilac: '#d6a7e3', repCream: '#f4e7c9' };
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

// The rep's body: the same shape, coloured per vertex as the mark: teal (+z), lilac (-z), a soft seam between, and a
// cream blaze from the forehead down over the muzzle and chin.
let REP_GEO = null;
function repGeo() {
  if (REP_GEO) return REP_GEO;
  const g = bodyGeo().clone(), p = g.attributes.position, col = new Float32Array(p.count * 3);
  const T = new THREE.Color(CLAY.rep), Lc = new THREE.Color(CLAY.repLilac), Cr = new THREE.Color(CLAY.repCream), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    c.copy(Lc).lerp(T, Math.min(1, Math.max(0, (z + 0.06) / 0.12)));
    // the blaze: a band down the face's middle that widens over the muzzle, front only
    const front = Math.min(1, Math.max(0, (x - 0.35) / 0.25)), w = y > 2.35 ? 0.2 : 0.2 + (2.35 - y) * 0.45;
    const blaze = front * Math.min(1, Math.max(0, (w - Math.abs(z)) / 0.06)) * Math.min(1, Math.max(0, (y - 1.35) / 0.15)) * Math.min(1, Math.max(0, (3.05 - y) / 0.15));
    c.lerp(Cr, blaze); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); REP_GEO = g; return g;
}

// An arm: a tapered tube from the shoulder (local y 0) to the wrist (local y 1), scaled to length along y.
const ARM_GEO = new THREE.CylinderGeometry(BODY.armR[1], BODY.armR[0], 1, 28, 1); ARM_GEO.translate(0, 0.5, 0);
const UP = new THREE.Vector3(0, 1, 0);

// One of the three. role: 'owner' | 'partner' | 'child'.
export function figure(role) {
  const sc = SCALE[role], col = CLAY[role];
  const g = new THREE.Group(); g.name = role;
  const lean = new THREE.Group(); g.add(lean);
  const body = new THREE.Group(); body.scale.setScalar(sc); lean.add(body);
  body.add(new THREE.Mesh(role === 'rep' ? repGeo() : bodyGeo(), role === 'rep' ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }) : clay(col)));
  const ink = mat(CLAY.ink, { roughness: 0.3 });
  const eyes = [1, -1].map((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 16), ink); e.scale.set(0.55, 1.05, 0.9); e.position.set(BODY.eye[0] + 0.02, BODY.eye[1], BODY.eye[2] * s); body.add(e); return e; });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), mat('#e98fa3', { roughness: 0.6 })); nose.scale.set(0.7, 0.75, 1.2); nose.position.set(BODY.nose[0] + 0.03, BODY.nose[1], 0); body.add(nose);
  for (const s of [1, -1]) {   // the ears: soft petals high on the sides, hanging out and down
    const at = onBody(0.12, 0.8, 0.72 * s, 0.06);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), clay(role === 'rep' ? (s > 0 ? CLAY.rep : CLAY.repLilac) : col)); ear.scale.set(0.42, 0.11, 0.5);
    const piv = new THREE.Group(); piv.position.copy(at); piv.rotation.set(0.8 * s, 0.3 * s, 0); ear.position.set(0, 0, 0.36 * s); piv.add(ear); body.add(piv);
    (body.userData.ears ||= []).push([piv, s]);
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
    const tube = new THREE.Mesh(ARM_GEO, clay(role === 'rep' ? (s > 0 ? CLAY.rep : CLAY.repLilac) : col)); tube.position.copy(sh); body.add(tube);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), clay(CLAY.pad)); paw.scale.set(...BODY.paw); body.add(paw);
    return { s, sh, tube, paw, at: new THREE.Vector3(), world: new THREE.Vector3() };
  });
  g.userData = { role, sc, lean, body, eyes, arms, pose: null, family: role };
  poseFigure(g, {});
  return shadowed(g);
}
export const REST = (s) => [BODY.rest[0], BODY.rest[1], BODY.rest[2] * s];

const tmpD = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
// The reach check (sets r2): while ARM.log is an array, every paw asked to go further than BODY.reach from its
// shoulder's root is logged there ({ role, side, d: the distance asked for }). check-reach.mjs reads it.
export const ARM = { log: null };
// Pose one of the three. o: { at: [x, y, z] in its set's frame (the parent group), heading, lean (radians, + is
// forward), leanSide (radians, + tips the top to the character's right, +z), hop (world units, up), squash (y scale;
// x and z take 1/sqrt), seated, hands: [left, right] (body frame, unscaled, [x, y, z]; null: at rest), holds: [left,
// right] (what each paw holds: 'mug', 'drawing', 'ball', 'laptop', ... or null), waves: [left, right] (0 to 1: how far
// into a wave each paw is; only the wave of after-evening sets it), look (a world point or null), face
// ('happy' | 'flat' | 'tired'), blink, faceCam (0 to 1, the fur only: how far the head turns its face toward the camera,
// at most FACE_MAX from it, as family_film.py's throw does; story fur r2, the handshake, so the glasses sit on the face),
// faceAway (0 or 1, the fur only: past profile the face's parts are hidden and its fur is solid; story fur r2, the owner
// leaving in 'done') }.
export function poseFigure(fig, o) {
  const u = fig.userData;
  const { at = [0, 0, 0], heading = 0, lean = 0, leanSide = 0, hop = 0, squash = 1, seated = true, hands = [null, null], holds = [null, null], waves = [0, 0], look = null, face = 'flat', blink = false, ears = 0, eyesFollow = false, faceCam = 0, faceAway = 0, feet = null } = o;   // feet (fur r4): [[dx, lift], [dx, lift]] body units, Blender only
  // ears (story pass 2): 0 as built, 1 drooped flat against the head (the owner's slump at 9:48 PM)
  for (const [piv, s] of u.body.userData.ears || []) piv.rotation.set((0.8 + 0.75 * ears) * s, 0.3 * s * (1 - 0.5 * ears), 0);
  fig.position.set(at[0], at[1], at[2]); fig.rotation.set(0, heading, 0);
  u.lean.rotation.set(leanSide, 0, -lean);
  u.body.position.y = hop; const q = 1 / Math.sqrt(squash); u.body.scale.set(u.sc * q, u.sc * squash, u.sc * q);
  u.arms.forEach((a, i) => {
    const h = hands[i] || REST(a.s);
    tmpD.set(h[0], h[1], h[2]).sub(a.sh);
    if (ARM.log && tmpD.length() > BODY.reach + 1e-6) ARM.log.push({ role: u.role, side: i ? 'right' : 'left', d: tmpD.length() });
    const len = Math.min(tmpD.length(), BODY.reach); tmpD.normalize();
    a.at.copy(a.sh).addScaledVector(tmpD, len);                     // the paw's middle, clamped to the reach
    a.paw.position.copy(a.at); a.paw.quaternion.setFromUnitVectors(UP, tmpD);
    a.tube.quaternion.copy(tmpQ.setFromUnitVectors(UP, tmpD)); a.tube.scale.set(1, Math.max(0.05, len - BODY.wrist), 1);
  });
  const ey = blink ? 0.12 : face === 'happy' ? 0.3 : face === 'tired' ? 0.5 : 1;
  u.eyes.forEach((e) => { e.scale.y = 1.05 * ey; });
  fig.updateMatrixWorld(true);
  // eyesFollow (story pass 2, the morning look from the pile to the button): the stand-in's eyes slide a little toward
  // the look point (the state's look.at, which the fur's eyes take); off everywhere else, so nothing else changes
  u.eyes.forEach((e, i) => {
    const s = i ? -1 : 1; let dz = 0, dy = 0;
    if (eyesFollow && look) { const d = u.body.worldToLocal(look.clone()).sub(tmpD.set(BODY.eye[0], BODY.eye[1], 0)); const yaw = Math.atan2(-d.z, d.x), pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
      dz = -Math.max(-0.6, Math.min(0.6, yaw)) * 0.12; dy = Math.max(-0.5, Math.min(0.5, pitch)) * 0.12; }
    e.position.set(BODY.eye[0] + 0.02, BODY.eye[1] + dy, BODY.eye[2] * s + dz);
  });
  u.arms.forEach((a) => u.body.localToWorld(a.world.copy(a.at)));
  u.pose = { seated, heading, lean, leanSide, hop, squash, face, blink, ears, faceCam, faceAway, feet, look: look ? look.clone() : null, holds: [...holds], waves: [...waves] };
  return u.arms.map((a) => a.world);
}
// A world point in a figure's body frame (unscaled), for aiming a paw at something in the set.
export const toBody = (fig, p) => { fig.updateMatrixWorld(true); return fig.userData.body.worldToLocal(p.clone()).toArray(); };
export const handWorld = (fig, i) => fig.userData.arms[i].world;

// ---- the puppy: the Blender puppy's shape and rig in clay (sets r2) ----
// Ported from blender/family_lib.py (Puppy, its look round 1 accepted by Meow, 2 Dec 2026), read only: the same
// elements (the metaball body's balls, ellipsoids and capsules, here as plain shapes), the same bones and pivots, the
// same pose parameters in the same units (degrees). Film coordinates, nose toward +x, standing on all fours at rest.
// At scale 1 (PUP), as the accepted film-size still poses it beside the owner at 1.2: body x -0.53 to 0.59, the
// nose at x 1.05, the head's middle about (0.61, 1.20), the head's top 1.58.
// The rig: M_body = about(HIP, Rz(pitch)) * diag(1 + stretch, 1 - stretch / 2, 1 - stretch / 2); the head turns about
// NECK by Ry(turn) Rz(-nod) Rx(-tilt); each leg swings about its joint by Rz(swing) Rx(-spread * side); the tail
// about TAILB by Rz(up) Ry(wag). Then the whole puppy is set down so its lowest point is on the floor (or `lift`
// above it). posePup takes these parameters (pupRig, mixRig) and the state carries them as `rig`, ready for
// Puppy().pose(**rig).
export const PUP = 1.0;
const PUP_HIP = [-0.25, 0.46, 0], PUP_NECK = [0.4, 0.98, 0], PUP_TAILB = [-0.45, 0.74, 0];
const PUP_JOINT = { fl_R: [0.28, 0.52, 0.16], fl_L: [0.28, 0.52, -0.16], hl_R: [-0.25, 0.48, 0.18], hl_L: [-0.25, 0.48, -0.18] };
export const PUP_MOUTH = [1.0, 0.98, 0];   // the head's frame: the lips' middle, where the lead's bar sits (puppy_still.py lead())
export const PUP_BALL = [1.2, 1.08, 0];    // the head's frame: a held ball's middle (puppy_still.py, the jump)
function pupElements() {
  const E = [['body', 'ell', [0, 0.62, 0], [0.38, 0.29, 0.28]], ['body', 'ball', [0.24, 0.7, 0], 0.27], ['body', 'ball', [-0.25, 0.6, 0], 0.27],
    ['body', 'ell', [0.38, 0.92, 0], [0.17, 0.2, 0.2]],
    ['head', 'ell', [0.56, 1.22, 0], [0.37, 0.35, 0.39]], ['head', 'ell', [0.87, 1.08, 0], [0.17, 0.125, 0.16]],
    ['tail', 'cap', [[-0.45, 0.74, 0], [-0.61, 0.98, 0]], 0.065]];
  for (const s of [1, -1]) {
    const sd = s > 0 ? 'R' : 'L';
    E.push(['head', 'ball', [0.71, 1.07, 0.16 * s], 0.15],
      ['fl_' + sd, 'ball', [0.28, 0.52, 0.16 * s], 0.14], ['fl_' + sd, 'cap', [[0.29, 0.46, 0.17 * s], [0.31, 0.13, 0.17 * s]], 0.1],
      ['fl_' + sd, 'ell', [0.35, 0.075, 0.17 * s], [0.13, 0.075, 0.11]],
      ['hl_' + sd, 'ball', [-0.25, 0.48, 0.18 * s], 0.19], ['hl_' + sd, 'cap', [[-0.25, 0.42, 0.19 * s], [-0.23, 0.13, 0.19 * s]], 0.105],
      ['hl_' + sd, 'ell', [-0.18, 0.075, 0.19 * s], [0.13, 0.075, 0.11]]);
  }
  return E;
}
// family_lib.PUP_POSES, plus 'crouch' (sets r2: ready to run, low at the front, the rump and tail up)
const PUP_BASE = { pitch: 0, legs: {}, spread: {}, head: [0, 0, 0], ears: [0, 0], tail: [0, 0], lift: null, stretch: 0, mouth: 'smile', eyes: 'open' };
export const PUP_POSES = {
  stand: {},
  sit: { pitch: 38, legs: { fl_R: -38, fl_L: -38, hl_R: 44, hl_L: 44 }, spread: { hl_R: 8, hl_L: 8 }, head: [0, 30, 0], tail: [-40, 0], mouth: 'lead', eyes: 'open' },
  crouch: { pitch: -10, legs: { fl_R: 34, fl_L: 30, hl_R: -30, hl_L: -26 }, spread: { fl_R: 6, fl_L: 6 }, head: [0, -14, 0], ears: [10, 20], tail: [35, 0], stretch: 0.04, mouth: 'smile', eyes: 'open' },
  run: { pitch: -4, legs: { fl_R: 62, fl_L: 50, hl_R: -58, hl_L: -48 }, head: [0, 4, 0], ears: [70, 25], tail: [25, 0], lift: 0.22, stretch: 0.06, mouth: 'open', eyes: 'happy' },
  run2: { pitch: 6, legs: { fl_R: -38, fl_L: -28, hl_R: 40, hl_L: 30 }, head: [0, -6, 0], ears: [30, 10], tail: [15, 0], lift: 0.06, stretch: -0.05, mouth: 'open', eyes: 'happy' },
  jump: { pitch: 48, legs: { fl_R: 58, fl_L: 46, hl_R: -62, hl_L: -54 }, head: [0, 12, 0], ears: [20, 35], tail: [-30, 0], lift: 0.62, stretch: 0.05, mouth: 'open', eyes: 'open' },
};
const LEGS = ['fl_R', 'fl_L', 'hl_R', 'hl_L'];
// A full parameter set: a preset with overrides (o's keys replace the preset's).
export function pupRig(preset, o = {}) {
  const p = { ...PUP_BASE, ...PUP_POSES[preset], ...o };
  return { ...p, legs: Object.fromEntries(LEGS.map((k) => [k, (p.legs || {})[k] || 0])), spread: Object.fromEntries(LEGS.map((k) => [k, (p.spread || {})[k] || 0])), head: [...p.head], ears: [...p.ears], tail: [...p.tail] };
}
// family_lib.Puppy.gait: a run cycle, phase 0..1
export function pupGait(phase) {
  const a = 2 * Math.PI * phase, f = Math.sin(a), h = Math.sin(a + 2.4);
  return pupRig('stand', { pitch: -4 * f, legs: { fl_R: 56 * f, fl_L: 56 * Math.sin(a - 0.4), hl_R: -50 * h, hl_L: -50 * Math.sin(a + 2.0) }, head: [0, 3 * f, 0], ears: [45 + 25 * f, 15 + 10 * f], tail: [20 + 10 * f, 8 * Math.sin(2 * a)], lift: 0.06 + 0.16 * Math.max(0, f), stretch: 0.05 * f, mouth: 'open', eyes: 'happy' });
}
// Between two parameter sets: numbers blend; lift blends from where the pose rests (null counts as 0); mouth and eyes switch half way.
export function mixRig(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  const L = (x, y) => x + (y - x) * k, M = (x, y) => Object.fromEntries(LEGS.map((n) => [n, L(x[n], y[n])]));
  return { pitch: L(a.pitch, b.pitch), legs: M(a.legs, b.legs), spread: M(a.spread, b.spread), head: a.head.map((x, i) => L(x, b.head[i])), ears: a.ears.map((x, i) => L(x, b.ears[i])), tail: a.tail.map((x, i) => L(x, b.tail[i])),
    lift: a.lift === null && b.lift === null ? null : L(a.lift || 0, b.lift || 0), stretch: L(a.stretch, b.stretch), mouth: k < 0.5 ? a.mouth : b.mouth, eyes: k < 0.5 ? a.eyes : b.eyes };
}
const pivot = (parent, at) => { const a = new THREE.Group(); a.position.set(...at); parent.add(a); const b = new THREE.Group(); b.position.set(-at[0], -at[1], -at[2]); a.add(b); return [a, b]; };
export function puppy() {
  const g = new THREE.Group(); g.name = 'pup';
  const rig = new THREE.Group(); rig.scale.setScalar(PUP); g.add(rig);
  const brown = clay(CLAY.pup), cream = clay(CLAY.pupCream), earM = clay('#7d5f4c'), ink = mat(CLAY.ink, { roughness: 0.35 });
  const [bodyA, bodyB] = pivot(rig, PUP_HIP); const bodyS = new THREE.Group(); bodyB.add(bodyS);
  const [headA, head] = pivot(bodyS, PUP_NECK), [tailA, tail] = pivot(bodyS, PUP_TAILB);
  const legs = Object.fromEntries(LEGS.map((k) => { const [a, b] = pivot(bodyS, PUP_JOINT[k]); return [k, { a, b }]; }));
  const bone = { body: bodyS, head, tail, ...Object.fromEntries(LEGS.map((k) => [k, legs[k].b])) };
  const skin = [];
  const colour = (b, c) => (b === 'head' && c[0] < 0.65) || b === 'tail' ? brown : cream;   // brown head and tail, cream muzzle, body and legs
  for (const [b, kind, c, s] of pupElements()) {
    let m;
    if (kind === 'ball') { m = new THREE.Mesh(new THREE.SphereGeometry(s, 24, 16), colour(b, c)); m.position.set(...c); }
    else if (kind === 'ell') { m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), colour(b, c)); m.scale.set(...s); m.position.set(...c); }
    else { const A = new THREE.Vector3(...c[0]), B = new THREE.Vector3(...c[1]); m = new THREE.Mesh(new THREE.CapsuleGeometry(s, A.distanceTo(B), 6, 14), colour(b, c[0])); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); }
    bone[b].add(m); skin.push(m);
  }
  // the brown saddle on the back, as the Blender coat has it
  { const sd = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), brown); sd.scale.set(0.3, 0.16, 0.25); sd.position.set(-0.18, 0.84, 0); bodyS.add(sd); }
  const ears = {};
  for (const s of [1, -1]) {
    const sd = s > 0 ? 'R' : 'L', hinge = new THREE.Group(); hinge.position.set(0.5, 1.43, 0.32 * s); head.add(hinge);
    const hang = new THREE.Group(); hang.rotation.set(-0.42 * s, 0, -0.12); hinge.add(hang);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), earM); ear.scale.set(0.16, 0.29, 0.055); ear.position.set(0, -0.25, -0.02 * s); hang.add(ear);
    ears[sd] = hinge;
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), ink); e.position.set(0.79, 1.24, 0.19 * s); head.add(e);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), ink); nose.scale.set(0.8, 0.8, 1.2); nose.position.set(1.05, 1.1, 0); head.add(nose);
  const mouth = new THREE.Object3D(); mouth.position.set(...PUP_MOUTH); head.add(mouth);
  const ballAt = new THREE.Object3D(); ballAt.position.set(...PUP_BALL); head.add(ballAt);
  g.userData = { rig, bodyA, bodyS, headA, legs, tailA, ears, skin, mouth, ballAt, family: 'pup', pose: null, mouthW: new THREE.Vector3(), ballW: new THREE.Vector3() };
  posePup(g, 0, { rig: pupRig('stand') });
  return shadowed(g);
}
const D2R = Math.PI / 180, box3 = new THREE.Box3(), gW = new THREE.Vector3();
// rig: from pupRig / pupGait / mixRig. look: [yaw, pitch] of the head (radians, yaw + to its left, pitch + up), added
// to the rig's head turn and nod. wag: the tail's swing (tail[1] += 28 deg * wag * sin(14 t)). holds: 'lead', 'ball'
// or null. preset: the name the state gives. run (0..1) and phase (0..1): for the state's older fields.
// Returns the world point where a held thing sits (the lips; userData.ballW is where a held ball's middle is).
export function posePup(p, t, { rig, look = [0, 0], wag = 1, holds = null, preset = '', run = 0, phase = null } = {}) {
  const u = p.userData;
  const wagPh = t * 14;
  const r = { ...rig, head: [rig.head[0] + look[0] / D2R, rig.head[1] - look[1] / D2R, rig.head[2]], tail: [rig.tail[0], rig.tail[1] + 28 * wag * Math.sin(wagPh)] };
  u.bodyA.rotation.set(0, 0, r.pitch * D2R); u.bodyS.scale.set(1 + r.stretch, 1 - r.stretch * 0.5, 1 - r.stretch * 0.5);
  u.headA.rotation.set(-r.head[2] * D2R, r.head[0] * D2R, -r.head[1] * D2R, 'YZX');
  for (const k of LEGS) { const s = k.endsWith('R') ? 1 : -1; u.legs[k].a.rotation.set(-r.spread[k] * D2R * s, 0, r.legs[k] * D2R, 'ZYX'); }
  u.tailA.rotation.set(0, r.tail[1] * D2R, r.tail[0] * D2R, 'ZYX');
  for (const [sd, s] of [['R', 1], ['L', -1]]) u.ears[sd].rotation.set(-r.ears[1] * D2R * s, 0, -r.ears[0] * D2R, 'ZYX');
  // set down: the lowest point of the body on the floor, or lift above it (family_lib Puppy.pose)
  u.rig.position.y = 0; p.updateMatrixWorld(true);
  box3.makeEmpty(); for (const m of u.skin) box3.expandByObject(m, true);
  p.getWorldPosition(gW); const low = (box3.min.y - gW.y) / PUP;
  u.rig.position.y = (-low + (r.lift === null ? 0 : r.lift)) * PUP;
  p.updateMatrixWorld(true); u.mouth.getWorldPosition(u.mouthW); u.ballAt.getWorldPosition(u.ballW);
  const sit = preset === 'sit' ? 1 : 0;
  u.pose = { preset, rig: r, sit, run, runPhase: phase === null ? null : (phase % 1) * Math.PI * 2, wag, wagPhase: wagPh % (Math.PI * 2), look: [...look], holds };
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
