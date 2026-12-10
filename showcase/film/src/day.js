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
import { figure, poseFigure, toBody, puppy, posePup, pupRig, pupGait, mixRig, REST, BODY, SCALE } from './family.js';
import { buildHome, buildBench, ceramicMug, bowl, laptop, tableLamp, homeChair, PLACES, seatY, TABLE } from './sets.js';

const HALF = Math.PI / 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const O = V(-60, 0, 0), K = V(-60, 0, 44), PK = V(-60, 0, 88);
export const DH = 2.6, TH = TABLE.h;  // the desk top and the table top
export const TRAY = V(9.0, 0, -9.0); // the in-tray at station A
const FZ = V(66.0, 0, 29.0), FYAW = 0.32; // the end's photo frame and the way it faces

// times of day, as the clocks show them
const PL_JOIN = 0.27, PL_LIFT = 1.4; // yes: where the paper plane's raised take-off meets its old path, and how far up it starts
const CLOCK = { 'before-lunch': [1, 5], 'before-night': [9, 47], yes: [10, 20], 'after-lunch': [1, 5], 'after-evening': [5, 2], 'before-morning': [6, 40], 'after-morning': [6, 40], 'after-dinner': [6, 30] };
// light for each view; the night shot keeps main.js's own
const LIGHT = {
  day: { sun: 2.05, col: '#fffaf3', hemi: 0.8, env: 0.3, dark: 0, dir: [-38, 80, 46], sky: 'day' },
  morning: { sun: 1.85, col: '#ffe4c2', hemi: 0.74, env: 0.28, dark: 0, dir: [-70, 44, 40], sky: 'morning' },
  // 5 pm: lower and dimmer than midday (pass 2), so the desk lamp going off reads
  late: { sun: 1.0, col: '#ffc48a', hemi: 0.4, env: 0.16, dark: 0, dir: [-80, 30, 26], sky: 'late', bloom: 0.3 },
  dinner: { sun: 0.8, col: '#ffb27a', hemi: 0.42, env: 0.13, dark: 0, dir: [-80, 28, 14], sky: 'dusk' },
  night: { sun: 0.4, col: '#8fa0ff', hemi: 0.15, env: 0.05, dark: 1, dir: [-38, 80, 46], sky: 'night', bloom: 0.55 },
  // the story cut, round 3: home at 9:47 PM (home-wait), lit by the floor lamp, a little more fill than the office night
  homeNight: { sun: 0.35, col: '#8fa0ff', hemi: 0.22, env: 0.07, dark: 1, dir: [-38, 80, 46], sky: 'night', bloom: 0.45 },
  // the story cut, pass 4: the end of all-night, 9 AM, a warmer and stronger sun than the morning's
  sunup: { sun: 1.95, col: '#ffc98c', hemi: 0.6, env: 0.22, dark: 0, dir: [-70, 44, 40], sky: 'morning', bloom: 0.25 },
  // r9 (TREATMENT-4.md): yes and next, between send-one's day and done's warm 5 PM: warmer and lower than midday
  afternoon: { sun: 1.6, col: '#ffe3bd', hemi: 0.62, env: 0.24, dark: 0, dir: [-62, 52, 36], sky: 'afternoon', bloom: 0.15 },
};
const VIEW_LIGHT = { 'before-morning': 'morning', 'after-morning': 'morning', 'before-night': 'night', 'after-evening': 'late', 'after-dinner': 'dinner' };

