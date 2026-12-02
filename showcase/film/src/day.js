// The owner's day: the sets and the moments around the work (TREATMENT.md, 2 Dec 2026).
//   O  the owner's office: a desk, a chair, a door, a window, a wall clock, the lamp, the phone, the photo, the sandwich
//   K  home: the breakfast table of the accepted still (6:40 am, and dinner in warm evening light), the child's drawing
//   P  outside: a bench, a path, two trees, the sky, the ball
//   Z  the end: the photo frame by the cavies, a new photo slides in
// and, at station A, the in-tray the cavies come out of (arrive) and the calendar and the post (everyday).
// The sets are built in sets.js (the real sets, 3 Dec 2026). The family are stand-ins (family.js), posed by their
// hand points; everything they hold is a three.js prop placed at those points. They are never on the desk; the
// cavies never leave it. Like main.js, pose(t) sets everything from t alone.
import * as THREE from 'three';
import { C, E, clamp, lerp, seg, tw, bump, rng, mat, shadowed, card, mug, plant, box } from './kit.js';
import * as T from './tex.js';
import * as T3 from './tex3.js';
import { figure, poseFigure, toBody, puppy, posePup, REST, BODY, SCALE } from './family.js';
import { buildHome, buildBench, ceramicMug, bowl, laptop, tableLamp, PLACES, seatY, TABLE } from './sets.js';

