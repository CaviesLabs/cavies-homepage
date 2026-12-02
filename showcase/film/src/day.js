// The owner's day: the sets and the moments around the work (TREATMENT.md, 2 Dec 2026).
//   O  the owner's desk: a desk, a chair, a door, a window, a wall clock, the phone, the photo, the sandwich
//   K  home: the breakfast table by a window (6:40 am, and dinner in warm evening light), the child's drawing
//   P  outside: a bench, a tree, a ball
//   Z  the end: the photo frame by the cavies, a new photo slides in
// and, at station A, the in-tray the cavies come out of (arrive) and the calendar and the post (everyday).
// The family are stand-ins (family.js). They are never on the desk; the cavies never leave it.
// Like main.js, pose(t) sets everything from t alone.
import * as THREE from 'three';
import { C, E, clamp, lerp, seg, tw, bump, rng, mat, shadowed, card, mug, plant, lamp, box } from './kit.js';
import * as T from './tex.js';
import * as T3 from './tex3.js';
import { figure, armTo, handPos, puppy, posePup, CLAY } from './family.js';

const HALF = Math.PI / 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const O = V(-60, 0, 0), K = V(-60, 0, 44), PK = V(-60, 0, 88);
export const DH = 2.6, TH = 2.3;     // the desk top and the table top
export const TRAY = V(9.0, 0, -9.0); // the in-tray at station A

// times of day, as the clocks show them
const CLOCK = { 'before-lunch': [1, 5], 'before-night': [9, 47], yes: [10, 20], 'after-lunch': [1, 5], 'after-evening': [5, 2], 'before-morning': [6, 40], 'after-morning': [6, 40], 'after-evening:2': [6, 30] };
// light for each view; the night shot keeps main.js's own
const LIGHT = {
  day: { sun: 2.05, col: '#fffaf3', hemi: 0.8, env: 0.3, dark: 0, dir: [-38, 80, 46], sky: 'day' },
  morning: { sun: 1.85, col: '#ffe4c2', hemi: 0.74, env: 0.28, dark: 0, dir: [-70, 44, 40], sky: 'morning' },
  late: { sun: 1.75, col: '#ffd6a6', hemi: 0.68, env: 0.25, dark: 0, dir: [-80, 36, 26], sky: 'late' },
  dinner: { sun: 0.8, col: '#ffb27a', hemi: 0.42, env: 0.13, dark: 0, dir: [-80, 28, 14], sky: 'dusk' },
  night: { sun: 0.4, col: '#8fa0ff', hemi: 0.15, env: 0.05, dark: 1, dir: [-38, 80, 46], sky: 'night', bloom: 0.55 },
};
const VIEW_LIGHT = { 'before-morning': 'morning', 'after-morning': 'morning', 'before-night': 'night', 'after-evening': 'late', 'after-evening:2': 'dinner' };