// story (the story cut only, story.js): { views: the story's office views, light: their light } 
export function makeDay({ scene, G, story = null }) {
  const skies = {
    morning: T3.skyTex('#ffd9b0', '#fff3e2', '#cfe3b8'), day: T3.skyTex('#b9dcef', '#eef7fb', '#bfe0a6'),
    late: T3.skyTex('#ffcf98', '#fff0d8', '#cbd9a6'), afternoon: T3.skyTex('#f3dcb4', '#fbf3e4', '#c4dca8'), dusk: T3.skyTex('#e9906a', '#ffd3a0', '#a98a86'), night: T3.skyTex('#171b36', '#343a63', '#24263f'),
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
  // Render group 3: the child's drawing at its chest (the seat's restage, 3 Dec 2026). Held up beside the head the paper
  // stood about 0.55 past the arm's reach and floated; pulled back to the paws it hid the face (1a5f7b9, reverted). The
  // paper is 1.58 body units tall, as tall as the chest to the eyes, so held upright at the chest it always reaches the
  // face: it lies back instead, face up toward the camera and the owner (as a tray is shown), its top edge in front of
  // the chest below the chin, its lower edge out over the table. The paws grip its two side edges a little below the
  // top corners, each paw's middle just past the edge and just in front of the paper, so the pads (family_film.py turns
  // them to the camera) show on its front; the arms come in under the paper, hidden by it.
  // drawHold(d) takes, in body units of the holder: top = [x, y, z] the top edge's middle, phi the lie back from
  // upright (radians), psi the turn toward the holder's right (+z), and gives the card's middle and turn in the body
  // frame and the two paws ([left, right], body frame) for poseFigure; putDrawing then sets the card in the world.
  const DRW = { hw: 1.0, hh: 0.75, d: 0.02, grip: 0.32, past: 0.04, out: 0.07 };   // world units on the card: half sizes, thickness, the paws' grip below the top edge, past the side edge, in front of the face
  function drawHold(fig, { top, phi, psi = 0 }) {
    const sc = fig.userData.sc, q = new THREE.Quaternion().setFromAxisAngle(YAX, HALF - psi).multiply(new THREE.Quaternion().setFromAxisAngle(XAX, -phi));
    const ex = V(1, 0, 0).applyQuaternion(q), ey = V(0, 1, 0).applyQuaternion(q), ez = V(0, 0, 1).applyQuaternion(q);
    const mid = V(...top).addScaledVector(ey, -DRW.hh / sc);
    const paw = (s) => mid.clone().addScaledVector(ex, s * (DRW.hw + DRW.past) / sc).addScaledVector(ey, (DRW.hh - DRW.grip) / sc).addScaledVector(ez, (DRW.d + DRW.out) / sc).toArray();
    const a = paw(1), b = paw(-1);
    return { q, mid, hands: a[2] < b[2] ? [a, b] : [b, a] };
  }
  function putDrawing(obj, fig, h) {
    const m = fig.userData.body.localToWorld(h.mid.clone()); putWorld(obj, m);
    fig.userData.lean.getWorldQuaternion(bq); obj.quaternion.copy(bq).multiply(h.q); obj.scale.setScalar(1);
  }
  const lerp3 = (p, q, k) => p.map((x, j) => lerp(x, q[j], k));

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
  const desk = new THREE.Group(); desk.name = 'desk'; G.O.add(desk);
  { const top = new THREE.Mesh(box(8.6, 0.24, 3.5, 0.06), mat('#f6f3ea', { roughness: 0.8 })); top.position.set(0, DH - 0.12, 0); desk.add(top);
    const front = new THREE.Mesh(box(8.2, DH - 0.5, 0.14, 0.04), mat(C.white)); front.position.set(0, (DH - 0.24) / 2 + 0.25, 1.55); desk.add(front);
    for (const s of [-1, 1]) { const side = new THREE.Mesh(box(0.16, DH - 0.24, 3.3, 0.04), mat(C.white)); side.position.set(s * 4.1, (DH - 0.24) / 2, 0); desk.add(side); }
    // the drawers (a groove and a handle each) on the camera's side: the story cut hides them (fur r4, Meow: "the desk
    // drawer shouldn't be shown in front like this"), so the side the camera sees is a plain panel; the old cut keeps them
    desk.userData.drawers = [];
    for (const y of [0.75, 1.55]) { const dr = new THREE.Mesh(box(2.2, 0.06, 0.04, 0.02), mat('#e4ddcd')); dr.position.set(2.6, y, 1.63); desk.add(dr); const k = new THREE.Mesh(box(0.5, 0.1, 0.08, 0.04), mat(C.wine)); k.position.set(2.6, y + 0.32, 1.66); desk.add(k); desk.userData.drawers.push(dr, k); }
    if (story) for (const m of desk.userData.drawers) m.visible = false;
    shadowed(desk); }
  // the office chair, pushed back far enough that the owner's big body clears the desk
  const CHAIR_O = V(0.2, 0, -2.95);
  const chair = new THREE.Group(); chair.position.copy(CHAIR_O); G.O.add(chair); chair.name = 'clr-chair';
  { const cm = mat(C.wine, { roughness: 0.6 });
    const seat = new THREE.Mesh(box(2.6, 0.32, 2.3, 0.12), cm); seat.position.y = 1.4; chair.add(seat);
    const back = new THREE.Mesh(box(2.5, 3.0, 0.3, 0.12), cm); back.position.set(0, 3.15, -1.42); chair.add(back);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 12), mat(C.ink)); stem.position.y = 0.7; chair.add(stem);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 24), mat(C.ink)); foot.position.y = 0.05; chair.add(foot); shadowed(chair); }
  const owner = figure('owner'); G.O.add(owner);
  const OWNER_O = [CHAIR_O.x, 1.56 + 0.06, CHAIR_O.z + 0.1];
  // sets r3: the way to the door from the chair (the exit at 5:02), as a unit step in x, z and a heading (the turn
  // from facing us goes round through the left, so it is given below -PI)
  const SW_S = 0.2, SW_F = 0.1;   // sets r3: the lean to the side and forward as the owner reaches the lamp's switch
  const DOOR_D = (() => { const dx = -6.6 - OWNER_O[0], dz = -4.8 - OWNER_O[2], l = Math.hypot(dx, dz); return [dx / l, dz / l]; })();
  const DOOR_H = Math.atan2(-DOOR_D[1], DOOR_D[0]) - Math.PI * 2;
  // fur r4 (note 7): the story cut's way out, bent behind the lamp (x -2.3, z -1.35) and clear of the back wall: the
  // place s along it and the heading there (the way's direction over the next 0.6, so the turns are smooth)
  const CHAIR_TURN = 1;
  // fur r7 (the check of things through things): the way ended on the wall (z -4.8), the hops ran 0.53 past its end and
  // he turned side on (3.36 wide) between the desk's back (z -1.75) and the door's face (-4.72), so he went 0.6 into the
  // door and the wall. Now he hops on facing us (2.71 deep) until his side is past the desk's left end (x -5.16), then
  // comes forward clear of the door's knob, turns to face the door and stops there (EXIT_L), his nose 0.4 from it. r4: (-3.9, -3.6), (-6.6, -4.8)
  const EXIT = [[OWNER_O[0], OWNER_O[2]], [-0.8, -3.55], [-3.9, -3.45], [-5.7, -3.16], [-6.9, -3.0], [-6.9, -2.8]];
  const EXIT_L = EXIT.slice(1).reduce((a, [bx, bz], i) => a + Math.hypot(bx - EXIT[i][0], bz - EXIT[i][1]), 0);
  const exitPt = (s) => { for (let i = 1; i < EXIT.length; i++) { const [ax, az] = EXIT[i - 1], [bx, bz] = EXIT[i], l = Math.hypot(bx - ax, bz - az);
    if (s <= l || i === EXIT.length - 1) { const k = s / l; return [ax + (bx - ax) * k, az + (bz - az) * k]; } s -= l; } };
  // (the heading: the way's direction, below 0, so the turn from facing us goes round through the left; fur r7: at the end
  // of the way the direction of its last stretch)
  const exitAt = (s) => { s = Math.min(s, EXIT_L); const p = exitPt(s), q = exitPt(s + 0.6); let h = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); if (h > 0) h -= Math.PI * 2; return [p[0], p[1], h]; };
  const lampO = tableLamp(); lampO.position.set(-2.3, DH, -1.35); lampO.scale.setScalar(0.85); G.O.add(lampO); lampO.name = 'clr-lamp';   // clr-: sampled by film.clear (fur r4's 3D check)
  const lampOL = new THREE.PointLight('#ffcf8a', 0, 14, 1.6); scene.add(lampOL);
  const lapO = laptop(); lapO.position.set(0.15, DH, -1.0); G.O.add(lapO); lapO.name = 'clr-laptop';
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
  // fur r5 (note A): the story's home-wait and dinner sit on chairs 0.45 deeper at the back (homeChair's deep), in
  // place of the still's chairs, which the other views keep
  const CHAIR_DEEP = 0.45;
  const chairsR5 = story ? Object.fromEntries(Object.entries(PLACES).map(([nm, [, , hd, sc]]) => { const ch = homeChair(Math.max(sc, 0.9), CHAIR_DEEP); ch.rotation.y = hd; ch.visible = false; G.K.add(ch); ch.name = `clr-chair-${nm}`; return [nm, ch]; })) : null;
  const homeClock = clock(G.K, V(HWIN[0], 7.75, -5.4), 0.62);
  const shelfPlant = plant(); shelfPlant.position.set(-10.2, 0, -4.4); shelfPlant.scale.setScalar(1.7); G.K.add(shelfPlant);
  const wallDrawing = card(2.2, 1.65, { d: 0.02, r: 0.02, tex: T3.drawingTex('house') }); wallDrawing.position.set(1.7, 6.7, -5.4); wallDrawing.rotation.z = 0.04; G.K.add(wallDrawing);
  const pinD = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat(C.wine)); pinD.position.set(0, 0.74, 0.05); wallDrawing.add(pinD);
  const fam = { owner: figure('owner'), partner: figure('partner'), child: figure('child') };
  for (const f of Object.values(fam)) G.K.add(f);
  const ownerK = fam.owner, partner = fam.partner, child = fam.child;
  // fur r4 (note 1): in the story cut's dinner and home-wait nothing of the family touches the table, its plates, the
  // food or the pot. The seats further from the table (the owner and the partner 0.35 out along their way to its middle,
  // the child 0.45 back; r3 they sat 0.1 to 0.3 into its edge), the pot in the middle of the table at 0.85 (r3: behind
  // the middle, in front of the child's face), the plates round it clear of the edge, the pot's handles and each other;
  // the feet let down over the seat's edge (FEET_DOWN), below the table top
  const PLACES_R4 = { owner: [-4.24, -1.43, PLACES.owner[2], PLACES.owner[3]], partner: [4.24, -1.43, PLACES.partner[2], PLACES.partner[3]], child: [0, -3.6, PLACES.child[2], PLACES.child[3]] };
  const POT_R4 = [0, -0.45, 0.85], PLATES_R4 = { L: [-1.95, -0.45], R: [1.95, -0.45], F: [0, -1.8] };
  // fur r5 (Meow's note A on r4: "leg and body piercing into chair"): r4 let the feet down 0.36 over the seat's front
  // edge, through the seat board and the cushion, and they showed under the seat; and the bodies' backs stood 0.14 to
  // 0.24 into the chair backs. Now the feet rest on the cushion, 0.35 back under the body's front (FEET_ON; the Blender
  // foot's middle is 0.84 in front of the body's, FOOT_X), each lifted by its lean (seatFeet) so a lean forward does
  // not push them into the cushion; the story's home chairs are 0.45 deeper at the back (CHAIR_DEEP; the cushion's
  // front edge where it was), so the backs stand behind the bodies; the owner's and partner's seats 0.1 further out
  // (x 4.24, r4 4.14), so the partner's foot clears the table's edge
  const FEET_ON = [[-0.35, 0], [-0.35, 0]], FOOT_X = 0.84;
  const homeR4 = (v) => story && (v === 'home-wait' || v === 'after-dinner');
  const atPlace = (nm, v) => { const [x, z, hd, sc] = (homeR4(v) ? PLACES_R4 : PLACES)[nm]; return { at: [x, seatY(sc), z], heading: hd, ...(homeR4(v) ? { feet: FEET_ON } : {}) }; };
  const seatFeet = (o) => (o.feet ? { ...o, feet: o.feet.map(([dx, up]) => [dx, +(up + (FOOT_X + dx) * Math.tan(o.lean || 0)).toFixed(4)]) } : o);
  const lapK = laptop(0.8); G.K.add(lapK);                          // on the owner's lap at breakfast
  const papersK = pileCards(G.K, 9, V(-2.2, TH, -0.25), 61);
  const mugOwnerK = ceramicMug(); G.K.add(mugOwnerK); const mugPartnerK = ceramicMug(); G.K.add(mugPartnerK);
  const heldDrawing = card(2.0, 1.5, { d: 0.02, r: 0.02, tex: T3.drawingTex('house') }); G.K.add(heldDrawing);
  const heldDrawing2 = card(2.0, 1.5, { d: 0.02, r: 0.02, tex: T3.drawingTex('park') }); G.K.add(heldDrawing2);
  const bowls = { owner: bowl(), partner: bowl(), child: bowl() }; for (const b of Object.values(bowls)) G.K.add(b);
  // the held vessels: passes.js draws them alone in the 'held' pass, so join.py can hide fur inside them
  for (const o of [mugOwnerK, mugPartnerK, ...Object.values(bowls)]) o.userData.vessel = true;
  // who holds what (pierce.js leaves a held thing and its holder out)
  mugOwnerK.userData.heldBy = 'owner'; mugPartnerK.userData.heldBy = 'partner'; for (const [r, o] of Object.entries(bowls)) o.userData.heldBy = r;
  // the story cut, round 3 (home-wait): the partner's phone, and the steam over the pot and the plates
  const phoneK = card(0.36, 0.66, { d: 0.04, r: 0.06, color: '#2a2226' }); G.K.add(phoneK); phoneK.visible = false;
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.58), new THREE.MeshStandardMaterial({ color: '#cfe0ff', emissive: '#cfe0ff', emissiveIntensity: 0.9, roughness: 0.4 })); f.position.z = 0.045; f.userData.noCast = true; phoneK.add(f); phoneK.userData.face = f; }
  const steamT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; })();
  // (fur r4: the story's steam over its pot and plates where they now stand)
  const steam = (story ? [[0, TH + 0.5, -0.45], [-1.95, TH + 0.15, -0.45], [1.95, TH + 0.15, -0.45], [0, TH + 0.15, -1.8]] : [[-0.4, TH + 0.6, -1.5], [-2.0, TH + 0.15, -0.6], [1.9, TH + 0.15, -0.7], [0.5, TH + 0.15, -2.0]]).flatMap(([x, y, z], si) => [0, 1, 2].map((j) => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamT, transparent: true, depthWrite: false, opacity: 0 })); m.userData = { at: V(K.x + x, y, K.z + z), ph: (j / 3 + si * 0.17) % 1 }; m.visible = false; scene.add(m); return m; }));
  // render group 3: the held drawings go into the state (passes.js propState: the card's middle is its origin, it faces
  // its own +z, size is [width, height, thickness]), so family_film.py keeps the child's fur clear of the paper
  for (const o of [heldDrawing, heldDrawing2]) o.userData.prop = { kind: 'drawing', holder: 'child', size: [2.0, 1.5, 0.02] }; heldDrawing.userData.heldBy = heldDrawing2.userData.heldBy = 'child';
  // sets r2: the evening light is a floor lamp at the left, behind the owner's chair (it was a pendant over the table,
  // whose cord crossed the opening caption and whose shade sat on the child's drawing at dinner)
  const pendant = new THREE.Group(); pendant.position.set(-7.3, 0, -3.3); G.K.add(pendant);
  { const brass = mat('#b88c47', { roughness: 0.3, metalness: 0.6 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.12, 36), mat(C.wine, { roughness: 0.45 })); base.position.y = 0.06; pendant.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.0, 12), brass); pole.position.y = 2.05; pendant.add(pole);
    const shadeM = new THREE.MeshStandardMaterial({ color: '#d9cdb6', emissive: '#ffcf8a', emissiveIntensity: 0, roughness: 0.95, side: THREE.DoubleSide });
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.9, 0.95, 40, 1, true), shadeM); shade.position.y = 4.15; pendant.add(shade);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.035, 8, 40), mat(C.wine)); trim.rotation.x = HALF; trim.position.y = 3.68; pendant.add(trim);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffd58a', emissiveIntensity: 0 })); bulb.position.y = 3.95; bulb.userData.noCast = true; pendant.add(bulb);
    pendant.userData.bulb = bulb; pendant.userData.shadeM = shadeM; shadowed(pendant); shade.castShadow = false; }
  const pendantL = new THREE.PointLight('#ffc27a', 0, 22, 1.4); scene.add(pendantL);
  // sets r2: further in from the right edge and the bottom, on the rug in front of the table by the partner, looking up at it for a share
  const pupK = puppy(); pupK.position.set(2.7, 0, 1.8); pupK.rotation.y = -1.25; G.K.add(pupK);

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
  if (story) CAM['home-wait'] = HOME;   // the story cut, round 3: home at 9:47 PM, the dinner shot's own camera
  const SHOWN = { ...(story ? { 'home-wait': 'K' } : {}), 'before-morning': 'K', 'after-morning': 'K', 'after-dinner': 'K', 'before-lunch': 'O', 'before-night': 'O', yes: 'O', 'after-lunch': 'O', 'after-evening': 'O', 'after-lunch:2': 'P', arrive: 'A', everyday: 'A', end: 'Z', 'end:2': 'Z' };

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
    // after-evening: at the front left, clear of the owner and the lamp (sets r1); sets r2: they answer the owner's
    // goodbye with a hop each, half a beat apart (0.286 s), after its hop
    'after-evening': [{ p: ow(-2.9, 1.1), y: DH, f: -0.55, pop: [1.72] }, { p: ow(-3.8, 0.8), y: DH, f: -0.45, pop: [2.0] }, { p: ow(-3.3, 0.0), y: DH, f: -0.35, pop: [2.29] }],
  };

  // ================= light =================
  function light(view, lt, shot) {
    if (view === 'everyday') {   // sunrise sweeps the desk: a low red-orange sun with long shadows climbs to day (pass 2: stronger)
      const k = E.io(seg(lt, 0.1, shot.b - shot.a - 0.2)), a = { sun: 1.0, col: '#ff8a3c', hemi: 0.42, env: 0.1, dir: [-96, 6, 34] }, b = LIGHT.day;
      return { sun: lerp(a.sun, b.sun, k), col: new THREE.Color(a.col).lerp(new THREE.Color(b.col), k), hemi: lerp(a.hemi, b.hemi, k), env: lerp(a.env, b.env, k), dark: 0, dir: a.dir.map((v, j) => lerp(v, b.dir[j], k)), bloom: 0.25 * (1 - k), hemiCol: new THREE.Color('#ffb98a').lerp(new THREE.Color('#ffffff'), k) };
    }
    // the story cut, round 3: a view whose light runs from one preset to another inside the shot (all-night: the night
    // into the morning); story.ramp[view](lt) gives [from, to, k]
    const ramp = story && story.ramp && story.ramp[view];
    if (ramp) {
      const [a, b, k] = ramp(lt), A = LIGHT[a], B = LIGHT[b];
      return { sun: lerp(A.sun, B.sun, k), col: new THREE.Color(A.col).lerp(new THREE.Color(B.col), k), hemi: lerp(A.hemi, B.hemi, k), env: lerp(A.env, B.env, k), dark: lerp(A.dark, B.dark, k), dir: A.dir.map((v, j) => lerp(v, B.dir[j], k)), bloom: lerp(A.bloom || 0, B.bloom || 0, k), sky: k < 0.5 ? A.sky : B.sky };
    }
    const L = LIGHT[VIEW_LIGHT[view] || (story && story.light[view]) || 'day']; return { ...L, col: new THREE.Color(L.col) };
  }
  const setOf = (view) => ({ O: 'office', K: 'home', P: 'bench' }[SHOWN[view]] || 'desk');

  // ================= the timeline for the new sets =================
  const v = new THREE.Vector3(), camQ = new THREE.Quaternion();
  const arc = (a, b, k, lift) => v.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k) + Math.sin(k * Math.PI) * lift, lerp(a.z, b.z, k));
  const WIN = V(OWIN[0], OWIN[1], -5.0);
  const lampsOn = { office: 0, home: 0 };
  // where each head is at the table (for looks; fixed, so a look never depends on another frame)
  const headK = (nm) => { const [x, z, , sc] = PLACES[nm]; return V(K.x + x, seatY(sc) + BODY.eye[1] * sc, K.z + z); };
  const CH_H = -1.7, CH_L = 0.12, OW_T = 0.06;   // sets r3, breakfast after: the child's turn and lean; the owner's turn
  // render group 3, the drawing (drawHold): its top edge's middle (body units), how far it lies back, its turn to the right
  const DR_LAP = [1.37, 1.64, 0], DR_LAP_PHI = 1.45;                  // in the lap, nearly flat
  const DR_SINK = [1.45, 1.5, 0], DR_SINK_PHI = 1.57;                  // before: where it sinks to, flat and low, under the mouth
  const DR_SHOW = [1.5, 1.76, 0], DR_SHOW_PHI = 1.12, DR_SHOW_PSI = 0; // before: up at the chin, shown
  const DR_OUT = [1.4, 1.76, 0.35], DR_OUT_PHI = 1.12, DR_OUT_PSI = 0.22;   // after: out at the chest, turned to the owner
  const blinkAt = (t, seed) => Math.sin(t * 1.1 + seed * 2.3) > 0.985;
  // typing at the desk laptop: both paws on its keys, bobbing in turn
  const keysAt = (fig, s, t) => { const w = lapO.localToWorld(V(s * 0.33, 0.14 + 0.05 * Math.max(0, Math.sin(t * 19 + (s > 0 ? 2.4 : 0))), -0.08)); return toBody(fig, w); };

  // ---- the throw (sets r2), as functions of the bench view's own time, so the release and the catch can be read
  // from their frames whatever frame is drawn ----
  const RELEASE = 0.8, CATCH = 2.2, H0 = -HALF + 0.3;
  const PUP_START = V(1.6, 0, -0.1), PUP_CATCH = V(6.5, 0, 0.95);
  function poseOwnerP(l) {
    const wind = tw(l, 0.15, 0.6, E.io), thr = tw(l, 0.6, RELEASE, E.in), fol = tw(l, RELEASE, 1.25, E.out), settle = tw(l, 1.5, 2.4, E.io);
    // sets r3: the LEFT paw (-z) throws, the one on the puppy's side of the screen, so the ball never crosses the face
    // (r2 threw with the right: the ball went behind the head in the wind-up and in front of the eye at the release).
    // At the lap, out to the side under the cheek and up beside the head on the camera's side (out past the cheek, forward of the body's middle), a dip
    // back, then up and forward at the release, still beside the head; down at that side after it, back to the lap
    // (all within the Blender arm's 1.35 of the shoulder's root)
    // render group 3: the lap hold a little forward, lower and out (it was [1.3, 1.45, -0.5]: the ball sat against the chin)
    const lap = [1.45, 1.3, -0.75], side = [1.15, 1.6, -1.55], back = [0.85, 2.3, -1.75], rel = [1.1, 2.55, -1.5], follow = [1.5, 1.55, -0.95];
    const L3 = (p, q, k) => p.map((x, j) => lerp(x, q[j], k));
    // out to the side below the cheek first, then up past it (straight from the lap it crossed the cheek)
    const left = l < 0.6 ? (wind < 0.4 ? L3(lap, side, wind / 0.4) : L3(side, back, (wind - 0.4) / 0.6)) : l < RELEASE ? L3(back, rel, thr) : L3(L3(rel, follow, fol), lap, settle);
    // a small turn to the camera in the wind-up (the face stays to us), toward the puppy as it throws
    const heading = H0 - 0.15 * wind + 0.45 * thr - 0.3 * settle;
    // back while it winds up, forward as it throws, further forward in the follow-through, then upright; the side lean
    // tips the head away from the ball (to its right) in the wind-up
    const leanF = l < RELEASE ? -0.12 * wind * (1 - thr) + 0.22 * thr : 0.22 + 0.1 * bump(l, RELEASE, 1.3) - 0.2 * tw(l, 1.1, 1.8, E.io);
    const leanSide = 0.12 * wind * (1 - thr) + 0.04 * thr * (1 - tw(l, 1.0, 1.6));
    const hop = bump(l, 0.62, 1.0) * 0.38, squash = 1 - bump(l, 0.56, 0.66) * 0.07;
    const held = l < RELEASE - 1e-6;
    poseFigure(ownerP, { at: OWNER_P, heading, lean: leanF, leanSide });
    return { at: OWNER_P, heading, lean: leanF, leanSide, hop, squash, hands: [left, null], holds: [held ? 'ball' : null, null], face: 'happy' };
  }
  function posePupP(l) {
    // where it is and which way it faces: sitting by the bench, then the run toward the catch
    const run = tw(l, 0.85, 1.95, E.in), jump = seg(l, 1.95, 2.5);
    const dir = PUP_CATCH.clone().sub(PUP_START), runH = Math.atan2(-dir.z, dir.x);
    const at = PUP_START.clone().lerp(PUP_CATCH, run * 0.86 + jump * 0.14);
    const heading = lerp(-0.55, runH, tw(l, 0.3, 0.9, E.io)) + tw(l, 2.5, 2.85, E.io) * -0.7;
    const sitR = pupRig('sit', { mouth: 'smile' }), crouch = pupRig('crouch'), jumpR = pupRig('jump', { mouth: 'open' }), stand = pupRig('stand', { mouth: 'smile', eyes: 'happy', head: [0, -8, 0], tail: [30, 0] });
    const phase = Math.max(0, l - 0.85) * 3.3;
    let rig, preset;
    if (l < 0.3) { rig = sitR; preset = 'sit'; }
    else if (l < 0.85) { rig = mixRig(sitR, crouch, tw(l, 0.3, 0.55, E.io)); preset = l < 0.43 ? 'sit' : 'crouch';
      rig = { ...rig, tail: [rig.tail[0], rig.tail[1]], pitch: rig.pitch + Math.sin(l * 30) * 2 * seg(l, 0.55, 0.65) }; }
    else if (l < 1.95) { rig = mixRig(crouch, pupGait(phase), seg(l, 0.85, 0.97)); preset = 'run'; }
    else if (l < 2.5) {
      // the jump: up from the run into the jump pose, lift on an arc (highest at the catch), down onto its feet
      const k = seg(l, 1.95, 2.12), dn = seg(l, 2.3, 2.5), lift = 0.25 + 1.05 * Math.sin(Math.PI * Math.min(1, (l - 1.95) / 0.55));
      rig = mixRig(mixRig(pupGait(phase), jumpR, k), stand, dn); rig = { ...rig, lift: Math.max(0, lift * (1 - dn)) }; preset = 'jump';
    } else { rig = stand; preset = 'stand'; }
    const look = l < 0.3 ? [0.9, 0.25] : l < 0.85 ? [lerp(0.9, 0.0, tw(l, 0.3, 0.8)), lerp(0.25, 0.35, tw(l, 0.3, 0.8))] : l >= 2.5 ? [0.5 * tw(l, 2.5, 2.8), 0.1] : [0, 0.15 * seg(l, 1.6, 2.1)];
    pupP.position.copy(at); pupP.rotation.y = heading;
    const got = l >= CATCH - 1e-6;
    const mouth = posePup(pupP, l, { rig, preset, look, wag: l < 0.85 ? 1.6 : 0.6, holds: got ? 'ball' : null, run: preset === 'run' ? 1 : 0, phase: preset === 'run' ? phase : null });
    return { mouth, ball: pupP.userData.ballW.clone(), got };
  }
  const paw1 = V(), relW = V(), catchW = V(), ARC_LIFT = 1.8;   // sets r3: a little higher (1.7), up and away from the face, under the frame top
  function throwAt(l) {
    // the release point: the throwing (left, sets r3) paw on the release frame; the catch point: the ball's place in the mouth at the catch
    let o = poseOwnerP(RELEASE); poseFigure(ownerP, { ...o, look: null }); relW.copy(ownerP.userData.arms[0].world);
    posePupP(CATCH); catchW.copy(pupP.userData.ballW);
    // now this frame
    const p = posePupP(l);
    o = poseOwnerP(l);
    const watch = l < RELEASE ? pupP.userData.mouthW.clone() : null;
    poseFigure(ownerP, { ...o, look: null }); paw1.copy(ownerP.userData.arms[0].world);
    let b;
    if (l < RELEASE - 1e-6) b = paw1.clone();
    else if (l < CATCH - 1e-6) { const k = (l - RELEASE) / (CATCH - RELEASE); b = V(lerp(relW.x, catchW.x, k), lerp(relW.y, catchW.y, k) + Math.sin(k * Math.PI) * ARC_LIFT, lerp(relW.z, catchW.z, k)); }
    else b = p.ball;
    poseFigure(ownerP, { ...o, look: l < RELEASE ? watch : b.clone(), blink: blinkAt(l + 7, 5) });
    return b;
  }

  function pose(t, shot, view, ctx) {
    const lt = t - shot.a - (shot.lead || 0), lt2 = shot.mid !== undefined ? lt - shot.mid : lt;   // lead: the story cut's borrowed shots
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
        'after-evening': { pile: 0, stack: 0, sandwich: 0, owner: 'leave', pup: 0, lamp: story || lt < 1.12 ? 1 : 0, phone: 0, mug: 0 },   // (the story cut, round 3: the lamp stays on for the helpers)
      }[view];
      pileO.forEach((c, i) => { c.visible = i < s.pile; }); stackO.forEach((c, i) => { c.visible = i < s.stack; });
      sandwich.visible = !!s.sandwich; const top = pileO[Math.max(0, s.pile - 1)].position; sandwich.position.set(top.x + 0.05, DH + s.pile * 0.04 + 0.03, top.z);
      pupO.visible = lead.visible = !!s.pup;
      if (s.pup) { const mouth = posePup(pupO, t, { rig: pupRig('sit'), preset: 'sit', wag: 1, look: [0.5 + Math.sin(t * 2.2) * 0.2, 0.05], holds: 'lead' }); setLead(mouth); }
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
        // 5:02 (2.87 s). The left paw pulls the laptop shut (0.3 to 0.8), the right paw switches the lamp off (1.12).
        // Sets r2, the wave as a whole-body move (the plush arm cannot rise past the ears): the owner turns to the
        // helpers at the front left (1.15 to 1.45) and says goodbye with its body: a small hop (1.38 to 1.72), a lean
        // toward them, the near (left) paw up beside the cheek, as far as the Blender arm goes, and a side to side rock
        // while it is up (1.5 to 2.2), with a happy face. The helpers answer with a hop each, half a beat apart (POSE).
        // Sets r3, the end: the paw comes down slower (2.05 to 2.4) while the look eases from the helpers to us, so the
        // head keeps the half turn to the camera it had while waving (it snapped away in r2); then the owner turns on
        // the chair to the door (2.25 to 2.8), crouches and leaps off toward it (2.5 to 2.87), still in the air at the
        // cut, and the empty swivel chair turns side on as it is left (in r2 it went straight down and sideways, sinking
        // behind the desk beside a flat chair back that read as a board).
        const turn = tw(lt, 1.15, 1.45), bye = tw(lt, 2.05, 2.4, E.io), leave = tw(lt, 2.25, 2.8, E.io);
        const jump = seg(lt, 2.5, 2.87), go = E.out(jump), down = E.in(jump);
        // the story cut, round 3: the shot runs on after the leap; the owner hops on to the door (1.35 a hop, 0.22 s each)
        // and is through it before the cut
        // fur r4 (note 7): in the story cut the way bends behind the lamp (EXIT), his middle 1.95 or more from its stem,
        // where the head, narrow at the shade's height, passes it; the leap is shorter (1.4, was 2.2), so he lands before
        // the lamp, the hops longer (1.6), and low beside the lamp (0.25, elsewhere 0.7). r3 went straight to the door,
        // 2.13 from the stem, mid hop as he passed, and his head and ears went into the shade
        // fur r7: in the story cut three quicker hops take him to the way's end (EXIT_L) and he lands there, 2 frames before the cut
        const HOPT = story ? 0.18 : 0.22, HOPS = story ? 3 : 4, on = story ? Math.max(0, lt - 2.87) : 0, onEnd = 0.2 + HOPS * HOPT;
        const more = story ? Math.min(on, onEnd) / onEnd * (EXIT_L - 1.4) : Math.min(on / HOPT, 4) * 1.35;
        const sx = go * (story ? 1.4 : 2.2) + more, ex = story ? exitAt(sx) : null;
        // (fur r4: the way between the desk's back edge, z -1.75, and the wall is narrower than he is side on, 3.36, but not
        // facing us, 2.71: so he turns to us off the chair and hops sideways past the lamp, then turns to the door once
        // past it, from 5.0 along the way)
        const kDoor = 0;   // (fur r7: no turn to the way's direction in the narrow way; r4: E.smooth(clamp((sx - 5.0) / 1.2)))
        const kFace = story ? E.smooth(clamp((sx - (EXIT_L - 0.55)) / 0.55)) : 0;   // fur r7: past the desk's end, over the last 0.55 of the way, he turns to face the door
        const heading = story ? lerp(lerp(lerp(lerp(-HALF + 0.08, -1.82, turn), -HALF - 0.1, leave), ex[2], kDoor), -3 * HALF, kFace) : lerp(lerp(-HALF + 0.08, -1.82, turn), DOOR_H, leave);   // r2: a small turn, so the face stays to the camera
        const at = story ? [ex[0], lerp(OWNER_O[1], BODY.bottom, down), ex[1]] : [OWNER_O[0] + DOOR_D[0] * sx, lerp(OWNER_O[1], BODY.bottom, down), OWNER_O[2] + DOOR_D[1] * sx];
        const hopA = story ? 0.7 - 0.55 * (1 - E.smooth(clamp((Math.abs(at[0] - -2.3) - 1.4) / 1.2))) : 0.7;
        const up = seg(lt, 1.38, 1.58) * (1 - tw(lt, 2.05, 2.4, E.io));      // the paw up and the lean, 0..1
        // the swivel chair turns nearly side on as it is left, its back swinging away from the owner (to the right)
        if (lt > 2.5 && !story) { const k = E.io(tw(lt, 2.55, 2.87)); chair.rotation.y = -1.1 * k; chair.position.set(CHAIR_O.x + 0.4 * k, 0, CHAIR_O.z - 0.3 * k); }
        // fur r4 (note 7): in the story cut the swivel chair turns with him while he sits (its back stays behind him), then
        // rolls back and away to the right as he leaps (r3: it turned on its own as he left and its back swept through him)
        if (story) { const k = E.io(tw(lt, 2.3, 2.8)); const hd = lt < 2.5 ? heading : lerp(-1.82, -HALF - 0.1, tw(2.5, 2.25, 2.8, E.io)); chair.rotation.y = CHAIR_TURN * (hd - (-HALF + 0.08) - 0.5 * k); chair.position.set(CHAIR_O.x + 2.2 * k, 0, CHAIR_O.z + 0.15 * k); }   // (fur r7: z +0.15, was -0.2: turning, it rolled 0.15 into the wall)
        const rock = Math.sin((lt - 1.5) * Math.PI * 2 * 1.75) * seg(lt, 1.5, 1.62) * (1 - seg(lt, 2.08, 2.25));
        const hop = bump(lt, 1.4, 1.78) * 0.6 + Math.sin(jump * HALF) * (story ? 0.35 : 1.0) * (on > 0 ? 1 - seg(on, 0, 0.2) : 1) + (on > 0.2 && on < onEnd ? Math.abs(Math.sin(((on - 0.2) / HOPT) * Math.PI)) * hopA : 0);   // the leap rises while the root comes down off the seat
        const squash = 1 - bump(lt, 1.3, 1.44) * 0.1 + bump(lt, 1.46, 1.66) * 0.06 - bump(lt, 1.74, 1.86) * 0.06 - bump(lt, 2.4, 2.54) * 0.09 + bump(lt, 2.52, 2.7) * 0.05;   // and a crouch before the leap
        // sets r2: it leans in to the lid (the lid's near corner was 1.84 from the shoulder's root in r1, past the
        // Blender arm's 1.35) and sits back as the lid shuts
        const lidLean = tw(lt, 0.05, 0.3) * (1 - tw(lt, 0.75, 1.0));
        // the lean toward the helpers (forward: it has turned to them; a lean to the side would put its face behind the
        // desk lamp) and the rock from side to side
        // sets r3: the lamp stands further left (x -2.3, it was -1.6, and its shade crossed the face in the wave), so the
        // owner leans to its right, toward the lamp, and a little forward as it reaches for the switch
        const reachSw = story ? 0 : tw(lt, 0.8, 1.05) * (1 - tw(lt, 1.15, 1.32));   // (the story cut, round 3: the lamp is left on)
        const lean = 0.1 * (1 - turn) + 0.3 * lidLean + 0.16 * E.io(up) + SW_F * reachSw, leanSide = 0.12 * rock + SW_S * reachSw;
        poseFigure(owner, { at, heading, lean, leanSide }); // first place the body, then aim the paws from it
        let left = REST(-1), right = REST(1), holds = [null, null], waves = [0, 0];
        const reachLid = tw(lt, 0.12, 0.3), lid = lapO.userData.hinge.localToWorld(V(0.78, 1.12, 0.04));   // the lid's top corner on the left paw's side
        if (lt < 0.95) { const l = toBody(owner, lid); left = REST(-1).map((r, j) => lerp(r, l[j], reachLid * (1 - tw(lt, 0.8, 0.95)))); holds[0] = lt > 0.3 && lt < 0.8 ? 'laptop lid' : null; }
        const sw = lampO.userData.switchAt.getWorldPosition(V()), swB = toBody(owner, sw);
        right = REST(1).map((r, j) => lerp(r, swB[j], reachSw));
        // the near paw beside the cheek (1.24 from the shoulder's root; the Blender arm goes to 1.35), a small flutter
        if (up > 0) { const cheek = [0.95 + 0.05 * Math.sin((lt - 1.4) * 22), 2.42, -1.58]; left = REST(-1).map((r, j) => lerp(r, cheek[j], E.out(up))); holds[0] = null; waves[0] = E.out(up); }
        // the look: the laptop, the helpers, then us (bye), then the door (leave)
                const eyeW = owner.userData.body.localToWorld(V(BODY.eye[0], BODY.eye[1], 0)), camW = ctx.camera.getWorldPosition(V());
        // sets r3: one blend from start to end, so the head never jumps (r2 looked at the laptop's screen, which swung
        // behind the lid as it shut and flipped the head 30 degrees, then switched to the helpers in one frame):
        // down at the desk ahead, the lamp's switch while reaching for it, the helpers as it turns, us, the door
        const deskAhead = V(eyeW.x + Math.cos(heading) * 4, G.O.position.y + DH, eyeW.z - Math.sin(heading) * 4);
        const look = deskAhead.lerp(sw, reachSw).lerp(V(O.x - 3.3, DH + 0.6, O.z + 0.6), E.io(turn)).lerp(camW, bye).lerp(V(O.x - 6.6, eyeW.y, O.z - 4.8), story ? kFace : leave);
        poseFigure(owner, { at, heading, lean, leanSide, hop, squash, seated: lt < 2.5, hands: [left, right], holds, waves, look, face: lt > 1.15 ? 'happy' : 'flat', blink: lt > 1.15 && lt < 2.3 ? false : blinkAt(t, 3), faceAway: story && leave > 0 ? 1 : 0 });
        // (fur r5, C: in the story cut he stays at the door, his back to us, to the cut; r4 hid him through it in the last frame)
        if (on > 0.78 && !story) owner.visible = false;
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
          const path = (q) => (q < 0.6 ? arc(V(2.7, DH + 1.4, -0.4), WIN, q / 0.6, 1.0).clone() : arc(WIN, V(OWIN[0] + 1.4, 6.4, -7.2), (q - 0.6) / 0.4, 0.2).clone());
          // render group C: the take-off clears the fur heads. Up to PL_JOIN the plane flies level from PL_LIFT above the old
          // start (above the tufts, not between the helpers) and meets the old path there with its place and heading, so
          // from frame 1048 on nothing changes. The Blender helpers are taller than the stand-ins: the old start went
          // through the teal helper's head.
          const pos = (q) => {
            if (q >= PL_JOIN) return path(q);
            const s = q / PL_JOIN, P0 = V(2.7, DH + 1.4 + PL_LIFT, -0.4), P1 = path(PL_JOIN);
            const m1 = path(PL_JOIN + 1e-4).sub(path(PL_JOIN - 1e-4)).multiplyScalar(PL_JOIN / 2e-4), m0 = P1.clone().sub(P0).setY(0);
            return P0.multiplyScalar(2 * s ** 3 - 3 * s ** 2 + 1).addScaledVector(m0, s ** 3 - 2 * s ** 2 + s)
              .addScaledVector(P1, -2 * s ** 3 + 3 * s ** 2).addScaledVector(m1, s ** 3 - s ** 2);
          };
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
      const morning = view === 'before-morning', after = view === 'after-morning', wait = view === 'home-wait', dine = view === 'after-dinner' || wait;
      home.breakfast.visible = !dine; home.dinner.visible = dine;
      // the story cut, round 3 (home-wait, 9:47 PM): the same table set for dinner, the owner's chair empty with its
      // plate, steam that thins and stops, the partner lowers a phone, the child's head sinks onto its paws, the puppy
      // looks off to the left, the way in
      ownerK.visible = !wait; steam.forEach((m) => { m.visible = false; }); phoneK.visible = false;
      lapK.visible = morning; papersK.forEach((c) => { c.visible = morning; });
      wallDrawing.visible = !morning;
      pupK.visible = dine;
      if (wait) { pupK.position.set(-2.2, 0, 2.3); pupK.rotation.y = Math.PI + 0.45; posePup(pupK, t, { rig: pupRig('sit', { mouth: 'smile', ears: [12, 8] }), preset: 'sit', wag: 0.35 * (1 - seg(lt, 1.2, 2.4)), look: [0.12, 0.12] }); }
      else if (dine) { pupK.position.set(2.7, 0, 1.8); pupK.rotation.y = -1.25; posePup(pupK, t, { rig: pupRig('sit', { mouth: 'smile' }), preset: 'sit', wag: 1.4, look: [0.4 + Math.sin(t * 2.4) * 0.12, 0.38] }); }
      pendant.userData.bulb.material.emissiveIntensity = dine ? 3 : 0; pendant.userData.shadeM.emissiveIntensity = dine ? 1.1 : 0; pendant.userData.shadeM.color.set(dine ? '#fff1d6' : '#d9cdb6'); pendant.updateMatrixWorld(true); pendant.userData.bulb.getWorldPosition(pendantL.position); pendantL.intensity = dine ? 18 : 0; lampsOn.home = dine ? 1 : 0;
      Object.values(bowls).forEach((b) => { b.visible = dine && !wait; });
      // the steam over the pot and the plates: thins out and stops (home-wait only)
      if (wait) steam.forEach((m) => { const u = m.userData, k = ((lt * 0.45 + u.ph) % 1), fade = 1 - seg(lt, 0.4, 2.6);
        m.visible = fade > 0.01; m.position.set(u.at.x + Math.sin(k * 5 + u.ph * 9) * 0.12, u.at.y + k * 1.5, u.at.z); m.material.opacity = Math.sin(k * Math.PI) * 0.55 * fade; m.scale.setScalar(0.45 + k * 0.6); });
      mugPartnerK.visible = !dine; mugOwnerK.visible = !dine;
      heldDrawing.visible = morning; heldDrawing2.visible = after;
      const pO = atPlace('owner', view), pP = atPlace('partner', view), pC = atPlace('child', view);
      if (chairsR5) for (const nm of ['owner', 'partner', 'child']) { chairsR5[nm].visible = homeR4(view); home.chairs[nm].visible = !homeR4(view); }
      if (homeR4(view)) {
        for (const nm of ['owner', 'partner', 'child']) { const [x, z] = PLACES_R4[nm]; home.chairs[nm].position.set(x, 0, z); chairsR5[nm].position.set(x, 0, z); }
        home.dinner.children.forEach((o) => {
          if (o.name === 'clr-pot') { o.position.set(POT_R4[0], TH, POT_R4[1]); o.scale.setScalar(POT_R4[2]); }
          else if (o.name.startsWith('clr-plate')) { const [x, z] = PLATES_R4[o.name.slice(9)]; o.position.set(x, TH + 0.01, z); }
        });
      }
      // -- the partner: a mug at breakfast (the still's hold, a sip), a bowl at dinner
      if (wait) {
        // the partner: the phone up at the chest, eyes on it (no answer); lowered to the table (1.3 to 2.2); a look to
        // the empty chair
        const down = tw(lt, 1.3, 2.2), hands = both(lerp(1.5, 1.62, down), lerp(1.78, 1.36, down), lerp(0.3, 0.36, down));
        poseFigure(partner, seatFeet({ ...pP, lean: 0.04 + 0.06 * down, hands, holds: ['phone', 'phone'] }));
        phoneK.visible = true; holdBoth(phoneK, partner, null, [0.06, 0.06, 0], -HALF, -0.5 - 0.9 * down, false);
        phoneK.userData.face.material.emissiveIntensity = 0.9 * (1 - seg(lt, 2.0, 2.4));
        const look = phoneK.getWorldPosition(V()).lerp(headK('owner'), tw(lt, 2.2, 2.9));
        poseFigure(partner, seatFeet({ ...pP, lean: 0.04 + 0.06 * down, hands, holds: ['phone', 'phone'], look, face: 'flat', blink: blinkAt(t, 2) }));
      } else if (!dine) {
        const sip = bump(lt, 0.8, 2.2), hy = lerp(1.2, 1.62, sip);
        const hands = both(lerp(1.49, 1.42, sip), hy - 0.05, 0.42);
        poseFigure(partner, { ...pP, lean: -0.05 * sip, hands, holds: ['mug', 'mug'], look: after || morning ? headK('child') : headK('owner'), face: after ? 'happy' : 'flat', blink: blinkAt(t, 2) });
        holdBoth(mugPartnerK, partner, null, [-0.03, 0.05, 0], Math.PI);
      } else {
        const eat = bump((lt + 0.4) % 1.3, 0.1, 0.9), hands = both(1.45, lerp(1.4, 1.62, eat), 0.45);
        poseFigure(partner, seatFeet({ ...pP, lean: 0.05 * eat, hands, holds: ['bowl', 'bowl'], look: headK('owner'), face: 'happy', blink: blinkAt(t, 2) }));
        holdBoth(bowls.partner, partner, null, [0.05, 0.12, 0]);
      }
      // -- the child: holds up a drawing to the owner (before: no look, it sinks; after: the owner looks)
      if (wait) {
        // the child: chin down on its paws, the head sinking lower, the eyes closing
        const sink = tw(lt, 0.2, 2.6, E.io);
        // (fur r4, the story cut: slumped with its paws in its lap, the ears dropping flat and the head sinking; r3 had
        // its chin on its paws on the table, its face over the pot)
        // (fur r5, note A: the slump no longer sinks the body, hop -0.1, into the cushion; the lean a little less, 0.24 to 0.2)
        if (story) poseFigure(child, seatFeet({ ...pC, lean: 0.1 + 0.1 * sink, hands: [REST(-1), REST(1)], holds: [null, null], look: V(K.x, TH, K.z - 2.6), face: 'tired', ears: E.io(seg(lt, 0.3, 2.2)), blink: lt > 2.7 ? true : blinkAt(t, 4) }));
        else poseFigure(child, { ...pC, lean: 0.18 + 0.2 * sink, hop: -0.12 * sink, hands: both(1.32, 1.72 - 0.06 * sink, 0.4), holds: [null, null], look: V(K.x, TH, K.z - 1.6), face: 'tired', blink: lt > 2.7 ? true : blinkAt(t, 4) });
      } else if (morning) {
        // before (3.57 s): from the lap up to the chin to show it (0.3 to 0.75), held up, a little hop for a look (1.1,
        // 1.75); the owner never turns; the drawing sinks back to the lap (2.3 to 3.3), the face falls, the child turns away
        const up = tw(lt, 0.3, 0.75), droop = tw(lt, 2.3, 3.3), hop = bump(lt, 1.1, 1.45) + bump(lt, 1.75, 2.1);
        const k = up * (1 - droop), wob = Math.sin(t * 9) * 0.03 * k;
        const dh = drawHold(child, { top: lerp3(lerp3(DR_LAP, DR_SINK, droop), DR_SHOW, k).map((x, j) => x + (j === 1 ? wob : 0)), phi: lerp(lerp(DR_LAP_PHI, DR_SINK_PHI, droop), DR_SHOW_PHI, k), psi: DR_SHOW_PSI * k });
        const cp = { ...pC, heading: lerp(pC.heading, -2.15, up) + droop * 0.75, hop: hop * 0.25 * (1 - droop), hands: dh.hands, holds: ['drawing', 'drawing'], face: droop > 0.4 ? 'flat' : 'happy', blink: blinkAt(t, 4) };
        poseFigure(child, cp); putDrawing(heldDrawing, child, dh);
        // render group 3: as it sinks the child looks down at its drawing (it looked at the owner throughout)
        poseFigure(child, { ...cp, look: headK('owner').lerp(heldDrawing.getWorldPosition(V()), E.io(droop)) });
      } else if (after) {
        // sets r3: a lean in toward the camera and the owner; render group 3: held out at the chest, turned to the owner
        const up = tw(lt, 0.2, 0.6), hop = bump(lt, 1.0, 1.35), wob = Math.sin(t * 7) * 0.03 * up;
        const dh = drawHold(child, { top: lerp3(DR_LAP, DR_OUT, up).map((x, j) => x + (j === 1 ? wob : 0)), phi: lerp(DR_LAP_PHI, DR_OUT_PHI, up), psi: DR_OUT_PSI * up });
        poseFigure(child, { ...pC, heading: lerp(pC.heading, CH_H, up), lean: CH_L * up, hop: hop * 0.2, hands: dh.hands, holds: ['drawing', 'drawing'], look: headK('owner'), face: 'happy', blink: blinkAt(t, 4) });
        putDrawing(heldDrawing2, child, dh);
      } else {
        const eat = bump(lt % 1.1, 0.1, 0.8), hands = both(1.4, lerp(1.45, 1.75, eat), 0.42);
        poseFigure(child, seatFeet({ ...pC, heading: pC.heading + 0.1, hands, holds: ['bowl', 'bowl'], look: headK('partner'), face: 'happy', blink: blinkAt(t, 4) }));
        holdBoth(bowls.child, child, null, [0.05, 0.12, 0]);
      }
      // -- the owner: eyes on the laptop on its lap at breakfast; after, the still's mug and a turn to the drawing;
      //    at dinner, a bowl, eating with them
      const drawingW = (after ? heldDrawing2 : heldDrawing).getWorldPosition(V());   // placed above, this frame
      if (wait) { /* the owner's chair is empty */ } else if (morning) {
        const hands = [[1.42, 1.32 + 0.04 * Math.max(0, Math.sin(t * 19)), -0.46], [1.42, 1.32 + 0.04 * Math.max(0, Math.sin(t * 19 + 2.4)), 0.46]];
        poseFigure(ownerK, { ...pO, lean: 0.12, hands, holds: ['laptop', 'laptop'], face: 'tired', blink: blinkAt(t, 1) });
        holdBoth(lapK, ownerK, [[1.42, 1.32, -0.46], [1.42, 1.32, 0.46]], [0.4, -0.12, 0], HALF, 0, false);
        lapK.userData.hinge.rotation.x = 0.28; lapK.updateMatrixWorld(true); ownerK.userData.pose.look = lapK.userData.screen.getWorldPosition(V());
        lapK.userData.screen.material.emissiveIntensity = 0.5;
        mugOwnerK.position.set(-2.55, TH + 0.26 * SCALE.owner, 0.25); mugOwnerK.rotation.set(0, 0.6, 0); mugOwnerK.scale.setScalar(SCALE.owner);
      } else if (after) {
        // sets r3: the body turns only a little (it was 0.55, and the camera saw the back of the head); the head and
        // the eyes take the rest of the look (family_film.py: the head 0.35 of it, up to 30 degrees, the eyes 20 more)
        const turn = tw(lt, 0.3, 0.85), hands = both(BODY.mugHold[0], BODY.mugHold[1], BODY.mugHold[2]);
        const hd = lerp(pO.heading, pO.heading + OW_T, turn), eyeK = headK('owner');
        // the look eases from straight ahead to the drawing with the turn (it switched on in one frame in r2)
        const ahead = eyeK.clone().add(V(Math.cos(hd) * 6, 0, -Math.sin(hd) * 6)), lookAt = ahead.lerp(drawingW, E.io(turn));
        poseFigure(ownerK, { ...pO, heading: hd, lean: 0.1 * turn, hands, holds: ['mug', 'mug'], look: turn > 0 ? lookAt : null, face: turn > 0.5 ? 'happy' : 'flat', blink: blinkAt(t, 1) });
        holdBoth(mugOwnerK, ownerK, null, [-0.03, 0.05, 0], 0);
      } else {
        const eat = bump((lt + 0.3) % 1.3, 0.1, 0.8), hands = both(1.45, lerp(1.4, 1.62, eat), 0.45);
        poseFigure(ownerK, seatFeet({ ...pO, heading: pO.heading + 0.1, lean: 0.05 * eat, hands, holds: ['bowl', 'bowl'], look: headK('partner'), face: 'happy', blink: blinkAt(t, 1) }));
        holdBoth(bowls.owner, ownerK, null, [0.05, 0.12, 0]);
      }
    } else pendantL.intensity = 0;

    // ---- P: the bench, the throw, the puppy ----
    // Sets r2: the throw as a whole-body move. The owner, on the bench, twists back with the ball at its right paw
    // (0.15 to 0.6; sets r3: the left paw, beside the head), then hops and leans forward as the ball leaves (0.6 to 0.8, release at 0.8, frame 24 of the view)
    // and follows through with a forward lean. The puppy sits watching, crouches (0.3 to 0.85), runs (0.85 to 1.95)
    // and jumps for the ball (1.95 to 2.5), catching it at 2.2 in the air. The ball's arc starts at the right paw's
    // point (the state's hands[0].at since sets r3) on the frame it leaves and ends at the puppy's mouth at the catch.
    if (SHOWN[view] === 'P') {
      bench.sky.material.map = skies.day;
      const ballFly = throwAt(lt2);
      ball.visible = true; putWorld(ball, ballFly);
      // render group 3: while the paw holds it the ball is a held prop, as the mugs and bowls are (the 'held' pass and
      // join.py hide the fur behind its front, so no fibres show through it)
      ball.userData.vessel = lt2 >= 0 && lt2 < RELEASE - 1e-6;
    }
    // ---- A: the in-tray, the calendar, the post (hidden in the wide shot, pass 2) ----
    { const ev = view === 'everyday';
      tray.visible = cal.visible = view !== 'wide';
      calPages.forEach((pg, i) => { const k = ev && i < 3 ? tw(lt, 0.35 + i * 0.28, 0.6 + i * 0.28) : 0; pg.rotation.x = -0.32 - k * (Math.PI * 2 - 0.64); pg.visible = !(ev && k >= 1); });
      posts.forEach((c, i) => { const a0 = 0.85 + i * 0.22, k = ev ? tw(lt, a0, a0 + 0.42, E.in) : 1; c.visible = ev ? k > 0 : false;
        c.position.set(TRAY.x - 0.5 + i * 0.45, lerp(7.5, 1.12 + i * 0.05, k), TRAY.z + (i - 1) * 0.2); c.rotation.set(-HALF + (1 - k) * 0.9, 0.4 - i * 0.35 + (1 - k) * 1.5, 0, 'YXZ'); }); }

    // ---- Z: the end photo: close on the frame, the new photo slides down into it and settles (pass 2); 'photo-end:2' is
    // the story cut's end card ----
    { const k = view === 'end' ? E.out(seg(lt, 0.25, 1.3)) : view.endsWith('end:2') ? 1 : 0, settle = view === 'end' ? bump(lt, 1.3, 1.6) : 0;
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
    { name: 'home floor lamp', set: 'home', light: pendantL, on: () => lampsOn.home },
  ];
  // the office's things, for the story cut (story.js poses them in its own office views)
  const office = { G: G.O, door, desk, mugO, owner, chair, CHAIR_O, OWNER_O, lapO, lampO, lampOL, lampsOn, phone, phoneT, phoneCard, photoO, officeClock, officeSky, skies, keysAt, blinkAt,
    hideOld: () => { for (const x of [...pileO, ...stackO, sandwich, pupO, lead, plane, tick, snack]) x.visible = false; } };
  return { CAM, SHOWN, POSE, light, pose, family, lamps, setOf, office };
}