const HALF = Math.PI / 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const O = V(-60, 0, 0), K = V(-60, 0, 44), PK = V(-60, 0, 88);
export const DH = 2.6, TH = TABLE.h;  // the desk top and the table top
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
  function wallWithWindow(group, { z, x0 = -13, x1 = 13, hgt = 10.5, win, col }) {
    const [wx, wy, ww, wh] = win, l = wx - ww / 2, r = wx + ww / 2, b = wy - wh / 2, t = wy + wh / 2, th = 0.3;
    const wm = col ? mat(col, { roughness: 0.95 }) : wallM;
    const part = (xa, xb, ya, yb) => { const m = new THREE.Mesh(box(xb - xa, yb - ya, th, 0.04), wm); m.position.set((xa + xb) / 2, (ya + yb) / 2, z); m.receiveShadow = true; group.add(m); };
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
  // a world point into a set group's frame (the groups are only moved, never turned)
  const wv = new THREE.Vector3(), bq = new THREE.Quaternion(), yq = new THREE.Quaternion(), YAX = new THREE.Vector3(0, 1, 0), XAX = new THREE.Vector3(1, 0, 0);
  const putWorld = (obj, w) => { obj.position.copy(w).sub(obj.parent.getWorldPosition(wv)); };
  // a held prop: its middle at the mid point of the two paws plus off (body frame, unscaled), turned with the body
  // (heading and lean) and then by yaw and tilt in the body frame; scaled to the holder unless fixed.
  function holdBoth(obj, fig, hands, off, yaw = 0, tilt = 0, scaleToHolder = true) {
    const b = fig.userData.body;
    // the paws as posed (poseFigure clamps them to the reach and keeps them in arms[].at), or the given points
    const a0 = hands ? V(...hands[0]) : fig.userData.arms[0].at, a1 = hands ? V(...hands[1]) : fig.userData.arms[1].at;
    const m = V((a0.x + a1.x) / 2 + off[0], (a0.y + a1.y) / 2 + off[1], (a0.z + a1.z) / 2 + off[2]);
    b.localToWorld(m); putWorld(obj, m);
    fig.userData.lean.getWorldQuaternion(bq);
    obj.quaternion.copy(bq).multiply(yq.setFromAxisAngle(YAX, yaw)).multiply(new THREE.Quaternion().setFromAxisAngle(XAX, tilt));
    if (scaleToHolder) obj.scale.setScalar(fig.userData.sc);
  }
  const both = (x, y, z) => [[x, y, -z], [x, y, z]];             // left and right paw, mirrored

  // ================= O: the owner's office =================
  G.O.position.copy(O);
  // pass 2: the window, the clock and the door keep clear of the opening caption (top left of the frame); sets r1:
  // the clock goes above the window, inside the frame of the lunch shots (it was half out at x 10)
  const OWIN = [6.6, 5.0, 3.6, 3.2];
  const officeSky = wallWithWindow(G.O, { z: -5, win: OWIN, hgt: 11 });
  const door = new THREE.Group(); door.position.set(-6.6, 0, -4.8); G.O.add(door);
  { const d = new THREE.Mesh(box(2.6, 4.9, 0.16, 0.05), mat(C.wine, { roughness: 0.7 })); d.position.y = 2.45; door.add(d);
    for (const [y, h] of [[3.55, 1.6], [1.25, 1.7]]) { const p = new THREE.Mesh(box(1.9, h, 0.06, 0.04), mat('#7a3a49', { roughness: 0.7 })); p.position.set(0, y, 0.1); door.add(p); }
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mat('#e8d6a0', { metalness: 0.6, roughness: 0.3 })); k.position.set(0.95, 2.4, 0.2); door.add(k); shadowed(door); }
  const officeClock = clock(G.O, V(OWIN[0], 7.75, -4.8), 0.68);
  const desk = new THREE.Group(); G.O.add(desk);
  { const top = new THREE.Mesh(box(8.6, 0.24, 3.5, 0.06), mat('#f6f3ea', { roughness: 0.8 })); top.position.set(0, DH - 0.12, 0); desk.add(top);
    const front = new THREE.Mesh(box(8.2, DH - 0.5, 0.14, 0.04), mat(C.white)); front.position.set(0, (DH - 0.24) / 2 + 0.25, 1.55); desk.add(front);
    for (const s of [-1, 1]) { const side = new THREE.Mesh(box(0.16, DH - 0.24, 3.3, 0.04), mat(C.white)); side.position.set(s * 4.1, (DH - 0.24) / 2, 0); desk.add(side); }
    for (const y of [0.75, 1.55]) { const dr = new THREE.Mesh(box(2.2, 0.06, 0.04, 0.02), mat('#e4ddcd')); dr.position.set(2.6, y, 1.63); desk.add(dr); const k = new THREE.Mesh(box(0.5, 0.1, 0.08, 0.04), mat(C.wine)); k.position.set(2.6, y + 0.32, 1.66); desk.add(k); }
    shadowed(desk); }
  // the office chair, pushed back far enough that the owner's big body clears the desk
  const CHAIR_O = V(0.2, 0, -2.95);
  const chair = new THREE.Group(); chair.position.copy(CHAIR_O); G.O.add(chair);
  { const cm = mat(C.wine, { roughness: 0.6 });
    const seat = new THREE.Mesh(box(2.6, 0.32, 2.3, 0.12), cm); seat.position.y = 1.4; chair.add(seat);
    const back = new THREE.Mesh(box(2.5, 3.0, 0.3, 0.12), cm); back.position.set(0, 3.15, -1.42); chair.add(back);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 12), mat(C.ink)); stem.position.y = 0.7; chair.add(stem);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 24), mat(C.ink)); foot.position.y = 0.05; chair.add(foot); shadowed(chair); }
  const owner = figure('owner'); G.O.add(owner);
  const OWNER_O = [CHAIR_O.x, 1.56 + 0.06, CHAIR_O.z + 0.1];
  const lampO = tableLamp(); lampO.position.set(-1.6, DH, -1.35); lampO.scale.setScalar(0.85); G.O.add(lampO);
  const lampOL = new THREE.PointLight('#ffcf8a', 0, 14, 1.6); scene.add(lampOL);
  const lapO = laptop(); lapO.position.set(0.15, DH, -1.0); G.O.add(lapO);
  const pileO = pileCards(G.O, 22, V(-2.6, DH, 0.45), 31);
  const stackO = pileCards(G.O, 12, V(-3.3, DH, 1.15), 47);
  // the sandwich on a plate, on top of the pile; pass 2 makes it about twice the size, with the filling showing
  const sandwich = new THREE.Group(); G.O.add(sandwich);
  { const crust = mat('#c99a5a');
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
  const snack = card(1.0, 1.4, { d: 0.02, r: 0.03, tex: T.docTex('Letter', 5) }); scene.add(snack); const SNACK = V(O.x - 2.4, DH + 0.16, O.z + 0.45);
  const mugO = mug(); mugO.position.set(-3.6, DH, -0.6); G.O.add(mugO);
  const pupO = puppy(); pupO.position.set(-6.0, 0, -2.3); pupO.rotation.y = -HALF + 0.35; G.O.add(pupO);
  // the lead, a prop: from the puppy's mouth down to a loop on the floor (rebuilt each frame, so it follows the head)
  const leadM = mat(C.wine); const lead = new THREE.Mesh(new THREE.BufferGeometry(), leadM); lead.castShadow = true; G.O.add(lead);
  function setLead(mouthW) {
    const m = mouthW.clone().sub(G.O.position);
    const pts = [m, V(m.x + 0.12, m.y - 0.5, m.z + 0.12), V(m.x + 0.3, 0.05, m.z + 0.45), V(m.x + 1.0, 0.05, m.z + 0.7), V(m.x + 1.35, 0.05, m.z + 0.25), V(m.x + 0.85, 0.05, m.z + 0.05)];
    lead.geometry.dispose(); lead.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.05, 8);
  }
  // yes: a paper plane out of the window and back with a big green tick
  const planeG = new THREE.BufferGeometry();
  planeG.setAttribute('position', new THREE.Float32BufferAttribute([0.6, 0, 0, -0.5, 0.06, 0.42, -0.5, 0.02, 0, 0.6, 0, 0, -0.5, 0.02, 0, -0.5, 0.06, -0.42, 0.6, 0, 0, -0.5, 0.02, 0, -0.5, -0.2, 0], 3));
  planeG.computeVertexNormals();
  const plane = new THREE.Mesh(planeG, mat(C.white, { side: THREE.DoubleSide })); plane.castShadow = true; G.O.add(plane);
  const tick = new THREE.Group(); G.O.add(tick);
  { const s = new THREE.Shape(); [[-0.78, 0.08], [-0.26, -0.48], [0.82, 0.62], [0.6, 0.84], [-0.26, -0.08], [-0.56, 0.3]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 }), new THREE.MeshStandardMaterial({ color: C.limeDeep, emissive: C.limeDeep, emissiveIntensity: 0.25, roughness: 0.5 }));
    m.position.z = -0.1; tick.add(m); shadowed(tick); }

  // ================= K: home, the breakfast table of the accepted still =================
  G.K.position.copy(K);
  const home = buildHome(G.K);
  const HWIN = [6.4, 5.2, 3.6, 3.0];
  const homeSky = wallWithWindow(G.K, { z: -5.6, x0: -15, x1: 15, hgt: 14, win: HWIN, col: '#f3eee4' });
  const homeClock = clock(G.K, V(HWIN[0], 7.75, -5.4), 0.62);
  const shelfPlant = plant(); shelfPlant.position.set(-10.2, 0, -4.4); shelfPlant.scale.setScalar(1.7); G.K.add(shelfPlant);
  const wallDrawing = card(2.2, 1.65, { d: 0.02, r: 0.02, tex: T3.drawingTex('house') }); wallDrawing.position.set(1.7, 6.7, -5.4); wallDrawing.rotation.z = 0.04; G.K.add(wallDrawing);
  const pinD = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat(C.wine)); pinD.position.set(0, 0.74, 0.05); wallDrawing.add(pinD);
  const fam = { owner: figure('owner'), partner: figure('partner'), child: figure('child') };
  for (const f of Object.values(fam)) G.K.add(f);
  const ownerK = fam.owner, partner = fam.partner, child = fam.child;
  const atPlace = (nm) => { const [x, z, hd, sc] = PLACES[nm]; return { at: [x, seatY(sc), z], heading: hd }; };
  const lapK = laptop(0.8); G.K.add(lapK);                          // on the owner's lap at breakfast
  const papersK = pileCards(G.K, 9, V(-2.2, TH, -0.25), 61);
  const mugOwnerK = ceramicMug(); G.K.add(mugOwnerK); const mugPartnerK = ceramicMug(); G.K.add(mugPartnerK);
  const heldDrawing = card(2.0, 1.5, { d: 0.02, r: 0.02, tex: T3.drawingTex('house') }); G.K.add(heldDrawing);
  const heldDrawing2 = card(2.0, 1.5, { d: 0.02, r: 0.02, tex: T3.drawingTex('park') }); G.K.add(heldDrawing2);
  const bowls = { owner: bowl(), partner: bowl(), child: bowl() }; for (const b of Object.values(bowls)) G.K.add(b);
  const pendant = new THREE.Group(); pendant.position.set(0.0, 8.1, -0.8); G.K.add(pendant);
  { const shade = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.7, 36, 1, true), mat(C.wine, { side: THREE.DoubleSide, roughness: 0.5 })); pendant.add(shade);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 6, 6), mat(C.ink)); cord.position.y = 3.3; pendant.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffd58a', emissiveIntensity: 0 })); bulb.position.y = -0.3; pendant.add(bulb); pendant.userData.bulb = bulb; shadowed(pendant, false, false); }
  const pendantL = new THREE.PointLight('#ffc27a', 0, 22, 1.4); scene.add(pendantL);
  const pupK = puppy(); pupK.position.set(5.6, 0, 1.2); pupK.rotation.y = Math.PI - 0.15; G.K.add(pupK);   // front right: the caption is at the bottom left

  // ================= P: outside, the bench =================
  G.P.position.copy(PK);
  const bench = buildBench(G.P, (k) => skies[k]);
  const ownerP = figure('owner'); G.P.add(ownerP);
  const OWNER_P = [bench.bench.position.x + 0.3, seatY(SCALE.owner), bench.bench.position.z - 0.15];
  const pupP = puppy(); G.P.add(pupP);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16), mat(C.limeDeep, { roughness: 0.7 })); ball.castShadow = true; G.P.add(ball);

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
  // home (sets r1): looking down at the table as the still does, but less steeply (0.3 rad, the still's is 30 degrees)
  // so the wall behind keeps clear room for the opening caption at the top left
  const HOME = [[...k(0.3, 3.75, -1.4), 28.6, 0.0, 0.37], [...k(0.3, 3.75, -1.3), 27.4, 0.0, 0.36]];
  // the end opens close on the frame (pass 2): square on to the photo, a very slow push, nothing fast
  const CAM = {
    end: [[FZ.x, 1.1, FZ.z, 7.9, FYAW, 0.13], [FZ.x, 1.1, FZ.z, 7.5, FYAW, 0.13]],
    'before-morning': HOME, 'after-morning': HOME, 'after-dinner': HOME,
    'before-lunch': OFFICE, 'after-lunch': OFFICE, 'after-evening': OFFICE,
    'before-night': { moves: [[0, ...OFFICE[0]], [1.05, ...o(0.42, 3.98, -1.57), 28.0, 0.08, 0.13], [2.25, ...o(2.1, DH + 1.0, 0.6), 10.2, 0.1, 0.12], [3.45, ...o(2.1, DH + 1.0, 0.6), 9.6, 0.1, 0.12]] },
    // yes (pass 2): the window and the desk's empty right end; no laptop, chair or clock in the frame
    yes: [[...o(5.4, 3.8, -1.8), 16.2, 0.02, 0.1], [...o(5.4, 3.8, -1.8), 15.5, 0.02, 0.1]],
    'after-lunch:2': [[...p(2.9, 2.3, -0.8), 22.0, 0.04, 0.15], [...p(3.0, 2.3, -0.8), 21.3, 0.04, 0.15]],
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
    'after-lunch': [{ p: ow(-3.6, 0.95), y: DH, f: -0.35, pop: [] }, { p: ow(-2.4, 1.25), y: DH, f: -HALF + 0.5, pop: [0.55] }, { p: ow(-3.75, -0.25), y: DH, f: -HALF + 0.2, pop: [0.8] }],
    // after-evening (sets r1): at the front left, clear of the owner and the lamp; they stay put (no hops), so the
    // shot reads as the laptop, the lamp and the wave alone
    'after-evening': [{ p: ow(-2.9, 1.1), y: DH, f: -0.55, pop: [] }, { p: ow(-3.8, 0.8), y: DH, f: -0.45, pop: [] }, { p: ow(-3.3, 0.0), y: DH, f: -0.35, pop: [] }],
  };

  // ================= light =================
  function light(view, lt, shot) {
    if (view === 'everyday') {   // sunrise sweeps the desk: a low red-orange sun with long shadows climbs to day (pass 2: stronger)
      const k = E.io(seg(lt, 0.1, shot.b - shot.a - 0.2)), a = { sun: 1.0, col: '#ff8a3c', hemi: 0.42, env: 0.1, dir: [-96, 6, 34] }, b = LIGHT.day;
      return { sun: lerp(a.sun, b.sun, k), col: new THREE.Color(a.col).lerp(new THREE.Color(b.col), k), hemi: lerp(a.hemi, b.hemi, k), env: lerp(a.env, b.env, k), dark: 0, dir: a.dir.map((v, j) => lerp(v, b.dir[j], k)), bloom: 0.25 * (1 - k), hemiCol: new THREE.Color('#ffb98a').lerp(new THREE.Color('#ffffff'), k) };
    }
    const L = LIGHT[VIEW_LIGHT[view] || 'day']; return { ...L, col: new THREE.Color(L.col) };
  }
  const setOf = (view) => ({ O: 'office', K: 'home', P: 'bench' }[SHOWN[view]] || 'desk');

  // ================= the timeline for the new sets =================
  const v = new THREE.Vector3(), camQ = new THREE.Quaternion();
  const arc = (a, b, k, lift) => v.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k) + Math.sin(k * Math.PI) * lift, lerp(a.z, b.z, k));
  const WIN = V(OWIN[0], OWIN[1], -5.0);
  const lampsOn = { office: 0, home: 0 };
  // where each head is at the table (for looks; fixed, so a look never depends on another frame)
  const headK = (nm) => { const [x, z, , sc] = PLACES[nm]; return V(K.x + x, seatY(sc) + BODY.eye[1] * sc, K.z + z); };
  const blinkAt = (t, seed) => Math.sin(t * 1.1 + seed * 2.3) > 0.985;
  // typing at the desk laptop: both paws on its keys, bobbing in turn
  const keysAt = (fig, s, t) => { const w = lapO.localToWorld(V(s * 0.33, 0.14 + 0.05 * Math.max(0, Math.sin(t * 19 + (s > 0 ? 2.4 : 0))), -0.08)); return toBody(fig, w); };

  function pose(t, shot, view, ctx) {
    const lt = t - shot.a, lt2 = shot.mid !== undefined ? lt - shot.mid : lt;
    const L = light(view, lt, shot); const sky = skies[L.sky || 'day'];
    const [hh, mm] = CLOCK[view] || [9, 2];
    lampsOn.office = 0; lampsOn.home = 0;

    // ---- O: the office ----
    if ('O'.includes(SHOWN[view] || '-')) {
      officeSky.material.map = sky; officeClock.userData.set(hh, mm);
      const s = {
        'before-lunch': { pile: 12, stack: 0, sandwich: 1, owner: 'type', pup: 1, lamp: 0, phone: 1, mug: 1 },
        'before-night': { pile: 22, stack: 12, sandwich: 1, owner: 'type', pup: 0, lamp: 1, phone: 1, mug: 1 },
        yes: { pile: 0, stack: 0, sandwich: 0, owner: null, pup: 0, lamp: 0, phone: 0, mug: 0 },
        'after-lunch': { pile: 3, stack: 0, sandwich: 0, owner: null, pup: 0, lamp: 0, phone: 0, mug: 1 },
        // 5:02 (sets r1): only what the moment needs: the laptop, the lamp, the owner, the cavies, the photo
        'after-evening': { pile: 0, stack: 0, sandwich: 0, owner: 'leave', pup: 0, lamp: lt < 1.12 ? 1 : 0, phone: 0, mug: 0 },
      }[view];
      pileO.forEach((c, i) => { c.visible = i < s.pile; }); stackO.forEach((c, i) => { c.visible = i < s.stack; });
      sandwich.visible = !!s.sandwich; const top = pileO[Math.max(0, s.pile - 1)].position; sandwich.position.set(top.x + 0.05, DH + s.pile * 0.04 + 0.03, top.z);
      pupO.visible = lead.visible = !!s.pup;
      if (s.pup) { const mouth = posePup(pupO, t, { sit: 1, wag: 1, look: [0.5 + Math.sin(t * 2.2) * 0.2, 0.05], holds: 'lead' }); setLead(mouth); }
      owner.visible = !!s.owner;
      // yes: the whole picture is the window, the plane and the tick (pass 2)
      chair.visible = lapO.visible = officeClock.visible = lampO.visible = view !== 'yes';
      phone.visible = !!s.phone; photoO.visible = view !== 'yes'; mugO.visible = !!s.mug;
      // the chair: in place under the owner; after lunch, pushed back and turned, plainly empty
      if (view === 'after-lunch') { chair.position.set(CHAIR_O.x + 0.4, 0, CHAIR_O.z - 0.3); chair.rotation.y = 0.42; } else { chair.position.copy(CHAIR_O); chair.rotation.y = 0; }
      const close = view === 'after-evening' ? tw(lt, 0.3, 0.8) : view === 'after-lunch' ? 1 : 0;
      lapO.userData.hinge.rotation.x = lerp(0.22, -1.52, close); lapO.userData.screen.material.emissiveIntensity = close > 0.6 ? 0 : 0.5;
      lapO.updateMatrixWorld(true);
      if (s.owner === 'type') {
        const night = view === 'before-night';
        poseFigure(owner, { at: OWNER_O, heading: -HALF + 0.08, lean: night ? 0.2 : 0.12 });   // place the body, then aim the paws from it
        poseFigure(owner, { at: OWNER_O, heading: -HALF + 0.08, lean: night ? 0.2 : 0.12, hands: [keysAt(owner, 1, t), keysAt(owner, -1, t)], holds: [null, null], look: lapO.userData.screen.getWorldPosition(V()), face: 'tired', blink: blinkAt(t, 1) });
      }
      if (s.owner === 'leave') {
        // 5:02 (2.87 s): the left paw pulls the laptop shut (0.3 to 0.8), the right paw switches the lamp off (1.12),
        // the owner turns to the cavies at the front left and waves (1.3 to 2.1), then hops down and goes left
        const turn = tw(lt, 1.15, 1.45), go = tw(lt, 2.05, 2.87, E.in), down = tw(lt, 2.05, 2.35);
        const heading = lerp(lerp(-HALF + 0.08, -2.3, turn), -2.9, tw(lt, 2.0, 2.4));
        const at = [lerp(OWNER_O[0], -2.6, go), lerp(OWNER_O[1], BODY.bottom, down), OWNER_O[2] - go * 0.3];
        const hop = bump(lt, 2.05, 2.35) * 0.6 + Math.abs(Math.sin(go * Math.PI * 3)) * 0.25 * go;
        poseFigure(owner, { at, heading, lean: 0.1 * (1 - turn) }); // first place the body, then aim the paws from it
        let left = REST(-1), right = REST(1), holds = [null, null];
        const reachLid = tw(lt, 0.12, 0.3), lid = lapO.userData.lidTop.getWorldPosition(V());
        if (lt < 0.95) { const l = toBody(owner, lid); left = REST(-1).map((r, j) => lerp(r, l[j], reachLid * (1 - tw(lt, 0.8, 0.95)))); holds[0] = lt > 0.3 && lt < 0.8 ? 'laptop lid' : null; }
        const sw = lampO.userData.switchAt.getWorldPosition(V()), swB = toBody(owner, sw), reachSw = tw(lt, 0.8, 1.05) * (1 - tw(lt, 1.15, 1.32));
        right = REST(1).map((r, j) => lerp(r, swB[j], reachSw));
        // the wave: the left paw, which faces the camera once the owner has turned to the cavies
        if (lt >= 1.3 && lt < 2.15) { const w = seg(lt, 1.3, 1.5) * (1 - seg(lt, 1.95, 2.15)); const up = [0.8 + 0.25 * Math.sin((lt - 1.3) * 14), 2.45, -1.55]; left = REST(-1).map((r, j) => lerp(r, up[j], w)); holds[0] = null; }
        poseFigure(owner, { at, heading, lean: 0.1 * (1 - turn), hop, seated: lt < 2.1, hands: [left, right], holds, look: turn > 0.5 ? V(O.x - 3.3, DH + 0.6, O.z + 0.6) : lapO.userData.screen.getWorldPosition(V()), face: lt > 1.15 ? 'happy' : 'flat', blink: blinkAt(t, 3) });
      }
      const lampOn = s.lamp; lampO.userData.set(lampOn); lampsOn.office = lampOn;
      lampO.updateMatrixWorld(true); lampO.userData.lightAt.getWorldPosition(lampOL.position);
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
      home.breakfast.visible = !dine; home.dinner.visible = dine;
      lapK.visible = morning; papersK.forEach((c) => { c.visible = morning; });
      wallDrawing.visible = !morning;
      pupK.visible = dine; if (dine) posePup(pupK, t, { sit: 1, wag: 1.4, look: [-0.35 + Math.sin(t * 2.4) * 0.15, 0.35] });
      pendant.userData.bulb.material.emissiveIntensity = dine ? 3 : 0; pendant.updateMatrixWorld(true); pendant.userData.bulb.getWorldPosition(pendantL.position); pendantL.intensity = dine ? 18 : 0; lampsOn.home = dine ? 1 : 0;
      Object.values(bowls).forEach((b) => { b.visible = dine; });
      mugPartnerK.visible = !dine; mugOwnerK.visible = !dine;
      heldDrawing.visible = morning; heldDrawing2.visible = after;
      const pO = atPlace('owner'), pP = atPlace('partner'), pC = atPlace('child');
      // -- the partner: a mug at breakfast (the still's hold, a sip), a bowl at dinner
      if (!dine) {
        const sip = bump(lt, 0.8, 2.2), hy = lerp(1.2, 1.62, sip);
        const hands = both(lerp(1.49, 1.42, sip), hy - 0.05, 0.42);
        poseFigure(partner, { ...pP, lean: -0.05 * sip, hands, holds: ['mug', 'mug'], look: after || morning ? headK('child') : headK('owner'), face: after ? 'happy' : 'flat', blink: blinkAt(t, 2) });
        holdBoth(mugPartnerK, partner, null, [-0.03, 0.05, 0], Math.PI);
      } else {
        const eat = bump((lt + 0.4) % 1.3, 0.1, 0.9), hands = both(1.45, lerp(1.4, 1.62, eat), 0.45);
        poseFigure(partner, { ...pP, lean: 0.05 * eat, hands, holds: ['bowl', 'bowl'], look: headK('owner'), face: 'happy', blink: blinkAt(t, 2) });
        holdBoth(bowls.partner, partner, null, [0.05, 0.12, 0]);
      }
      // -- the child: holds up a drawing to the owner (before: no look, it sinks; after: the owner looks)
      if (morning) {
        // before (3.57 s): up toward the owner (0.3 to 0.75), held up, a little hop for a look (1.1, 1.75);
        // the owner never turns; the drawing sinks (2.3 to 3.3) and the child turns away
        const up = tw(lt, 0.3, 0.75), droop = tw(lt, 2.3, 3.3), hop = bump(lt, 1.1, 1.45) + bump(lt, 1.75, 2.1);
        const hy = lerp(1.2, 2.45, up) - droop * 1.0;
        const hands = both(lerp(1.15, 1.25, up), hy + Math.sin(t * 9) * 0.03 * up * (1 - droop), 0.48);
        poseFigure(child, { ...pC, heading: lerp(pC.heading, -2.15, up) + droop * 0.75, hop: hop * 0.25 * (1 - droop), hands, holds: ['drawing', 'drawing'], look: headK('owner'), face: droop > 0.4 ? 'flat' : 'happy', blink: blinkAt(t, 4) });
        holdBoth(heldDrawing, child, null, [0.55, 0.75 - droop * 0.6, 0], HALF - 0.35, -0.08 - droop * 1.1, false);
      } else if (after) {
        const up = tw(lt, 0.2, 0.6), hop = bump(lt, 1.0, 1.35);
        const hands = both(lerp(1.15, 1.35, up), lerp(1.2, 2.25, up) + Math.sin(t * 7) * 0.03 * up, 0.48);
        poseFigure(child, { ...pC, heading: lerp(pC.heading, -2.25, up), hop: hop * 0.2, hands, holds: ['drawing', 'drawing'], look: headK('owner'), face: 'happy', blink: blinkAt(t, 4) });
        holdBoth(heldDrawing2, child, null, [0.55, 0.75, 0], HALF - 0.35, -0.05, false);
      } else {
        const eat = bump(lt % 1.1, 0.1, 0.8), hands = both(1.4, lerp(1.45, 1.75, eat), 0.42);
        poseFigure(child, { ...pC, heading: pC.heading + 0.1, hands, holds: ['bowl', 'bowl'], look: headK('partner'), face: 'happy', blink: blinkAt(t, 4) });
        holdBoth(bowls.child, child, null, [0.05, 0.12, 0]);
      }
      // -- the owner: eyes on the laptop on its lap at breakfast; after, the still's mug and a turn to the drawing;
      //    at dinner, a bowl, eating with them
      const drawingW = (after ? heldDrawing2 : heldDrawing).getWorldPosition(V());   // placed above, this frame
      if (morning) {
        const hands = [[1.42, 1.32 + 0.04 * Math.max(0, Math.sin(t * 19)), -0.46], [1.42, 1.32 + 0.04 * Math.max(0, Math.sin(t * 19 + 2.4)), 0.46]];
        poseFigure(ownerK, { ...pO, lean: 0.12, hands, holds: ['laptop', 'laptop'], face: 'tired', blink: blinkAt(t, 1) });
        holdBoth(lapK, ownerK, [[1.42, 1.32, -0.46], [1.42, 1.32, 0.46]], [0.4, -0.12, 0], HALF, 0, false);
        lapK.userData.hinge.rotation.x = 0.28; lapK.updateMatrixWorld(true); ownerK.userData.pose.look = lapK.userData.screen.getWorldPosition(V());
        lapK.userData.screen.material.emissiveIntensity = 0.5;
        mugOwnerK.position.set(-2.55, TH + 0.26 * SCALE.owner, 0.25); mugOwnerK.rotation.set(0, 0.6, 0); mugOwnerK.scale.setScalar(SCALE.owner);
      } else if (after) {
        const turn = tw(lt, 0.3, 0.85), hands = both(BODY.mugHold[0], BODY.mugHold[1], BODY.mugHold[2]);
        poseFigure(ownerK, { ...pO, heading: lerp(pO.heading, pO.heading + 0.55, turn), lean: 0.1 * turn, hands, holds: ['mug', 'mug'], look: turn > 0.3 ? drawingW : null, face: turn > 0.5 ? 'happy' : 'flat', blink: blinkAt(t, 1) });
        holdBoth(mugOwnerK, ownerK, null, [-0.03, 0.05, 0], 0);
      } else {
        const eat = bump((lt + 0.3) % 1.3, 0.1, 0.8), hands = both(1.45, lerp(1.4, 1.62, eat), 0.45);
        poseFigure(ownerK, { ...pO, heading: pO.heading + 0.1, lean: 0.05 * eat, hands, holds: ['bowl', 'bowl'], look: headK('partner'), face: 'happy', blink: blinkAt(t, 1) });
        holdBoth(bowls.owner, ownerK, null, [0.05, 0.12, 0]);
      }
    } else pendantL.intensity = 0;

    // ---- P: the bench, the throw, the puppy (pass 2: slowed so the throw and the run read) ----
    if (SHOWN[view] === 'P') {
      bench.sky.material.map = skies.day;
      const wind = tw(lt2, 0.15, 0.55), thr = tw(lt2, 0.55, 0.8, E.in), follow = seg(lt2, 0.8, 1.4);
      const lap = [1.3, 1.5, -0.55], back = [0.3, 2.2, -1.15], high = [1.45, 2.5, -0.55], end = [1.5, 1.85, -0.5];
      const left = follow > 0 ? high.map((x, j) => lerp(x, end[j], E.io(follow))) : thr > 0 ? back.map((x, j) => lerp(x, high[j], thr)) : lap.map((x, j) => lerp(x, back[j], wind));
      const release = 0.78;
      poseFigure(ownerP, { at: OWNER_P, heading: -HALF + 0.3, lean: -0.12 * wind * (1 - thr) + 0.18 * thr * (1 - follow), hop: bump(lt2, 0.7, 1.0) * 0.12, hands: [left, null], holds: [lt2 < release ? 'ball' : null, null], look: lt2 < release ? V(PK.x + 7.6, 1.0, PK.z + 1.2) : V(PK.x + 7.6, 0.5, PK.z + 1.2), face: 'happy', blink: blinkAt(t, 5) });
      const paw = ownerP.userData.arms[0].world;
      const fly = seg(lt2, release, 1.95), roll = seg(lt2, 1.95, 2.4);
      const run = seg(lt2, 0.6, 2.4), pupAt = V(lerp(1.4, 7.7, E.io(run)), 0, lerp(-0.2, 1.15, run));
      pupP.position.copy(pupAt); pupP.rotation.y = run >= 1 ? 0.2 : 0.05;
      const got = lt2 >= 2.45;
      const mouth = posePup(pupP, t, { sit: run > 0 ? 0 : 1, run: run > 0 && run < 1 ? 1 : 0, wag: 1.5, look: run > 0 ? (run >= 1 ? [0, -0.25 + 0.25 * seg(lt2, 2.45, 2.7)] : [0, 0]) : [0.55, 0.35], holds: got ? 'ball' : null });
      if (lt2 < release) putWorld(ball, V(paw.x, paw.y + 0.2, paw.z));
      else if (fly < 1) { const a = V(paw.x - PK.x, paw.y + 0.2 - PK.y, paw.z - PK.z); ball.position.copy(arc(a, V(7.6, 0.24, 1.2), fly, 3.6)); }
      else if (!got) ball.position.set(lerp(7.6, 8.75, E.out(roll)), 0.24 + Math.abs(Math.sin(roll * 7)) * 0.45 * (1 - roll), lerp(1.2, 1.3, roll));
      else putWorld(ball, mouth);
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

  // The family in the scene, by role (each role has one stand-in per set; the state takes the one on screen),
  // and the lamps of the owner's day, for the state's light.
  const family = { owner: [owner, ownerK, ownerP], partner: [partner], child: [child], pup: [pupO, pupK, pupP] };
  // the lamps sit where they hang even while their set is off screen, so the state always gives their place
  lampO.updateWorldMatrix(true, true); lampO.userData.lightAt.getWorldPosition(lampOL.position);
  pendant.updateWorldMatrix(true, true); pendant.userData.bulb.getWorldPosition(pendantL.position);
  const lamps = [
    { name: 'office desk lamp', set: 'office', light: lampOL, on: () => lampsOn.office },
    { name: 'home pendant', set: 'home', light: pendantL, on: () => lampsOn.home },
  ];
  return { CAM, SHOWN, POSE, light, pose, family, lamps, setOf };
}
