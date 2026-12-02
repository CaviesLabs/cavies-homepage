// STAND-INS for the family (the owner, the partner, the child, the puppy). Plain matt clay loaves with dot eyes
// and stick arms, about three times a cavy's size: they are placeholders for the big guinea pigs being built in
// Blender (TREATMENT.md, direction A), there only to judge the story and the timing. No fur, no coat colours.
// The owner: the biggest, with glasses. The partner: a wine scarf. The child: small.
import * as THREE from 'three';
import { C, mat, shadowed } from './kit.js';

export const CLAY = { owner: '#b7a89b', partner: '#c9b4a3', child: '#d6c3b1', pup: '#9f9083', pad: '#8b7c70' };
const clay = (c) => mat(c, { roughness: 1 });

// An upright rounded loaf, bottom at y = 0, front toward +z.
const N = 2.6;
function loafGeo(w, h, d) {
  const g = new THREE.SphereGeometry(1, 64, 40); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = Math.pow(Math.abs(x) ** N + Math.abs(y) ** N + Math.abs(z) ** N, -1 / N); x *= k; y *= k; z *= k;
    const taper = 1 - 0.1 * Math.max(0, y);                      // a little narrower at the top
    p.setXYZ(i, x * w / 2 * taper, (y + 1) * h / 2, z * d / 2 * taper);
  }
  g.computeVertexNormals(); return g;
}
// where the front surface is at (x, y) of a loaf: |x/a|^N + |y'/b|^N + |z/c|^N = 1
const frontZ = (w, h, d, x, y) => { const yy = y / (h / 2) - 1, taper = 1 - 0.1 * Math.max(0, yy); const a = w / 2 * taper, c = d / 2 * taper; return c * Math.pow(Math.max(0, 1 - Math.abs(x / a) ** N - Math.abs(yy) ** N), 1 / N); };

export function figure({ h = 3.3, w = 2.2, color = CLAY.owner, glasses = false, scarf = false } = {}) {
  const d = w * 0.82;
  const g = new THREE.Group();
  const body = new THREE.Mesh(loafGeo(w, h, d), clay(color)); g.add(body);
  const ink = mat('#1a1114', { roughness: 0.35 });
  const eyeY = h * 0.74, eyeX = w * 0.17;
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(w * 0.05, 16, 12), ink); e.position.set(s * eyeX, eyeY, frontZ(w, h, d, eyeX, eyeY) - w * 0.01); g.add(e);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(w * 0.13, 20, 14), clay(color)); ear.scale.set(1, 0.55, 0.8); ear.position.set(s * w * 0.3, h * 0.97, 0); ear.rotation.z = -s * 0.5; g.add(ear);
  }
  if (glasses) {
    const gm = mat('#1a1114', { roughness: 0.3 });
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(w * 0.1, w * 0.016, 10, 28), gm); r.position.set(s * eyeX, eyeY, frontZ(w, h, d, eyeX, eyeY) + w * 0.03); g.add(r); }
    const br = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.013, w * 0.013, eyeX * 2 - w * 0.2, 8), gm); br.rotation.z = Math.PI / 2; br.position.set(0, eyeY, frontZ(w, h, d, 0, eyeY) + w * 0.03); g.add(br);
  }
  if (scarf) {
    const sc = new THREE.Mesh(new THREE.TorusGeometry(1, 0.11, 12, 48), mat(C.wine, { roughness: 0.9 })); sc.rotation.x = Math.PI / 2; sc.scale.set(w * 0.5, d * 0.5, w * 0.5); sc.position.y = h * 0.52; g.add(sc);
  }
  // arms: a pivot at each shoulder; the arm hangs down (-y) from it. arms[0] is on the -x side, arms[1] on +x.
  // rotation.x < 0 swings an arm forward (toward +z); rotation.z swings it out to its side.
  const arms = [-1, 1].map((s) => {
    const piv = new THREE.Group(); piv.position.set(s * w * 0.46, h * 0.55, d * 0.08); g.add(piv);
    const r = h * 0.065, len = h * 0.33;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), clay(color)); arm.position.y = -len / 2; piv.add(arm);
    const hand = new THREE.Object3D(); hand.position.y = -len - r * 0.6; piv.add(hand);
    piv.rotation.z = s * 0.12; piv.userData = { s, hand, r };
    return piv;
  });
  g.userData = { arms, h, w, d, body };
  return shadowed(g);
}
// Set an arm: fwd (radians, forward swing), out (radians, out to the side).
export const armTo = (fig, i, fwd = 0, out = 0) => { const a = fig.userData.arms[i]; a.rotation.set(-fwd, 0, a.userData.s * (0.12 + out)); };
export const handPos = (fig, i, v) => { fig.updateMatrixWorld(true); return fig.userData.arms[i].userData.hand.getWorldPosition(v); };

