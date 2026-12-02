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
const FZ = V(66.0, 0, 29.0), FYAW = 0.32; // the end's photo frame and the way it faces

// times of day, as the clocks show them
const CLOCK = { 'before-lunch': [1, 5], 'before-night': [9, 47], yes: [10, 20], 'after-lunch': [1, 5], 'after-evening': [5, 2], 'before-morning': [6, 40], 'after-morning': [6, 40], 'after-dinner': [6, 30] };
// light for each view; the night shot keeps main.js's own
const LIGHT = {
  day: { sun: 2.05, col: '#fffaf3', hemi: 0.8, env: 0.3, dark: 0, dir: [-38, 80, 46], sky: 'day' },
  morning: { sun: 1.85, col: '#ffe4c2', hemi: 0.74, env: 0.28, dark: 0, dir: [-70, 44, 40], sky: 'morning' },
  // 5 pm: lower and dimmer than midday (pass 2), so the desk lamp going off reads
  late: { sun: 1.0, col: '#ffc48a', hemi: 0.4, env: 0.16, dark: 0, dir: [-80, 30, 26], sky: 'late', bloom: 0.3 },
  dinner: { sun: 0.8, col: '#ffb27a', hemi: 0.42, env: 0.13, dark: 0, dir: [-80, 28, 14], sky: 'dusk' },
  night: { sun: 0.4, col: '#8fa0ff', hemi: 0.15, env: 0.05, dark: 1, dir: [-38, 80, 46], sky: 'night', bloom: 0.55 },
};
const VIEW_LIGHT = { 'before-morning': 'morning', 'after-morning': 'morning', 'before-night': 'night', 'after-evening': 'late', 'after-dinner': 'dinner' };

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
    // the strut stays behind the frame (in pass 1 its top came through the photo as a dark dash)
    const strut = new THREE.Mesh(box(0.12, 1.3, 0.05, 0.02), mat(C.wine)); strut.position.set(0, 0.6, -0.55); strut.rotation.x = 0.3; g.add(strut);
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
  // pass 2: the window, the clock and the door keep clear of the opening caption (top left of the frame)
  const OWIN = [6.6, 5.0, 3.6, 3.2];
  const officeSky = wallWithWindow(G.O, { z: -5, win: OWIN });
  const door = new THREE.Group(); door.position.set(-6.6, 0, -4.8); G.O.add(door);
  { const d = new THREE.Mesh(box(2.6, 4.9, 0.16, 0.05), mat(C.wine, { roughness: 0.7 })); d.position.y = 2.45; door.add(d);
    for (const [y, h] of [[3.55, 1.6], [1.25, 1.7]]) { const p = new THREE.Mesh(box(1.9, h, 0.06, 0.04), mat('#7a3a49', { roughness: 0.7 })); p.position.set(0, y, 0.1); door.add(p); }
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mat('#e8d6a0', { metalness: 0.6, roughness: 0.3 })); k.position.set(0.95, 2.4, 0.2); door.add(k); shadowed(door); }
  const officeClock = clock(G.O, V(10.0, 5.7, -4.8), 0.75);
  const desk = new THREE.Group(); G.O.add(desk);
  { const top = new THREE.Mesh(box(8.6, 0.24, 3.5, 0.06), mat('#f6f3ea', { roughness: 0.8 })); top.position.set(0, DH - 0.12, 0); desk.add(top);
    const front = new THREE.Mesh(box(8.2, DH - 0.5, 0.14, 0.04), mat(C.white)); front.position.set(0, (DH - 0.24) / 2 + 0.25, 1.55); desk.add(front);
    for (const s of [-1, 1]) { const side = new THREE.Mesh(box(0.16, DH - 0.24, 3.3, 0.04), mat(C.white)); side.position.set(s * 4.1, (DH - 0.24) / 2, 0); desk.add(side); }
    shadowed(desk); }
  const chair = new THREE.Group(); chair.position.set(0.2, 0, -2.7); G.O.add(chair);
  { const cm = mat(C.wine, { roughness: 0.6 });
    const seat = new THREE.Mesh(box(2.4, 0.32, 2.0, 0.1), cm); seat.position.y = 1.4; chair.add(seat);
    const back = new THREE.Mesh(box(2.4, 3.0, 0.3, 0.1), cm); back.position.set(0, 3.1, -1.05); chair.add(back);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 12), mat(C.ink)); stem.position.y = 0.7; chair.add(stem);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 24), mat(C.ink)); foot.position.y = 0.05; chair.add(foot); shadowed(chair); }
  const owner = figure({ color: CLAY.owner, glasses: true }); owner.position.set(0.2, 1.56, -2.45); G.O.add(owner);
  const lampO = lamp(); lampO.position.set(-3.1, DH, -1.0); lampO.scale.setScalar(0.75); G.O.add(lampO);
  const lampOL = new THREE.PointLight('#ffcf8a', 0, 14, 1.6); scene.add(lampOL);
  const lapO = laptop(G.O, V(-1.0, DH, -0.35), -0.52);
  const pileO = pileCards(G.O, 22, V(-2.2, DH, 0.35), 31);
  const stackO = pileCards(G.O, 12, V(-1.3, DH, 1.0), 47);
  // the sandwich on a plate, on top of the pile; pass 2 makes it about twice the size, with the filling showing
  const sandwich = new THREE.Group(); G.O.add(sandwich);
  { const bread = mat('#e9c98c'), crust = mat('#c99a5a');
    const plt = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.85, 0.08, 40), mat(C.white)); plt.position.y = 0.04; sandwich.add(plt);
    const half = (x, yaw) => { const g = new THREE.Group(); g.position.set(x, 0.08, 0); g.rotation.y = yaw; sandwich.add(g);
      [[0.06, 0.16, crust, 0.82], [0.17, 0.08, mat(C.limeDeep), 0.9], [0.26, 0.1, mat('#e98a7a'), 0.8], [0.33, 0.06, mat('#f6d27a'), 0.84], [0.44, 0.16, crust, 0.82]].forEach(([y, h, m, w]) => { const sl = new THREE.Mesh(box(w, h, w * 0.62, 0.05), m); sl.position.y = y; g.add(sl); });
      return g; };
    half(-0.42, 0.25); half(0.42, -0.2); sandwich.rotation.y = 0.2; sandwich.scale.setScalar(1.25); shadowed(sandwich); }
  const phoneT = T3.phoneTex();
  const phone = new THREE.Group(); phone.position.set(1.85, DH, 1.05); phone.rotation.y = -0.12; G.O.add(phone);
  const phoneCard = card(0.86, 1.56, { d: 0.08, r: 0.13, tex: phoneT, color: '#2a2226' }); phoneCard.position.set(0, 0.74, 0); phoneCard.rotation.x = -0.42; phone.add(phoneCard);
  phoneCard.userData.face.material = new THREE.MeshStandardMaterial({ color: '#ffffff', map: phoneT, emissive: '#ffffff', emissiveMap: phoneT, emissiveIntensity: 0, roughness: 0.4 });
  { const st = new THREE.Mesh(box(0.8, 0.1, 0.6, 0.03), mat(C.ink)); st.position.set(0, 0.05, 0.1); phone.add(st); shadowed(phone); }
  // pass 2: the frame is half as big again and turned to the camera, so it is seen the first time
  const photoO = photoFrame(G.O, V(3.3, DH, 0.85), 0.04, T3.photoTex('old')); photoO.scale.setScalar(1.5);
  // the card a cavy eats at the desk after lunch: in the scene itself, since feed() works in world space
  const snack = card(1.0, 1.4, { d: 0.02, r: 0.03, tex: T.docTex('Letter', 5) }); scene.add(snack); const SNACK = V(O.x - 2.2, DH + 0.16, O.z + 0.35);
  const mugO = mug(); mugO.position.set(-3.5, DH, 1.0); G.O.add(mugO);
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
  const homeSky = wallWithWindow(G.K, { z: -5.2, win: [7.0, 4.9, 3.8, 3.2] });
  const homeClock = clock(G.K, V(10.4, 5.9, -5.0), 0.7);
  const shelfPlant = plant(); shelfPlant.position.set(-8.8, 0, -3.6); shelfPlant.scale.setScalar(1.7); G.K.add(shelfPlant);
  const wallDrawing = card(2.6, 1.95, { d: 0.02, r: 0.02, tex: T3.drawingTex('house') }); wallDrawing.position.set(2.4, 5.6, -5.0); wallDrawing.rotation.z = 0.04; G.K.add(wallDrawing);
  const pinD = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat(C.wine)); pinD.position.set(0, 0.86, 0.05); wallDrawing.add(pinD);
  const table = new THREE.Group(); G.K.add(table);
  { const cloth = mat('#ece6d8', { roughness: 0.95 });
    const top = new THREE.Mesh(box(10.0, 0.16, 3.6, 0.06), cloth); top.position.set(0.6, TH - 0.08, 0); table.add(top);
    const skirt = new THREE.Mesh(box(10.0, 1.1, 3.6, 0.06), cloth); skirt.position.set(0.6, TH - 0.6, 0); table.add(skirt);
    for (const [x, z] of [[-4.0, 1.4], [5.2, 1.4], [-4.0, -1.4], [5.2, -1.4]]) { const l = new THREE.Mesh(box(0.22, TH - 1.1, 0.22, 0.05), mat('#c9a874')); l.position.set(x, (TH - 1.1) / 2, z); table.add(l); }
    const stripe = new THREE.Mesh(box(10.02, 0.12, 3.62, 0.02), mat(C.wine)); stripe.position.set(0.6, TH - 1.0, 0); table.add(stripe);
    shadowed(table); }
  const partner = figure({ h: 3.0, w: 2.1, color: CLAY.partner, scarf: true }); partner.position.set(-2.6, 1.3, -2.3); G.K.add(partner);
  const child = figure({ h: 1.95, w: 1.45, color: CLAY.child }); child.position.set(0.3, 1.75, -2.1); G.K.add(child);
  const ownerK = figure({ color: CLAY.owner, glasses: true }); ownerK.position.set(3.95, 1.25, -2.3); G.K.add(ownerK);
  const lapK = laptop(G.K, V(4.85, TH, -0.55), 0.47);
  const papersK = pileCards(G.K, 9, V(6.0, TH, 0.1), 61);
  // pass 2: the held drawings are a third bigger
  const heldDrawing = card(2.4, 1.8, { d: 0.02, r: 0.02, tex: T3.drawingTex('house') }); G.K.add(heldDrawing);
  const heldDrawing2 = card(2.4, 1.8, { d: 0.02, r: 0.02, tex: T3.drawingTex('park') }); G.K.add(heldDrawing2);
  const bowls = [bowl(G.K, V(-2.6, TH, 0.2)), bowl(G.K, V(0.3, TH, 0.3))];
  const mugP = mug(); G.K.add(mugP); const mugK = mug(); G.K.add(mugK);
  const toast = plate(G.K, V(2.1, TH, 0.6), [['#e3b86f', -0.15, 0, 0.3], ['#e3b86f', 0.22, 0.1, 0.28]]);
  const dinner = [[-2.6, 0.3], [0.3, 0.35], [3.95, 0.35]].map(([x, z]) => plate(G.K, V(x, TH, z), [[C.wine, -0.2, 0, 0.22], [C.limeDeep, 0.15, 0.1, 0.2], ['#f2dca0', 0.05, -0.2, 0.2]]));
  const pendant = new THREE.Group(); pendant.position.set(0.6, 8.3, -0.4); G.K.add(pendant);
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
  const photoZ = photoFrame(G.Z, FZ, FYAW, T3.photoTex('old'));
  photoZ.scale.setScalar(1.35);
  const newPhoto = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 1.3), mat('#ffffff', { map: T3.photoTex('new'), roughness: 0.6 })); photoZ.userData.tilt.add(newPhoto);

  // ================= cameras: [target x, y, z, distance, azimuth, elevation], start and end of the shot =================
  const o = (x, y, z) => [O.x + x, O.y + y, O.z + z], k = (x, y, z) => [K.x + x, K.y + y, K.z + z], p = (x, y, z) => [PK.x + x, PK.y + y, PK.z + z];
  const OFFICE = [[...o(0.4, 4.0, -1.6), 28.5, 0.08, 0.13], [...o(0.5, 3.9, -1.4), 26.8, 0.08, 0.12]];
  const HOME = [[...k(1.2, 3.6, -1.2), 26.5, -0.06, 0.13], [...k(1.2, 3.5, -1.0), 25.0, -0.06, 0.12]];
  // the end opens close on the frame (pass 2): square on to the photo, a very slow push, nothing fast
  const CAM = {
    end: [[FZ.x, 1.1, FZ.z, 7.9, FYAW, 0.13], [FZ.x, 1.1, FZ.z, 7.5, FYAW, 0.13]],
    'before-morning': HOME, 'after-morning': HOME, 'after-dinner': HOME,
    'before-lunch': OFFICE, 'after-lunch': OFFICE, 'after-evening': OFFICE,
    'before-night': { moves: [[0, ...OFFICE[0]], [1.05, ...o(0.42, 3.98, -1.57), 28.0, 0.08, 0.13], [2.25, ...o(2.1, DH + 1.0, 0.6), 10.2, 0.1, 0.12], [3.45, ...o(2.1, DH + 1.0, 0.6), 9.6, 0.1, 0.12]] },
    // yes (pass 2): the window and the desk's empty right end; no laptop, chair or clock in the frame
    yes: [[...o(5.4, 3.8, -1.8), 16.2, 0.02, 0.1], [...o(5.4, 3.8, -1.8), 15.5, 0.02, 0.1]],
    'after-lunch:2': [[...p(3.1, 2.0, -0.4), 21.5, 0.04, 0.15], [...p(3.2, 2.0, -0.4), 20.8, 0.04, 0.15]],
    arrive: [[TRAY.x - 0.4, 0.8, TRAY.z + 1.6, 14.5, 0.1, 0.36], [TRAY.x - 0.4, 0.8, TRAY.z + 1.6, 13.6, 0.1, 0.36]],
    everyday: [[TRAY.x - 0.2, 0.8, TRAY.z + 1.0, 13.4, -0.12, 0.3], [TRAY.x - 0.1, 0.8, TRAY.z + 1.0, 12.6, -0.12, 0.3]],
  };
  const SHOWN = { 'before-morning': 'K', 'after-morning': 'K', 'after-dinner': 'K', 'before-lunch': 'O', 'before-night': 'O', yes: 'O', 'after-lunch': 'O', 'after-evening': 'O', 'after-lunch:2': 'P', arrive: 'A', everyday: 'A', end: 'Z', 'end:2': 'Z' };

  // ================= where the cavies are in the new shots (world x, z; y: standing height) =================
  const ow = (x, z) => [O.x + x, O.z + z];
  const POSE = {
    // up from behind the in-tray (pass 2: not through the papers in it), a somersault each over the tray, landing
    // where 'munch' picks them up
    arrive: [0, 1, 2].map((i) => ({ arrive: { from: [TRAY.x - 0.9 + i * 0.9, TRAY.z - 1.95 + (i - 1) * 0.1], to: [[9, -6.5], [7, -6.7], [11, -6.3]][i], t0: 0.2 + [0, 0.24, 0.48][i] }, f: -HALF })),
    yes: [{ p: ow(1.6, -0.3), y: DH, f: -HALF + 0.35, pop: [1.8] }, { p: ow(2.7, -0.9), y: DH, f: -HALF, pop: [1.92] }, { p: ow(3.7, -0.2), y: DH, f: -HALF - 0.35, pop: [2.04] }],
    everyday: [{ p: [TRAY.x - 2.4, TRAY.z + 2.4], f: -HALF + 0.3, stretch: [1.2] }, { p: [TRAY.x - 0.6, TRAY.z + 2.9], f: -HALF, stretch: [1.35] }, { p: [TRAY.x + 1.3, TRAY.z + 2.4], f: -HALF - 0.3, stretch: [1.5] }],
    // after-lunch (pass 2): all three at the left end with the last of the post; nothing between the camera and the chair
    'after-lunch': [{ p: ow(-3.6, 0.9), y: DH, f: -0.35, pop: [] }, { p: ow(-2.5, 1.2), y: DH, f: -HALF + 0.5, pop: [0.55] }, { p: ow(-3.7, -0.3), y: DH, f: -HALF + 0.2, pop: [0.8] }],
    // after-evening (pass 2): at the front left, under the lamp, clear of the owner's face and the laptop; they wave back
    'after-evening': [{ p: ow(-2.7, 1.05), y: DH, f: -0.55, pop: [1.6] }, { p: ow(-3.7, 0.75), y: DH, f: -0.45, pop: [1.72] }, { p: ow(-3.25, -0.05), y: DH, f: -0.35, pop: [1.84] }],
  };

  // ================= light =================
  function light(view, lt, shot) {
    if (view === 'everyday') {   // sunrise sweeps the desk: a low red-orange sun with long shadows climbs to day (pass 2: stronger)
      const k = E.io(seg(lt, 0.1, shot.b - shot.a - 0.2)), a = { sun: 1.0, col: '#ff8a3c', hemi: 0.42, env: 0.1, dir: [-96, 6, 34] }, b = LIGHT.day;
      return { sun: lerp(a.sun, b.sun, k), col: new THREE.Color(a.col).lerp(new THREE.Color(b.col), k), hemi: lerp(a.hemi, b.hemi, k), env: lerp(a.env, b.env, k), dark: 0, dir: a.dir.map((v, j) => lerp(v, b.dir[j], k)), bloom: 0.25 * (1 - k), hemiCol: new THREE.Color('#ffb98a').lerp(new THREE.Color('#ffffff'), k) };
    }
    const L = LIGHT[VIEW_LIGHT[view] || 'day']; return { ...L, col: new THREE.Color(L.col) };
  }

  // ================= the timeline for the new sets =================
  const v = new THREE.Vector3(), camQ = new THREE.Quaternion();
  const arc = (a, b, k, lift) => v.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k) + Math.sin(k * Math.PI) * lift, lerp(a.z, b.z, k));
  const type = (fig, t, on = 1) => { armTo(fig, 0, (0.95 + 0.1 * Math.sin(t * 19)) * on, 0.05); armTo(fig, 1, (0.95 + 0.1 * Math.sin(t * 19 + 2.4)) * on, 0.05); fig.userData.body.rotation.x = 0; };
  const rest = (fig) => { armTo(fig, 0, 0.15, 0); armTo(fig, 1, 0.15, 0); };
  const hold = (obj, fig, i, yaw = 0, up = 0.25) => { handPos(fig, i, v); obj.position.set(v.x - G.K.position.x, v.y - G.K.position.y + up, v.z - G.K.position.z); obj.rotation.set(0, yaw, 0); };
  const WIN = V(OWIN[0], OWIN[1], -5.0);

  function pose(t, shot, view, ctx) {
    const lt = t - shot.a, lt2 = shot.mid !== undefined ? lt - shot.mid : lt;
    const L = light(view, lt, shot); const sky = skies[L.sky || 'day'];
    const [hh, mm] = CLOCK[view] || [9, 2];

    // ---- O: the desk ----
    if ('O'.includes(SHOWN[view] || '-')) {
      officeSky.material.map = sky; officeClock.userData.set(hh, mm);
      const s = {
        'before-lunch': { pile: 12, stack: 0, sandwich: 1, owner: 'type', pup: 1, lamp: 0, phone: 1 },
        'before-night': { pile: 22, stack: 12, sandwich: 1, owner: 'type', pup: 0, lamp: 1, phone: 1 },
        yes: { pile: 0, stack: 0, sandwich: 0, owner: null, pup: 0, lamp: 0, phone: 0 },
        'after-lunch': { pile: 3, stack: 0, sandwich: 0, owner: null, pup: 0, lamp: 0, phone: 0 },
        'after-evening': { pile: 0, stack: 0, sandwich: 0, owner: 'leave', pup: 0, lamp: lt < 1.12 ? 1 : 0, phone: 0 },
      }[view];
      pileO.forEach((c, i) => { c.visible = i < s.pile; }); stackO.forEach((c, i) => { c.visible = i < s.stack; });
      sandwich.visible = !!s.sandwich; const top = pileO[Math.max(0, s.pile - 1)].position; sandwich.position.set(top.x + 0.05, DH + s.pile * 0.04 + 0.03, top.z);
      pupO.visible = !!s.pup; if (s.pup) { posePup(pupO, t, { sit: 1, wag: 1 }); pupO.userData.head.rotation.y = Math.sin(t * 2.2) * 0.25; }
      owner.visible = !!s.owner;
      // yes: the whole picture is the window, the plane and the tick (pass 2)
      chair.visible = lapO.visible = officeClock.visible = view !== 'yes';
      phone.visible = !!s.phone; photoO.visible = mugO.visible = view !== 'yes';
      mugO.position.set(view === 'after-evening' ? 1.6 : -3.5, DH, view === 'after-evening' ? 0.9 : 1.0);
      // the chair: in place under the owner; after lunch, pushed back and turned, plainly empty
      if (view === 'after-lunch') { chair.position.set(0.5, 0, -2.95); chair.rotation.y = 0.42; } else { chair.position.set(0.2, 0, -2.7); chair.rotation.y = 0; }
      const close = view === 'after-evening' ? tw(lt, 0.3, 0.8) : view === 'after-lunch' ? 1 : 0;
      lapO.userData.hinge.rotation.x = lerp(0.22, -1.52, close); lapO.userData.screen.material.emissiveIntensity = close > 0.6 ? 0 : 0.5;
      owner.position.set(0.2, 1.56, -2.45);
      if (s.owner === 'type') { owner.rotation.set(0, -0.32, 0); type(owner, t); }
      if (s.owner === 'leave') {
        // 5:02 (pass 2, 2.87 s): the left paw shuts the laptop (0.3 to 0.8), reaches up to the lamp (off at 1.12),
        // the owner turns to the cavies (front left) and waves (1.3 to 2.1), then gets up and goes left, out of the chair
        const turn = tw(lt, 1.15, 1.45), go = tw(lt, 2.05, 2.87, E.in);
        owner.rotation.set(0, lerp(lerp(-0.25, -0.55, turn), -1.1, tw(lt, 2.0, 2.4)), 0);
        owner.position.set(lerp(0.2, -2.3, go), 1.56 + tw(lt, 2.0, 2.3) * 0.75 + Math.abs(Math.sin(go * Math.PI * 3)) * 0.12 * go, -2.45 - go * 0.2);
        if (lt < 0.85) { const r = bump(lt, 0.2, 0.9); armTo(owner, 0, 0.3 + r * 1.1, 0.05 + r * 0.15); armTo(owner, 1, 0.2, 0); }
        else if (lt < 1.3) { const r = bump(lt, 0.85, 1.3); armTo(owner, 0, 0.4 + r * 1.6, 0.25 + r * 0.55); armTo(owner, 1, 0.2, 0); }
        else if (lt < 2.15) { const w = seg(lt, 1.3, 1.5) * (1 - seg(lt, 1.95, 2.15)); armTo(owner, 1, 0.15, 0); armTo(owner, 0, 0.45 * w, (2.0 + 0.4 * Math.sin((lt - 1.3) * 13)) * w); }
        else { armTo(owner, 0, 0.2 + 0.25 * Math.sin(lt * 9), 0.1); armTo(owner, 1, 0.2 - 0.25 * Math.sin(lt * 9), 0.1); }
      }
      const lampOn = s.lamp; lampO.userData.bulb.material.emissiveIntensity = lampOn * (view === 'after-evening' ? 7 : 4);
      lampO.updateMatrixWorld(true); lampO.userData.bulb.getWorldPosition(lampOL.position); lampOL.position.y -= 0.2;
      lampOL.intensity = lampOn * (view === 'before-night' ? 16 : 22);
      const ring = view === 'before-night' ? seg(lt, 1.0, 1.15) : 0; phoneT.set(ring);
      phoneCard.userData.face.material.emissiveIntensity = ring * 0.9; phone.position.y = DH + bump(lt, 1.0, 1.12) * 0.05 + bump(lt, 1.2, 1.32) * 0.05;
      // yes: out of the window as a paper plane, back with a tick (pass 2: the plane twice as big)
      plane.visible = false; tick.visible = false;
      if (view === 'yes') {
        const out = seg(lt, 0.15, 1.0), back = seg(lt, 1.1, 1.75);
        if (out > 0 && out < 1) {
          plane.visible = true; const kk = E.io(out);
          const pos = (q) => (q < 0.6 ? arc(V(2.7, DH + 1.4, -0.4), WIN, q / 0.6, 1.0).clone() : arc(WIN, V(OWIN[0] + 1.4, 6.4, -7.2), (q - 0.6) / 0.4, 0.2).clone());
          const a = pos(kk), b = pos(Math.min(1, kk + 0.02)); plane.position.copy(a); plane.lookAt(b.add(G.O.position)); plane.rotateY(-HALF);
          plane.scale.setScalar(lerp(3.4, 0.6, seg(kk, 0.45, 1)));
        }
        if (back > 0) {
          tick.visible = true; const kk = E.out(back);
          const land = V(4.9, DH + 2.0, -0.2);
          const a = back < 1 ? (kk < 0.4 ? arc(V(OWIN[0] + 1.0, 6.0, -7.2), WIN, kk / 0.4, 0.1) : arc(WIN, land, (kk - 0.4) / 0.6, 0.5)) : land;
          tick.position.set(a.x, a.y + (back >= 1 ? Math.sin(t * 2) * 0.05 : 0), a.z);
          ctx.camera.getWorldQuaternion(camQ); tick.quaternion.copy(camQ);
          tick.scale.setScalar(lerp(0.3, 1.25, seg(kk, 0, 0.7)) * (1 + bump(lt, 1.75, 2.05) * 0.18));
          if (back < 1) { plane.visible = true; plane.position.set(a.x, a.y - 0.65, a.z); plane.rotation.set(0, 2.2, 0); plane.scale.setScalar(tick.scale.x * 2.0); }
        }
      }
      // after-lunch: a cavy eats what is left of the morning's post
      if (view === 'after-lunch') ctx.feed(snack, t, shot.a + 0.15, 0.7, 0, SNACK, { len: 1.4, s1: 0.5, yaw0: 0.3 }); else snack.visible = false;
    } else { lampOL.intensity = 0; snack.visible = false; }

    // ---- K: home ----
    if (SHOWN[view] === 'K') {
      homeSky.material.map = sky; homeClock.userData.set(hh, mm);
      const morning = view === 'before-morning', after = view === 'after-morning', dine = view === 'after-dinner';
      lapK.visible = morning; papersK.forEach((c) => { c.visible = morning; });
      wallDrawing.visible = !morning;
      bowls.forEach((b) => { b.visible = !dine; }); toast.visible = !dine; dinner.forEach((d) => { d.visible = dine; });
      pupK.visible = dine; if (dine) { posePup(pupK, t, { sit: 1, wag: 1.4 }); pupK.userData.head.rotation.y = 0.35 + Math.sin(t * 2.4) * 0.2; }
      pendant.userData.bulb.material.emissiveIntensity = dine ? 3 : 0; pendant.updateMatrixWorld(true); pendant.userData.bulb.getWorldPosition(pendantL.position); pendantL.intensity = dine ? 16 : 0;
      // the partner: a mug at breakfast, eating and talking at dinner
      partner.rotation.set(0, dine ? 0.35 : 0.15, 0); rest(partner);
      if (!dine) { const sip = bump(lt, 0.8, 2.2); armTo(partner, 1, 0.9 + sip * 0.7, 0); mugP.visible = true; hold(mugP, partner, 1, -0.3, -0.25); }
      else { mugP.visible = false; armTo(partner, 1, 0.6 + 0.25 * Math.sin(t * 5), 0.1); armTo(partner, 0, 0.9 + 0.5 * bump(lt, 0.9, 1.6), 0.05); }
      // the child: holds up a drawing
      heldDrawing.visible = morning; heldDrawing2.visible = after;
      child.userData.body.rotation.x = 0;
      if (morning) {
        // before (pass 2, 3.57 s): up toward the owner (0.3 to 0.75), held up, a little hop for a look (1.1, 1.75);
        // the owner never turns; the drawing sinks (2.3 to 3.3) and the child turns away
        const up = tw(lt, 0.3, 0.75), droop = tw(lt, 2.3, 3.3), hop = bump(lt, 1.1, 1.45) + bump(lt, 1.75, 2.1);
        child.position.y = 1.75 + hop * 0.22 * (1 - droop);
        child.rotation.set(0, lerp(0.1, 0.65, up) - droop * 0.75, 0);
        armTo(child, 1, lerp(0.2, 2.45, up) - droop * 1.7 + Math.sin(t * 9) * 0.05 * up * (1 - droop), 0.15); armTo(child, 0, lerp(0.2, 1.1, up) * (1 - droop), 0.1);
        hold(heldDrawing, child, 1, 0.3 - droop * 0.2, 0.55 - droop * 0.2);
        heldDrawing.rotation.x = -0.08 - droop * 0.9;
      } else if (after) {
        // after: the child holds the new drawing out toward the owner, low enough that the owner's face is clear
        const up = tw(lt, 0.2, 0.6);
        child.position.y = 1.75; child.rotation.set(0, lerp(0.1, 0.7, up), 0);
        armTo(child, 1, lerp(0.2, 1.9, up) + Math.sin(t * 7) * 0.04 * up, 0.25); armTo(child, 0, lerp(0.2, 0.9, up), 0.1);
        hold(heldDrawing2, child, 1, 0.35, 0.35);
        heldDrawing2.rotation.x = -0.05;
      } else { child.position.y = 1.75; child.rotation.set(0, 0.25, 0); armTo(child, 0, 0.7 + 0.5 * bump(lt % 1.1, 0.1, 0.7), 0.15); armTo(child, 1, 0.9 + 0.5 * bump((lt + 0.5) % 1.1, 0.1, 0.7), 0.15); }
      // the owner: eyes on the laptop at breakfast; turned to the drawing, after; at dinner, eating with them
      if (morning) { ownerK.rotation.set(0, 0.62, 0); type(ownerK, t); mugK.visible = true; mugK.position.set(2.9, TH, 0.55); mugK.rotation.set(0, 0, 0); }
      else if (after) {
        const turn = tw(lt, 0.3, 0.85); ownerK.rotation.set(0, lerp(0.2, -0.85, turn), lerp(0, 0.1, turn));
        armTo(ownerK, 0, lerp(0.2, 0.9, turn), 0.1); armTo(ownerK, 1, 1.0, 0); mugK.visible = true; hold(mugK, ownerK, 1, 0.6, -0.25);
      } else { ownerK.rotation.set(0, -0.4, 0); armTo(ownerK, 0, 0.7 + 0.6 * bump((lt + 0.3) % 1.3, 0.1, 0.8), 0.1); armTo(ownerK, 1, 0.5, 0.1); mugK.visible = false; }
    } else pendantL.intensity = 0;

    // ---- P: the bench, the ball, the puppy (pass 2: slowed so the throw and the run read) ----
    if (SHOWN[view] === 'P') {
      ownerP.rotation.set(0, 0.55, 0);
      const wind = tw(lt2, 0.15, 0.55), thr = tw(lt2, 0.55, 0.8, E.in), after = seg(lt2, 0.8, 1.4);
      armTo(ownerP, 1, after > 0 ? lerp(2.7, 1.3, after) : lerp(lerp(0.3, -0.7, wind), 2.7, thr), 0.1); armTo(ownerP, 0, 0.3, 0.2);
      const fly = seg(lt2, 0.8, 1.95), bounce = lt2 - 1.95;
      if (fly <= 0) { handPos(ownerP, 1, v); ball.position.set(v.x - PK.x, v.y + 0.1, v.z - PK.z); }
      else if (fly < 1) ball.position.copy(arc(V(0.6, 3.8, -0.1), V(7.4, 0.3, 0.9), fly, 3.6));
      else ball.position.set(7.4 + bounce * 0.9, 0.3 + Math.abs(Math.sin(bounce * 6)) * 0.55 * Math.max(0, 1 - bounce * 1.6), 0.9);
      const run = seg(lt2, 0.6, 2.4);
      pupP.position.set(lerp(0.9, 7.0, E.io(run)), 0, lerp(0.8, 1.6, run)); pupP.rotation.y = run >= 1 ? 0.25 : 0;
      posePup(pupP, t, { sit: run > 0 ? 0 : 1, run: run > 0 && run < 1 ? 1 : 0, wag: 1.5 });
      pupP.userData.head.rotation.z = run > 0 ? 0 : 0.35;   // sitting, it looks up at the ball
    }

    // ---- A: the in-tray, the calendar, the post (hidden in the wide shot, pass 2) ----
    { const ev = view === 'everyday';
      tray.visible = cal.visible = view !== 'wide';
      calPages.forEach((pg, i) => { const k = ev && i < 3 ? tw(lt, 0.35 + i * 0.28, 0.6 + i * 0.28) : 0; pg.rotation.x = -0.32 - k * (Math.PI * 2 - 0.64); pg.visible = !(ev && k >= 1); });
      posts.forEach((c, i) => { const a0 = 0.85 + i * 0.22, k = ev ? tw(lt, a0, a0 + 0.42, E.in) : 1; c.visible = ev ? k > 0 : false;
        c.position.set(TRAY.x - 0.5 + i * 0.45, lerp(7.5, 1.12 + i * 0.05, k), TRAY.z + (i - 1) * 0.2); c.rotation.set(-HALF + (1 - k) * 0.9, 0.4 - i * 0.35 + (1 - k) * 1.5, 0, 'YXZ'); }); }

    // ---- Z: the end photo: close on the frame, the new photo slides down into it and settles (pass 2) ----
    { const k = view === 'end' ? E.out(seg(lt, 0.25, 1.3)) : view === 'end:2' ? 1 : 0, settle = view === 'end' ? bump(lt, 1.3, 1.6) : 0;
      newPhoto.visible = k > 0; newPhoto.position.set(0, 0.82 + (1 - k) * 1.7 - settle * 0.03, 0.12); }
    return { dark: L.dark };
  }

  return { CAM, SHOWN, POSE, light, pose };
}