export function makeDay({ scene, G }) {
  const skies = {
    morning: T3.skyTex('#ffd9b0', '#fff3e2', '#cfe3b8'), day: T3.skyTex('#b9dcef', '#eef7fb', '#bfe0a6'),
    late: T3.skyTex('#ffcf98', '#fff0d8', '#cbd9a6'), dusk: T3.skyTex('#e9906a', '#ffd3a0', '#a98a86'), night: T3.skyTex('#171b36', '#343a63', '#24263f'),
  };
  const wallM = mat('#f4f2eb', { roughness: 0.95 });
  // a back wall with a window in it; the sky is a picture a little way behind
  function wallWithWindow(group, { z, x0 = -13, x1 = 13, hgt = 10.5, win }) {
    const [wx, wy, ww, wh] = win, l = wx - ww / 2, r = wx + ww / 2, b = wy - wh / 2, t = wy + wh / 2, th = 0.3;
    const part = (xa, xb, ya, yb) => { const m = new THREE.Mesh(box(xb - xa, yb - ya, th, 0.04), wallM); m.position.set((xa + xb) / 2, (ya + yb) / 2, z); group.add(m); };
    part(x0, l, 0, hgt); part(r, x1, 0, hgt); part(l, r, t, hgt); part(l, r, 0, b);
    const fm = mat(C.wine, { roughness: 0.6 });
    for (const [w, h, x, y] of [[ww + 0.3, 0.18, wx, t], [ww + 0.3, 0.18, wx, b], [0.18, wh, l, wy], [0.18, wh, r, wy], [0.09, wh, wx, wy], [ww, 0.09, wx, wy]]) { const m = new THREE.Mesh(box(w, h, 0.36, 0.03), fm); m.position.set(x, y, z + 0.05); group.add(m); }
    const sill = new THREE.Mesh(box(ww + 0.7, 0.16, 0.7, 0.04), mat(C.white)); sill.position.set(wx, b - 0.08, z + 0.35); group.add(sill);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(ww * 3, wh * 3), new THREE.MeshBasicMaterial({ map: skies.day })); sky.position.set(wx, wy, z - 2.5); group.add(sky);
    return sky;
  }
  function clock(group, at, r = 0.8) {
    const g = new THREE.Group(); g.position.copy(at); group.add(g);
    const back = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 48), mat(C.wine)); back.rotation.x = HALF; g.add(back);
    const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.98, 48), mat('#ffffff', { map: T3.clockTex(), roughness: 0.8 })); face.position.z = 0.075; g.add(face);
    const hand = (len, w) => { const p = new THREE.Group(); p.position.z = 0.1; g.add(p); const m = new THREE.Mesh(box(w, len, 0.03, w / 2), mat(C.ink)); m.position.y = len / 2 - w; p.add(m); return p; };
    const hh = hand(r * 0.5, r * 0.09), mh = hand(r * 0.78, r * 0.06);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.07, r * 0.07, 0.05, 16), mat(C.wine)); pin.rotation.x = HALF; pin.position.z = 0.14; g.add(pin);
    shadowed(g, false, true);
    g.userData.set = (h, m) => { mh.rotation.z = -(m / 60) * Math.PI * 2; hh.rotation.z = -((h % 12) + m / 60) / 12 * Math.PI * 2; };
    return g;
  }
  function photoFrame(group, at, yaw, tex) {
    const g = new THREE.Group(); g.position.copy(at); g.rotation.y = yaw; group.add(g);
    const tilt = new THREE.Group(); tilt.rotation.x = -0.14; g.add(tilt);
    const fr = card(1.3, 1.62, { d: 0.1, r: 0.06, color: C.wine }); fr.position.y = 0.82; tilt.add(fr);
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 1.3), mat('#ffffff', { map: tex, roughness: 0.6 })); ph.position.set(0, 0.82, 0.106); tilt.add(ph);
    const strut = new THREE.Mesh(box(0.12, 1.3, 0.05, 0.02), mat(C.wine)); strut.position.set(0, 0.62, -0.32); strut.rotation.x = 0.42; g.add(strut);
    shadowed(g); g.userData = { tilt, ph };
    return g;
  }
  const pileCards = (group, n, at, seed) => {
    const R = rng(seed); return Array.from({ length: n }, (_, i) => {
      const c = card(1.0, 1.4, { d: 0.02, r: 0.03, tex: T.docTex(['Invoice', 'Quote', 'Letter', 'Report', 'Fee sheet', 'To do'][i % 6], i + seed) });
      c.position.set(at.x + (R() - 0.5) * 0.3, at.y + 0.015 + i * 0.04, at.z + (R() - 0.5) * 0.3); c.rotation.set(-HALF, (R() - 0.5) * 0.7, 0, 'YXZ'); group.add(c); return c;
    });
  };
  const laptop = (group, at, yaw) => {
    // the typist sits on the local -z side; the screen is hinged at the far edge and faces them
    const g = new THREE.Group(); g.position.copy(at); g.rotation.y = yaw; group.add(g);
    const m = mat('#4a3a40', { roughness: 0.5 });
    const base = new THREE.Mesh(box(1.9, 0.08, 1.3, 0.04), m); base.position.y = 0.04; g.add(base);
    const hinge = new THREE.Group(); hinge.position.set(0, 0.08, 0.62); g.add(hinge);
    const lid = new THREE.Mesh(box(1.9, 1.28, 0.06, 0.04), m); lid.position.set(0, 0.64, 0); hinge.add(lid);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.1), new THREE.MeshStandardMaterial({ color: '#dff0ff', emissive: '#dff0ff', emissiveIntensity: 0.5 })); scr.position.set(0, 0.64, -0.035); scr.rotation.y = Math.PI; hinge.add(scr);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), mat(C.lime)); dot.position.set(0, 0.7, 0.035); hinge.add(dot);
    shadowed(g); g.userData.hinge = hinge; g.userData.screen = scr;
    return g;
  };
  const bowl = (group, at, col = C.white) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(col, { side: THREE.DoubleSide })); b.position.set(at.x, at.y + 0.4, at.z); group.add(b); const f = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), mat('#f2dca0')); f.rotation.x = -HALF; f.position.set(at.x, at.y + 0.3, at.z); group.add(f); return shadowed(b); };
  const plate = (group, at, food) => { const g = new THREE.Group(); g.position.copy(at); group.add(g); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.5, 0.08, 32), mat(C.white)); p.position.y = 0.04; g.add(p); if (food) { food.forEach(([c, x, z, r]) => { const f = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), mat(c)); f.scale.y = 0.55; f.position.set(x, 0.12, z); g.add(f); }); } return shadowed(g); };

  // ================= O: the owner's desk =================
  G.O.position.copy(O);
  const officeSky = wallWithWindow(G.O, { z: -5, win: [4.4, 5.4, 4.0, 3.4] });
  const door = new THREE.Group(); door.position.set(-6.6, 0, -4.8); G.O.add(door);
  { const d = new THREE.Mesh(box(2.8, 6.2, 0.16, 0.05), mat(C.wine, { roughness: 0.7 })); d.position.y = 3.1; door.add(d);
    for (const [y, h] of [[4.5, 2.2], [1.6, 2.2]]) { const p = new THREE.Mesh(box(2.0, h, 0.06, 0.04), mat('#7a3a49', { roughness: 0.7 })); p.position.set(0, y, 0.1); door.add(p); }
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mat('#e8d6a0', { metalness: 0.6, roughness: 0.3 })); k.position.set(1.05, 3.0, 0.2); door.add(k); shadowed(door); }
  const officeClock = clock(G.O, V(8.3, 6.4, -4.8));
  const desk = new THREE.Group(); G.O.add(desk);
  { const top = new THREE.Mesh(box(8.6, 0.24, 3.5, 0.06), mat('#f6f3ea', { roughness: 0.8 })); top.position.set(0, DH - 0.12, 0); desk.add(top);
    const front = new THREE.Mesh(box(8.2, DH - 0.5, 0.14, 0.04), mat(C.white)); front.position.set(0, (DH - 0.24) / 2 + 0.25, 1.55); desk.add(front);
    for (const s of [-1, 1]) { const side = new THREE.Mesh(box(0.16, DH - 0.24, 3.3, 0.04), mat(C.white)); side.position.set(s * 4.1, (DH - 0.24) / 2, 0); desk.add(side); }
    shadowed(desk); }
  const chair = new THREE.Group(); chair.position.set(0.2, 0, -2.7); G.O.add(chair);
  { const cm = mat(C.wine, { roughness: 0.6 });
    const seat = new THREE.Mesh(box(2.4, 0.32, 2.0, 0.1), cm); seat.position.y = 1.4; chair.add(seat);
    const back = new THREE.Mesh(box(2.4, 2.4, 0.3, 0.1), cm); back.position.set(0, 2.8, -1.05); chair.add(back);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 12), mat(C.ink)); stem.position.y = 0.7; chair.add(stem);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 24), mat(C.ink)); foot.position.y = 0.05; chair.add(foot); shadowed(chair); }
  const owner = figure({ color: CLAY.owner, glasses: true }); owner.position.set(0.2, 1.56, -2.45); G.O.add(owner);
  const lampO = lamp(); lampO.position.set(-3.5, DH, -0.9); lampO.scale.setScalar(0.75); G.O.add(lampO);
  const lampOL = new THREE.PointLight('#ffcf8a', 0, 14, 1.6); scene.add(lampOL);
  const lapO = laptop(G.O, V(-1.0, DH, -0.35), -0.52);
  const pileO = pileCards(G.O, 22, V(-2.2, DH, 0.35), 31);
  const stackO = pileCards(G.O, 12, V(-1.3, DH, 1.0), 47);
  const sandwich = new THREE.Group(); G.O.add(sandwich);
  { const bread = mat('#e9c98c'); [[0, 0.07, 0.14, bread, 0.95], [0, 0.16, 0.05, mat(C.limeDeep), 1.02], [0, 0.22, 0.08, mat('#e98a7a'), 0.9], [0, 0.32, 0.14, bread, 0.95]].forEach(([x, y, h, m, w]) => { const s = new THREE.Mesh(box(w, h, w, 0.04), m); s.position.set(x, y, 0); sandwich.add(s); }); sandwich.rotation.y = 0.5; shadowed(sandwich); }
  const phoneT = T3.phoneTex();
  const phone = new THREE.Group(); phone.position.set(1.85, DH, 1.05); phone.rotation.y = -0.12; G.O.add(phone);
  const phoneCard = card(0.86, 1.56, { d: 0.08, r: 0.13, tex: phoneT, color: '#2a2226' }); phoneCard.position.set(0, 0.74, 0); phoneCard.rotation.x = -0.42; phone.add(phoneCard);
  phoneCard.userData.face.material = new THREE.MeshStandardMaterial({ color: '#ffffff', map: phoneT, emissive: '#ffffff', emissiveMap: phoneT, emissiveIntensity: 0, roughness: 0.4 });
  { const st = new THREE.Mesh(box(0.8, 0.1, 0.6, 0.03), mat(C.ink)); st.position.set(0, 0.05, 0.1); phone.add(st); shadowed(phone); }
  const photoO = photoFrame(G.O, V(3.15, DH, 0.95), -0.22, T3.photoTex('old'));
  // the card a cavy eats at the desk after lunch: in the scene itself, since feed() works in world space
  const snack = card(1.0, 1.4, { d: 0.02, r: 0.03, tex: T.docTex('Letter', 5) }); scene.add(snack); const SNACK = V(O.x - 2.2, DH + 0.16, O.z + 0.35);
  const mugO = mug(); mugO.position.set(-3.3, DH, 1.0); G.O.add(mugO);
  const pupO = puppy(); pupO.position.set(-6.2, 0, -2.3); pupO.rotation.y = -HALF + 0.35; G.O.add(pupO);
  { const pts = [V(0.55, 1.0, 0.0), V(0.8, 0.5, 0.35), V(0.9, 0.04, 0.7), V(1.5, 0.04, 0.9), V(1.8, 0.04, 0.4), V(1.3, 0.04, 0.2)];
    const lead = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.05, 8), mat(C.wine)); lead.castShadow = true; pupO.add(lead); }
  // yes: a paper plane out of the window and back with a big green tick
  const planeG = new THREE.BufferGeometry();
  planeG.setAttribute('position', new THREE.Float32BufferAttribute([0.6, 0, 0, -0.5, 0.06, 0.42, -0.5, 0.02, 0, 0.6, 0, 0, -0.5, 0.02, 0, -0.5, 0.06, -0.42, 0.6, 0, 0, -0.5, 0.02, 0, -0.5, -0.2, 0], 3));
  planeG.computeVertexNormals();
  const plane = new THREE.Mesh(planeG, mat(C.white, { side: THREE.DoubleSide })); plane.castShadow = true; G.O.add(plane);
  const tick = new THREE.Group(); G.O.add(tick);
  { const s = new THREE.Shape(); [[-0.78, 0.08], [-0.26, -0.48], [0.82, 0.62], [0.6, 0.84], [-0.26, -0.08], [-0.56, 0.3]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 }), new THREE.MeshStandardMaterial({ color: C.limeDeep, emissive: C.limeDeep, emissiveIntensity: 0.25, roughness: 0.5 }));
    m.position.z = -0.1; tick.add(m); shadowed(tick); }

  // ================= K: home, the breakfast table =================
  G.K.position.copy(K);
  const homeSky = wallWithWindow(G.K, { z: -5.2, win: [5.4, 5.3, 4.2, 3.4] });
  const homeClock = clock(G.K, V(9.2, 6.6, -5.0), 0.7);
  const shelfPlant = plant(); shelfPlant.position.set(-8.8, 0, -3.6); shelfPlant.scale.setScalar(1.7); G.K.add(shelfPlant);
  const wallDrawing = card(1.9, 1.45, { d: 0.02, r: 0.02, tex: T3.drawingTex('house') }); wallDrawing.position.set(1.3, 6.0, -5.0); wallDrawing.rotation.z = 0.04; G.K.add(wallDrawing);
  const pinD = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), mat(C.wine)); pinD.position.set(0, 0.62, 0.05); wallDrawing.add(pinD);
  const table = new THREE.Group(); G.K.add(table);
  { const cloth = mat('#ece6d8', { roughness: 0.95 });
    const top = new THREE.Mesh(box(10.0, 0.16, 3.6, 0.06), cloth); top.position.set(0.6, TH - 0.08, 0); table.add(top);
    const skirt = new THREE.Mesh(box(10.0, 1.1, 3.6, 0.06), cloth); skirt.position.set(0.6, TH - 0.6, 0); table.add(skirt);
    for (const [x, z] of [[-4.0, 1.4], [5.2, 1.4], [-4.0, -1.4], [5.2, -1.4]]) { const l = new THREE.Mesh(box(0.22, TH - 1.1, 0.22, 0.05), mat('#c9a874')); l.position.set(x, (TH - 1.1) / 2, z); table.add(l); }
    const stripe = new THREE.Mesh(box(10.02, 0.12, 3.62, 0.02), mat(C.wine)); stripe.position.set(0.6, TH - 1.0, 0); table.add(stripe);
    shadowed(table); }
  const partner = figure({ h: 3.0, w: 2.1, color: CLAY.partner, scarf: true }); partner.position.set(-2.6, 1.3, -2.3); G.K.add(partner);
  const child = figure({ h: 1.95, w: 1.45, color: CLAY.child }); child.position.set(0.5, 1.75, -2.1); G.K.add(child);
  const ownerK = figure({ color: CLAY.owner, glasses: true }); ownerK.position.set(3.4, 1.25, -2.3); G.K.add(ownerK);
  const lapK = laptop(G.K, V(4.3, TH, -0.55), 0.5);
  const papersK = pileCards(G.K, 9, V(5.7, TH, 0.0), 61);
  const heldDrawing = card(1.8, 1.37, { d: 0.02, r: 0.02, tex: T3.drawingTex('house') }); G.K.add(heldDrawing);
  const heldDrawing2 = card(1.8, 1.37, { d: 0.02, r: 0.02, tex: T3.drawingTex('park') }); G.K.add(heldDrawing2);
  const bowls = [bowl(G.K, V(-2.6, TH, 0.2)), bowl(G.K, V(0.5, TH, 0.3))];
  const mugP = mug(); G.K.add(mugP); const mugK = mug(); G.K.add(mugK);
  const toast = plate(G.K, V(1.9, TH, 0.6), [['#e3b86f', -0.15, 0, 0.3], ['#e3b86f', 0.22, 0.1, 0.28]]);
  const dinner = [[-2.6, 0.3], [0.5, 0.35], [3.4, 0.35]].map(([x, z]) => plate(G.K, V(x, TH, z), [[C.wine, -0.2, 0, 0.22], [C.limeDeep, 0.15, 0.1, 0.2], ['#f2dca0', 0.05, -0.2, 0.2]]));
  const pendant = new THREE.Group(); pendant.position.set(0.6, 7.6, -0.4); G.K.add(pendant);
  { const shade = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.7, 36, 1, true), mat(C.wine, { side: THREE.DoubleSide, roughness: 0.5 })); pendant.add(shade);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 6, 6), mat(C.ink)); cord.position.y = 3.3; pendant.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffd58a', emissiveIntensity: 0 })); bulb.position.y = -0.3; pendant.add(bulb); pendant.userData.bulb = bulb; shadowed(pendant, false, false); }
  const pendantL = new THREE.PointLight('#ffc27a', 0, 20, 1.4); scene.add(pendantL);
  const pupK = puppy(); pupK.position.set(6.6, 0, 2.6); pupK.rotation.y = Math.PI - 0.5; G.K.add(pupK);

  // ================= P: outside, the bench and the tree =================
  G.P.position.copy(PK);
  { const grass = new THREE.Mesh(new THREE.CircleGeometry(16, 64), mat('#dcecc8', { roughness: 1 })); grass.rotation.x = -HALF; grass.position.y = 0.01; grass.receiveShadow = true; G.P.add(grass);
    const tree = new THREE.Group(); tree.position.set(-6.2, 0, -3.8); G.P.add(tree);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 4.6, 16), mat('#9a7a62')); trunk.position.y = 2.3; tree.add(trunk);
    const R = rng(9); for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(1.2 + R() * 0.7, 24, 16), mat(i % 3 ? '#8fcf9a' : '#6fbf85')); l.position.set((R() - 0.5) * 3.2, 5.0 + R() * 1.8, (R() - 0.5) * 2.4); tree.add(l); }
    shadowed(tree);
    const bench = new THREE.Group(); bench.position.set(-2.8, 0, -2.2); G.P.add(bench);
    const bm = mat(C.wine, { roughness: 0.6 });
    for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(box(4.4, 0.14, 0.42, 0.04), bm); s.position.set(0, 1.4, -0.45 + i * 0.48); bench.add(s); }
    for (let i = 0; i < 2; i++) { const s = new THREE.Mesh(box(4.4, 0.42, 0.12, 0.04), bm); s.position.set(0, 2.0 + i * 0.55, -0.72); bench.add(s); }
    for (const x of [-1.9, 1.9]) { const l = new THREE.Mesh(box(0.16, 1.4, 1.3, 0.04), mat(C.ink)); l.position.set(x, 0.7, -0.15); bench.add(l); }
    shadowed(bench); }
  const ownerP = figure({ color: CLAY.owner, glasses: true }); ownerP.position.set(-0.4, 0, -0.4); G.P.add(ownerP);
  const pupP = puppy(); G.P.add(pupP);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), mat(C.limeDeep, { roughness: 0.7 })); ball.castShadow = true; G.P.add(ball);

  // ================= A: the in-tray, the calendar, the post =================
  const tray = new THREE.Group(); tray.position.copy(TRAY); tray.rotation.y = -0.08; G.A.add(tray);
  { const wm = mat(C.white, { roughness: 0.7 });
    for (const [w, h, d, x, y, z] of [[3.6, 0.12, 2.6, 0, 0.06, 0], [3.6, 0.9, 0.12, 0, 0.45, 1.24], [3.6, 0.9, 0.12, 0, 0.45, -1.24], [0.12, 0.9, 2.6, 1.74, 0.45, 0], [0.12, 0.9, 2.6, -1.74, 0.45, 0]]) { const m = new THREE.Mesh(box(w, h, d, 0.05), wm); m.position.set(x, y, z); tray.add(m); }
    const pl = card(2.2, 0.4, { d: 0.02, r: 0.06, tex: T.plateTex('In') }); pl.position.set(0, 0.45, 1.31); tray.add(pl);
    const R = rng(21); for (let i = 0; i < 6; i++) { const c = card(1.0, 1.4, { d: 0.02, r: 0.03, tex: T.docTex(['Letter', 'Invoice', 'Quote'][i % 3], i + 9) }); c.position.set((R() - 0.5) * 1.6, 0.14 + i * 0.1, (R() - 0.5) * 0.7); c.rotation.set(-HALF, (R() - 0.5) * 0.8 + HALF, 0, 'YXZ'); tray.add(c); }
    shadowed(tray); }
  const posts = [0, 1, 2].map((i) => { const c = card(1.3, 0.85, { d: 0.03, r: 0.06, color: i === 1 ? C.manila : C.white }); G.A.add(c); const flap = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.3), mat(C.wine)); flap.position.set(0, 0.18, 0.035); c.add(flap); return c; });
  const cal = new THREE.Group(); cal.position.set(TRAY.x + 2.9, 0, TRAY.z + 0.6); cal.rotation.y = -0.35; G.A.add(cal);
  const calPages = [];
  { const legM = mat(C.wine); const a = 0.32;
    const back = new THREE.Mesh(box(1.6, 1.9, 0.06, 0.03), legM); back.position.set(0, 0.9, -0.3); back.rotation.x = a; cal.add(back);
    const front = new THREE.Mesh(box(1.6, 1.9, 0.06, 0.03), legM); front.position.set(0, 0.9, 0.3); front.rotation.x = -a; cal.add(front);
    const top = new THREE.Group(); top.position.set(0, 1.78, 0); cal.add(top); cal.userData.top = top;
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(); top.add(p); const pg = card(1.5, 1.66, { d: 0.01, r: 0.03, tex: T3.calTex(2 + i, ['Mon', 'Tue', 'Wed', 'Thu'][i]) }); pg.position.set(0, -0.86, 0.06 + 0.012 * (4 - i)); p.add(pg); p.rotation.x = -a; calPages.push(p); }
    shadowed(cal); }

  // ================= Z: the end, the photo frame by the cavies =================
  const photoZ = photoFrame(G.Z, V(66.0, 0, 29.0), 0.32, T3.photoTex('old'));
  photoZ.scale.setScalar(1.35);
  const newPhoto = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 1.3), mat('#ffffff', { map: T3.photoTex('new'), roughness: 0.6 })); photoZ.userData.tilt.add(newPhoto);

  // ================= cameras: [target x, y, z, distance, azimuth, elevation], start and end of the shot =================
  const o = (x, y, z) => [O.x + x, O.y + y, O.z + z], k = (x, y, z) => [K.x + x, K.y + y, K.z + z], p = (x, y, z) => [PK.x + x, PK.y + y, PK.z + z];
  const OFFICE = [[...o(0.4, 4.0, -1.6), 28.5, 0.08, 0.13], [...o(0.5, 3.9, -1.4), 26.8, 0.08, 0.12]];
  const HOME = [[...k(1.2, 3.6, -1.2), 26.5, -0.06, 0.13], [...k(1.2, 3.5, -1.0), 25.0, -0.06, 0.12]];
  const CAM = {
    'before-morning': HOME, 'after-morning': HOME, 'after-evening:2': HOME,
    'before-lunch': OFFICE, 'after-lunch': OFFICE, 'after-evening': OFFICE,
    'before-night': { moves: [[0, ...OFFICE[0]], [1.05, ...o(0.42, 3.98, -1.57), 28.0, 0.08, 0.13], [2.25, ...o(2.1, DH + 1.0, 0.6), 10.2, 0.1, 0.12], [3.45, ...o(2.1, DH + 1.0, 0.6), 9.6, 0.1, 0.12]] },
    yes: [[...o(3.0, 4.3, -1.8), 15.5, 0.05, 0.12], [...o(3.0, 4.3, -1.8), 14.6, 0.05, 0.12]],
    'after-lunch:2': [[...p(2.2, 2.0, -0.6), 20.5, 0.04, 0.15], [...p(2.4, 2.0, -0.6), 19.6, 0.04, 0.15]],
    arrive: [[TRAY.x - 0.4, 0.8, TRAY.z + 1.6, 14.5, 0.1, 0.36], [TRAY.x - 0.4, 0.8, TRAY.z + 1.6, 13.6, 0.1, 0.36]],
    everyday: [[TRAY.x - 0.2, 0.8, TRAY.z + 1.0, 13.4, -0.12, 0.3], [TRAY.x - 0.1, 0.8, TRAY.z + 1.0, 12.6, -0.12, 0.3]],
  };
  const SHOWN = { 'before-morning': 'K', 'after-morning': 'K', 'after-evening:2': 'K', 'before-lunch': 'O', 'before-night': 'O', yes: 'O', 'after-lunch': 'O', 'after-evening': 'O', 'after-lunch:2': 'P', arrive: 'A', everyday: 'A', end: 'Z' };

  // ================= where the cavies are in the new shots (world x, z; y: standing height) =================
  const ow = (x, z) => [O.x + x, O.z + z];
  const POSE = {
    // out of the in-tray, a somersault each, landing where 'munch' picks them up
    arrive: [0, 1, 2].map((i) => ({ arrive: { from: [TRAY.x - 0.7 + i * 0.7, TRAY.z - 0.1 + (i - 1) * 0.15], to: [[9, -6.5], [7, -6.7], [11, -6.3]][i], t0: 0.2 + [0, 0.24, 0.48][i] }, f: -HALF })),
    yes: [{ p: ow(1.7, -0.2), y: DH, f: -HALF + 0.35, pop: [1.8] }, { p: ow(2.9, -0.8), y: DH, f: -HALF, pop: [1.92] }, { p: ow(4.0, -0.1), y: DH, f: -HALF - 0.35, pop: [2.04] }],
    everyday: [{ p: [TRAY.x - 2.4, TRAY.z + 2.4], f: -HALF + 0.3, stretch: [1.2] }, { p: [TRAY.x - 0.6, TRAY.z + 2.9], f: -HALF, stretch: [1.35] }, { p: [TRAY.x + 1.3, TRAY.z + 2.4], f: -HALF - 0.3, stretch: [1.5] }],
    'after-lunch': [{ p: ow(-0.9, 0.4), y: DH, f: Math.PI - 0.1, pop: [] }, { p: ow(0.8, 0.5), y: DH, f: -HALF + 0.2, pop: [0.7] }, { p: ow(-2.8, -0.6), y: DH, f: -HALF + 0.3, pop: [1.05] }],
    'after-evening': [{ p: ow(-2.7, -0.5), y: DH, f: -HALF + 0.4, pop: [0.95] }, { p: ow(-0.4, 0.9), y: DH, f: -HALF + 0.15, pop: [1.08] }, { p: ow(0.9, 0.7), y: DH, f: -HALF - 0.2, pop: [1.21] }],
  };

  // ================= light =================
  function light(view, lt, shot) {
    if (view === 'everyday') {   // sunrise sweeps the desk: a low warm sun climbs to day
      const k = E.io(seg(lt, 0, shot.b - shot.a - 0.3)), a = { sun: 0.9, col: '#ffb070', hemi: 0.45, env: 0.16, dir: [-92, 9, 30] }, b = LIGHT.day;
      return { sun: lerp(a.sun, b.sun, k), col: new THREE.Color(a.col).lerp(new THREE.Color(b.col), k), hemi: lerp(a.hemi, b.hemi, k), env: lerp(a.env, b.env, k), dark: 0, dir: a.dir.map((v, j) => lerp(v, b.dir[j], k)) };
    }
    const L = LIGHT[VIEW_LIGHT[view] || 'day']; return { ...L, col: new THREE.Color(L.col) };
  }

  // ================= the timeline for the new sets =================
  const v = new THREE.Vector3(), camQ = new THREE.Quaternion();
  const arc = (a, b, k, lift) => v.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k) + Math.sin(k * Math.PI) * lift, lerp(a.z, b.z, k));
  const type = (fig, t, on = 1) => { armTo(fig, 0, (0.95 + 0.1 * Math.sin(t * 19)) * on, 0.05); armTo(fig, 1, (0.95 + 0.1 * Math.sin(t * 19 + 2.4)) * on, 0.05); fig.userData.body.rotation.x = 0; };
  const rest = (fig) => { armTo(fig, 0, 0.15, 0); armTo(fig, 1, 0.15, 0); };
  const hold = (obj, fig, i, yaw = 0, up = 0.25) => { handPos(fig, i, v); obj.position.set(v.x - G.K.position.x, v.y - G.K.position.y + up, v.z - G.K.position.z); obj.rotation.set(0, yaw, 0); };

  function pose(t, shot, view, ctx) {
    const lt = t - shot.a, lt2 = shot.mid !== undefined ? lt - shot.mid : lt;
    const L = light(view, lt, shot); const sky = skies[L.sky || 'day'];
    const [hh, mm] = CLOCK[view] || [9, 2];

    // ---- O: the desk ----
    if ('O'.includes(SHOWN[view] || '-')) {
      officeSky.material.map = sky; officeClock.userData.set(hh, mm);
      const s = {
        'before-lunch': { pile: 12, stack: 0, sandwich: 1, owner: 'type', pup: 1, lamp: 0 },
        'before-night': { pile: 22, stack: 12, sandwich: 1, owner: 'type', pup: 0, lamp: 1 },
        yes: { pile: 0, stack: 0, sandwich: 0, owner: null, pup: 0, lamp: 0 },
        'after-lunch': { pile: 3, stack: 0, sandwich: 0, owner: null, pup: 0, lamp: 0 },
        'after-evening': { pile: 2, stack: 0, sandwich: 0, owner: 'wave', pup: 0, lamp: lt < 0.62 ? 1 : 0 },
      }[view];
      pileO.forEach((c, i) => { c.visible = i < s.pile; }); stackO.forEach((c, i) => { c.visible = i < s.stack; });
      sandwich.visible = !!s.sandwich; const top = pileO[Math.max(0, s.pile - 1)].position; sandwich.position.set(top.x + 0.05, DH + s.pile * 0.04 + 0.03, top.z);
      pupO.visible = !!s.pup; if (s.pup) { posePup(pupO, t, { sit: 1, wag: 1 }); pupO.userData.head.rotation.y = Math.sin(t * 2.2) * 0.25; }
      owner.visible = !!s.owner;
      const close = view === 'after-evening' ? tw(lt, 0.05, 0.5) : 0;
      lapO.userData.hinge.rotation.x = lerp(0.22, -1.52, close); lapO.userData.screen.material.emissiveIntensity = close > 0.6 ? 0 : 0.5;
      if (s.owner === 'type') { owner.rotation.set(0, -0.32, 0); type(owner, t); }
      if (s.owner === 'wave') {
        owner.rotation.set(0, lerp(-0.32, 0, tw(lt, 0.4, 0.7)), 0);
        if (lt < 0.55) { armTo(owner, 0, 0.9 * (1 - seg(lt, 0.35, 0.55)), 0.05); armTo(owner, 1, 0.15, 0); }
        else { const w = seg(lt, 0.6, 0.85); armTo(owner, 0, 0.15, 0); armTo(owner, 1, 0.3 * w, (2.55 + 0.35 * Math.sin((lt - 0.6) * 15)) * w); }
      }
      const lampOn = s.lamp; lampO.userData.bulb.material.emissiveIntensity = lampOn * 4;
      lampO.updateMatrixWorld(true); lampO.userData.bulb.getWorldPosition(lampOL.position); lampOL.position.y -= 0.2;
      lampOL.intensity = lampOn * (view === 'before-night' ? 16 : 6);
      const ring = view === 'before-night' ? seg(lt, 1.0, 1.15) : 0; phoneT.set(ring);
      phoneCard.userData.face.material.emissiveIntensity = ring * 0.9; phone.position.y = DH + bump(lt, 1.0, 1.12) * 0.05 + bump(lt, 1.2, 1.32) * 0.05;
      // yes: out of the window as a paper plane, back with a tick
      plane.visible = false; tick.visible = false; phone.visible = photoO.visible = mugO.visible = view !== 'yes';
      if (view === 'yes') {
        const WIN = V(4.4, 5.4, -5.0);
        const out = seg(lt, 0.15, 0.95), back = seg(lt, 1.05, 1.7);
        if (out > 0 && out < 1) {
          plane.visible = true; const kk = E.io(out);
          const pos = (q) => (q < 0.6 ? arc(V(2.9, DH + 1.3, -0.4), WIN, q / 0.6, 0.9).clone() : arc(WIN, V(5.8, 6.8, -7.2), (q - 0.6) / 0.4, 0.2).clone());
          const a = pos(kk), b = pos(Math.min(1, kk + 0.02)); plane.position.copy(a); plane.lookAt(b.add(G.O.position)); plane.rotateY(-HALF);
          plane.scale.setScalar(lerp(2.0, 0.3, seg(kk, 0.5, 1)));
        }
        if (back > 0) {
          tick.visible = true; const kk = E.out(back);
          const a = back < 1 ? (kk < 0.4 ? arc(V(3.8, 6.2, -7.2), WIN, kk / 0.4, 0.1) : arc(WIN, V(2.9, DH + 2.1, 0.4), (kk - 0.4) / 0.6, 0.5)) : V(2.9, DH + 2.1, 0.4);
          tick.position.set(a.x, a.y + (back >= 1 ? Math.sin(t * 2) * 0.05 : 0), a.z);
          ctx.camera.getWorldQuaternion(camQ); tick.quaternion.copy(camQ);
          tick.scale.setScalar(lerp(0.25, 1.0, seg(kk, 0, 0.7)) * (1 + bump(lt, 1.7, 2.0) * 0.18));
          if (back < 1) { plane.visible = true; plane.position.set(a.x, a.y - 0.55, a.z); plane.rotation.set(0, 2.2, 0); plane.scale.setScalar(tick.scale.x * 1.2); }
        }
      }
      // after-lunch: a cavy eats what is left of the morning's post
      if (view === 'after-lunch') ctx.feed(snack, t, shot.a + 0.3, 0.75, 0, SNACK, { len: 1.4, s1: 0.5, yaw0: 0.3 }); else snack.visible = false;
    } else { lampOL.intensity = 0; snack.visible = false; }

    // ---- K: home ----
    if (SHOWN[view] === 'K') {
      homeSky.material.map = sky; homeClock.userData.set(hh, mm);
      const morning = view === 'before-morning', after = view === 'after-morning', dine = view === 'after-evening:2';
      lapK.visible = morning; papersK.forEach((c) => { c.visible = morning; });
      wallDrawing.visible = !morning;
      bowls.forEach((b) => { b.visible = !dine; }); toast.visible = !dine; dinner.forEach((d) => { d.visible = dine; });
      pupK.visible = dine; if (dine) posePup(pupK, t, { sit: 1, wag: 1.4 });
      pendant.userData.bulb.material.emissiveIntensity = dine ? 3 : 0; pendant.updateMatrixWorld(true); pendant.userData.bulb.getWorldPosition(pendantL.position); pendantL.intensity = dine ? 14 : 0;
      // the partner: a mug at breakfast, talking at dinner
      partner.rotation.set(0, dine ? 0.35 : 0.15, 0); rest(partner);
      if (!dine) { const sip = bump(lt, 0.8, 2.2); armTo(partner, 1, 0.9 + sip * 0.7, 0); mugP.visible = true; hold(mugP, partner, 1, -0.3, -0.25); }
      else { mugP.visible = false; armTo(partner, 1, 0.6 + 0.25 * Math.sin(t * 5), 0.1); armTo(partner, 0, 0.5, 0); }
      // the child: holds up a drawing
      heldDrawing.visible = morning; heldDrawing2.visible = after;
      const d = morning ? heldDrawing : after ? heldDrawing2 : null;
      if (d) {
        const up = tw(lt, 0.35, 0.8), droop = morning ? tw(lt, 2.4, 3.2) : 0;
        child.rotation.set(0, lerp(0.15, 0.6, up) - droop * 0.4, 0);
        armTo(child, 1, lerp(0.2, 2.4, up) - droop * 1.3 + Math.sin(t * 9) * 0.06 * up * (1 - droop), 0.15); armTo(child, 0, lerp(0.2, 1.2, up) * (1 - droop), 0.1);
        hold(d, child, 1, -0.45 + droop * 0.3, 0.45);
        d.rotation.x = -0.1 - droop * 0.7;
      } else { child.rotation.set(0, 0.1, 0); armTo(child, 0, 0.7 + 0.4 * Math.sin(t * 7), 0.2); armTo(child, 1, 0.9 + 0.4 * Math.sin(t * 7 + 1.5), 0.2); }
      // the owner: the laptop at breakfast; the look, after
      if (morning) { ownerK.rotation.set(0, 0.55, 0); type(ownerK, t); mugK.visible = true; mugK.position.set(2.6, TH, 0.5); mugK.rotation.set(0, 0, 0); }
      else if (after) {
        const turn = tw(lt, 0.25, 0.85); ownerK.rotation.set(0, lerp(0.2, -0.75, turn), lerp(0, 0.08, turn));
        armTo(ownerK, 0, 0.2, 0); armTo(ownerK, 1, 1.0, 0); mugK.visible = true; hold(mugK, ownerK, 1, 0.6, -0.25);
      } else { ownerK.rotation.set(0, -0.35, 0); armTo(ownerK, 0, 0.7 + 0.3 * Math.sin(t * 6 + 1), 0.1); armTo(ownerK, 1, 0.5, 0.1); mugK.visible = false; }
    } else pendantL.intensity = 0;

    // ---- P: the bench, the ball, the puppy ----
    if (SHOWN[view] === 'P') {
      const thr = seg(lt2, 0.1, 0.5);
      ownerP.rotation.set(0, 0.55, 0);
      armTo(ownerP, 1, thr < 1 ? lerp(-0.5, 2.6, E.in(thr)) : lerp(2.6, 1.2, seg(lt2, 0.5, 1.0)), 0.1); armTo(ownerP, 0, 0.3, 0.2);
      const fly = seg(lt2, 0.5, 1.3);
      if (fly <= 0) { handPos(ownerP, 1, v); ball.position.set(v.x - PK.x, v.y + 0.1, v.z - PK.z); }
      else { const a = arc(V(0.6, 3.6, -0.1), V(7.2, 0.3, 0.9), E.lin(fly), 3.4); ball.position.copy(a); if (fly >= 1) ball.position.y = 0.3 + Math.abs(Math.sin((lt2 - 1.3) * 7)) * 0.6 * Math.max(0, 1 - (lt2 - 1.3) * 2); if (fly >= 1) ball.position.x = 7.2 + (lt2 - 1.3) * 1.2; }
      const run = seg(lt2, 0.3, 1.55);
      pupP.position.set(lerp(0.9, 6.4, E.io(run)), 0, lerp(0.8, 1.1, run)); pupP.rotation.y = 0;
      posePup(pupP, t, { sit: run > 0 ? 0 : 1, run: run > 0 && run < 1 ? 1 : 0, wag: 1.5 });
    }

    // ---- A: the in-tray, the calendar, the post ----
    { const ev = view === 'everyday';
      calPages.forEach((pg, i) => { const k = ev && i < 3 ? tw(lt, 0.35 + i * 0.28, 0.6 + i * 0.28) : 0; pg.rotation.x = -0.32 - k * (Math.PI * 2 - 0.64); pg.visible = !(ev && k >= 1); });
      posts.forEach((c, i) => { const a0 = 0.85 + i * 0.22, k = ev ? tw(lt, a0, a0 + 0.42, E.in) : 1; c.visible = ev ? k > 0 : false;
        c.position.set(TRAY.x - 0.5 + i * 0.45, lerp(7.5, 1.12 + i * 0.05, k), TRAY.z + (i - 1) * 0.2); c.rotation.set(-HALF + (1 - k) * 0.9, 0.4 - i * 0.35 + (1 - k) * 1.5, 0, 'YXZ'); }); }

    // ---- Z: the end photo ----
    { const k = view === 'end' ? E.out(seg(lt, 0.4, 1.15)) : 0; newPhoto.visible = k > 0; newPhoto.position.set(0, 0.82 + (1 - k) * 1.9, 0.12); }
    return { dark: L.dark };
  }

  return { CAM, SHOWN, POSE, light, pose };
}