// The puppy: a clay loaf on four stubs, nose toward +x. sit: 0 standing, 1 sitting. legs: run phase.
export function puppy() {
  const g = new THREE.Group(); const m = clay(CLAY.pup);
  const rig = new THREE.Group(); g.add(rig);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), m); body.scale.set(0.85, 0.48, 0.5); body.position.y = 0.85; rig.add(body);
  const head = new THREE.Group(); head.position.set(0.8, 1.3, 0); rig.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 32, 22), m); head.add(skull);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), m); snout.scale.set(1.2, 0.8, 0.9); snout.position.set(0.38, -0.1, 0); head.add(snout);
  const ink = mat('#1a1114', { roughness: 0.35 });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), ink); nose.position.set(0.66, -0.04, 0); head.add(nose);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), ink); e.position.set(0.32, 0.14, s * 0.26); head.add(e);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), clay(CLAY.pad)); ear.scale.set(0.7, 1.2, 0.35); ear.position.set(-0.05, -0.05, s * 0.44); ear.rotation.x = s * 0.25; head.add(ear);
  }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 10, 32), mat(C.wine)); collar.position.set(0.55, 1.0, 0); collar.rotation.set(Math.PI / 2, 0.9, 0); rig.add(collar);
  const legs = [[0.5, 0.28], [0.5, -0.28], [-0.5, 0.28], [-0.5, -0.28]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, 0.62, z); rig.add(p);
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.36, 4, 10), m); l.position.y = -0.33; p.add(l); return p;
  });
  const tail = new THREE.Group(); tail.position.set(-0.78, 1.05, 0); rig.add(tail);
  const tm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.36, 4, 8), m); tm.position.y = 0.2; tail.add(tm); tail.rotation.z = 0.6;
  g.userData = { rig, legs, tail, head, collar };
  return shadowed(g);
}
export function posePup(p, t, { sit = 0, run = 0, wag = 1 } = {}) {
  const u = p.userData;
  u.rig.rotation.z = sit * 0.42; u.rig.position.y = -sit * 0.12; u.rig.position.x = sit * 0.22;
  u.legs.forEach((l, i) => { const back = i >= 2; l.rotation.z = back ? sit * -1.3 : sit * -0.42; if (run) l.rotation.z += Math.sin(t * 22 + (i % 2) * Math.PI + (back ? 1.2 : 0)) * 0.7 * run; });
  u.rig.position.y += run ? Math.abs(Math.sin(t * 22)) * 0.18 * run : 0;
  u.tail.rotation.x = Math.sin(t * 14) * 0.6 * wag;
  u.head.rotation.z = -sit * 0.3;
}

// The owner's paw and forearm, for the press. The paw is at the origin; the arm runs up +y, out of frame.
// hand: the size of the paw against the arm (pass 2: 1.5 for the presses on cards, seen from the side).
export function paw({ hand = 1 } = {}) {
  const g = new THREE.Group(); const m = clay(CLAY.owner);
  const ph = new THREE.Group(); ph.scale.setScalar(hand); ph.position.y = (hand - 1) * 0.3; g.add(ph);
  const p = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 22), m); p.scale.set(1, 0.62, 1.05); ph.add(p);
  for (let i = 0; i < 4; i++) { const toe = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), m); const a = (i - 1.5) * 0.42; toe.position.set(Math.sin(a) * 0.48, -0.06, Math.cos(a) * 0.48); ph.add(toe); }
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 7, 6, 18), m); arm.position.y = 3.8; g.add(arm);
  return shadowed(g);
}
