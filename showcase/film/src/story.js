// The story cut, round 3 (studio-os growth/showcase/TREATMENT-3.md, 5 Dec 2026): one evening, lost and given back,
// now with its cause. The family waits at home, the night runs into day at the desk, the owner calls Cavies, the
// Cavies rep shakes paws and hands over the button and the three helpers, the work is done on the owner's desk, the
// long runs are set going and the owner goes home. Only drawn with ?cut=story (shots.js). Every helper shot happens on
// the owner's own desk in the office (day.js, set O): the desk is made bigger for this cut (10.3 by 4.55; the old
// cut's is 8.6 by 3.5). The helpers stay their size (about 1.1 tall); the owner and the rep are about 3.9.
// Like main.js and day.js, pose(t) sets everything from t alone. Round 2 is commit 2b62868; the shots kept from it
// (night-desk, photo, press-one, send-one, dinner, photo-end) are posed here exactly as they were then.
import * as THREE from 'three';
import { C, E, clamp, lerp, seg, tw, bump, rng, mat, shadowed, card, folder, box, canvasTex, rr, txt, tick, SERIF, SANS } from './kit.js';
import * as T from './tex.js';
import * as T2 from './tex2.js';
import * as T3 from './tex3.js';
import { figure, poseFigure, toBody, REST, BODY } from './family.js';
import { O, K, DH } from './day.js';

const HALF = Math.PI / 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const L = (x, y, z) => V(O.x + x, O.y + y, O.z + z);   // office local to world

// Where things stand on the desk (office local x, z; the desk top is y = DH). The camera of every office shot looks
// from the front (+z) toward the window wall (-z), so "the back" is -z.
export const LAY = {
  desk: [1.2, 1.3],              // the desk's scale in x and z (its back edge stays put; the front edge goes to z 2.8)
  pile: [2.3, 0.35],             // the pile, to the owner's left (screen right) of the laptop
  frame: [3.35, -1.2, -0.3],     // the photo frame at the back right: x, z, turn (it faces the front, a little left)
  frameScale: 1.5,
  phone: [-3.35, 1.45, 0.2],     // the phone at the front left (on the desk until the call)
  tray: [-1.0, 1.85],            // the in-tray at the front, left of middle (on the desk at night only, round 3)
  trayScale: 0.6,
  button: [3.45, 1.8],           // the button, beside the pile at the front right
  buttonScale: 0.72,
  work: [1.15, 1.75],            // where the list's props stand, in front of and left of the pile
  run: [-3.3, 0.15, 0.22],       // the "Overnight runs" screen on the desk's left half, behind the helpers ('done'; pass 4: larger, so its heading reads)
  runScale: 0.9,
  // round 3: the case at the desk's left end, where the rep sets it down (it lies flat, its lid hinged at the back)
  // fur r4 (note 6): every helper's feet at least half a body width (0.65) inside every desk edge (x +-5.16, z -1.75 to
  // 2.8), so a helper's middle stays within x +-3.9 and z -0.5 to 1.55. The case 0.3 further in (was -4.3), and they
  // leave it from its inner half (HO_FROM); the waits and go's run lines further back from the front edge
  case: [-4.0, 1.3],
  // round 3: where the three helpers land out of the case (teal, ginger, lavender). They wait there through the press,
  // out of its close-up, and run to the pile from there ('go').
  wait: [[-2.55, 1.45], [-1.95, 0.25], [-1.05, 1.3]],   // r3: [-3.35, 2.2], [-2.3, 0.95], [-1.4, 1.75]
};
const P0 = LAY.pile;

// The corner clock (overlay.js), the only place a time is written: shots 1 to 4 and the dinner. storyClock gives
// [h, m, 'AM' | 'PM'] or null (no clock). Pass 4: in all-night it steps through the night on the quarter hours
// (CLOCK_STEPS): every quarter for the first and the last hour, every hour between, each held the same time (about
// eight frames) from RUN[0] to RUN[1] seconds into the shot, so each reads as a time. The wall clock's hands, the sky
// and the light run smoothly through the same times (hoursAt).
export const STORY_CLOCK = { 'night-desk': [9, 47, 'PM'], split: [9, 47, 'PM'], 'all-night': [9, 48, 'PM'], call: [9, 0, 'AM'], dinner: [6, 30, 'PM'] };
import { CLOCK_STEPS, stepAt, minutesAt, moonK, sunK, dayK, AN, AN_KEEP, ALL_NIGHT_TURN } from './night.js';   // (fur r4: the night's maths, pure)
export { ALL_NIGHT_TURN };
export function storyClock(name, lt) {   // lt: all-night's time in r3's terms (AN)
  if (name !== 'all-night') return STORY_CLOCK[name] || null;
  const hm = Math.round(CLOCK_STEPS[stepAt(lt)] * 60) % (24 * 60), h24 = Math.floor(hm / 60);
  return [((h24 + 11) % 12) + 1, hm % 60, h24 >= 12 ? 'PM' : 'AM'];
}
// The wall clock's hands (24 h) where the corner clock is hidden; kept shots keep their round 2 time
const WALL = { handshake: [9, 20], handover: [9, 24], 'press-one': [9, 2], go: [9, 31], 'list-draft': [10, 10], 'list-file': [11, 30], 'list-report': [12, 55],
  'list-sheet': [14, 48], 'list-invoice': [16, 20], 'send-one': [16, 45], overnight: [16, 55], 'photo-end': [21, 47],
  yes: [16, 48], next: [16, 56] };   // r9: the clock runs on from send-one to done's 5:02

// The split (pass 4, shot 2): two halves side by side, each the middle w pixels of its own full-frame view, with a thin
// paper gutter between. The left half (home) is there from the first frame; the right half (the photo) slides in
// softly from half a beat. layout(lt) gives each half's x in the frame and its opacity; state() goes into film.state().
export const SPLIT = {
  w: 956, gutter: 8, paper: '#f7f7f2', inAt: 0.29, inDur: 0.75, slide: 150,
  layout(lt) {
    const k = E.out(seg(lt, this.inAt, this.inAt + this.inDur));
    return { left: { x: 0, alpha: 1 }, right: { x: this.w + this.gutter + (1 - k) * this.slide, alpha: k } };
  },
  state(lt, half) { const p = this.layout(lt)[half]; return { half, crop: [(1920 - this.w) / 2, 0, this.w, 1080], at: [Number(p.x.toFixed(2)), 0], alpha: Number(p.alpha.toFixed(4)), gutter: this.gutter, paper: this.paper }; },
};

const LIST = ['list-draft', 'list-file', 'list-report', 'list-sheet', 'list-invoice'];
export const STORY_OFFICE = ['night-desk', 'photo', 'all-night', 'call', 'handshake', 'handover', 'press-one', 'go', ...LIST, 'send-one', 'reply', 'next', 'overnight', 'photo-end'];
// the light of each office view (day.js LIGHT); all-night runs from the night to the morning (STORY_RAMP), and ends on a
// warmer, stronger sun than the morning's ('sunup', day.js)
export const STORY_LIGHT = { 'night-desk': 'night', photo: 'night', 'photo-end': 'night', 'home-wait': 'homeNight', call: 'morning', handshake: 'morning', handover: 'morning', overnight: 'late', reply: 'afternoon', next: 'afternoon' };
export const STORY_RAMP = { 'all-night': (lt) => ['night', 'sunup', dayK(AN(lt))] };
// how many cards of the pile are left at the start of each view (PILE_N until the list; the teal enquiry is on top of
// it from its drop in all-night until the first list shot, where it is eaten first). Each list shot shows one helper
// eat EAT_N cards from the top; the pile is lower again at the next cut (the other two eat off screen).
const PILE_N = 26, EAT_N = 3;
const PILE_LEFT = { 'list-draft': 26, 'list-file': 21, 'list-report': 16, 'list-sheet': 11, 'list-invoice': 6, 'send-one': 0, reply: 0, next: 0, overnight: 0, 'photo-end': 0, 'after-evening': 0 };

// A sky for the night running into day (all-night), pass 4: the moon, larger, crosses the window from its right to
// its left and sets behind the hills (km, 0 to 1); the sky comes up through dawn to morning (kc); the sun rises at the
// window's right and climbs, large and warm (ks). The window shows the middle third of the picture (day.js): x and y
// from about 171 to 341 of 512.
function nightSkyTex() {
  const stops = [[0, '#171b36', '#343a63', '#24263f'], [0.5, '#4a4a85', '#f0a47c', '#5d5a6e'], [1, '#ffcf98', '#fff0d6', '#cfe3b8']];
  const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const at = (k, j) => { const a = k < 0.5 ? stops[0] : stops[1], b = k < 0.5 ? stops[1] : stops[2], u = k < 0.5 ? k / 0.5 : (k - 0.5) / 0.5;
    const A = hx(a[j]), B = hx(b[j]); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], u))).join(',')})`; };
  const draw = (km, kc, ks) => (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, at(kc, 1)); g.addColorStop(1, at(kc, 2)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // stars, fading with the dawn
    if (kc < 0.5) { ctx.fillStyle = `rgba(255,250,232,${0.8 * (1 - kc / 0.5)})`; for (const [x, y] of [[190, 200], [232, 186], [300, 214], [318, 182], [208, 252], [276, 240], [330, 262]]) { ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill(); } }
    // Fur r4 (Meow: "the moon isn't perfectly round"): the moon and the sun are no longer painted here. Painted on this
    // sky (a plane 10.8 by 9.6 seen at an angle through the window) a circle came out stretched, and the moon was a
    // crescent cut by a second disc. Each is now a disc of its own that always faces the camera (skyDiscs, below), so it
    // is a true circle in the frame; the hills are a plane in front of them, so both still set and rise behind them.
  };
  const hills = (kc) => (ctx, w, h) => { ctx.fillStyle = at(kc, 3); ctx.beginPath(); ctx.moveTo(0, h * 0.78); ctx.quadraticCurveTo(w * 0.3, h * 0.62, w * 0.6, h * 0.74); ctx.quadraticCurveTo(w * 0.85, h * 0.82, w, h * 0.7); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill(); };
  const t = canvasTex(512, 512, draw(0, 0, 0)); let cur = '';
  const ht = canvasTex(512, 512, hills(0)); let curH = '';
  t.set = (km, kc, ks) => { const q = [km, kc, ks].map((v) => Math.round(clamp(v) * 600) / 600); const key = q.join(); if (key !== cur) { cur = key; t.redraw(draw(...q)); }
    const kh = String(q[1]); if (kh !== curH) { curH = kh; ht.redraw(hills(q[1])); } };
  t.hills = ht;
  // where the moon and the sun stand on the sky picture (its 512 square), as before: the moon in at the window's top
  // right, an arc over to the left, down behind the hills; the sun up from behind the hills at the right, climbing
  t.moonAt = (km) => [lerp(326, 178, km), 228 - Math.sin(km * Math.PI * 0.8) * 34 + Math.pow(km, 3) * 140];
  t.sunAt = (ks) => [lerp(336, 310, ks), lerp(372, 214, E.out(ks))];
  return t;
}
// Fur r4: the full moon and the sun, each a disc parallel to the camera's picture plane (so it is drawn as an exact
// circle) just in front of the sky picture, behind the window; a soft glow behind each; the hills in front of both.
// The moon is pale cream with three soft craters (so it does not read as the sun); the sun is the r3 sun, round.
function discTex(kind) {
  return canvasTex(256, 256, (ctx, w, h) => {
    const c = w / 2, r = w * 0.47;
    if (kind === 'moon') {
      ctx.fillStyle = '#fff6df'; ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.clip(); ctx.filter = 'blur(5px)';
      for (const [x, y, rr, a] of [[0.36, 0.38, 0.17, 0.5], [0.62, 0.6, 0.12, 0.42], [0.42, 0.7, 0.08, 0.36]]) { ctx.fillStyle = `rgba(214,200,170,${a})`; ctx.beginPath(); ctx.arc(x * w, y * h, rr * w, 0, 7); ctx.fill(); }
      ctx.restore();
    } else { ctx.fillStyle = '#ffc861'; ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.fill(); }
  });
}
function glowTexOf(rgb, a0) {
  return canvasTex(256, 256, (ctx, w, h) => { const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.04, w / 2, h / 2, w / 2);
    g.addColorStop(0, `rgba(${rgb},${a0})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); });
}
// The light through the window (all-night, pass 4): a window-shaped patch, four panes with the bars between, thrown by a
// spot light from outside the window (the wall casts no shadow, so the shape is the light's own map). Moonlight, cool
// and soft, while the moon is up; then the sun's, warm and strong. It slides as the moon and the sun move.
function paneTex() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    ctx.filter = 'blur(3px)'; ctx.fillStyle = '#fff';
    const m = 34, bar = 12, cw = (w - 2 * m - bar) / 2, ch = (h - 2 * m - bar) / 2;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) ctx.fillRect(m + i * (cw + bar), m + j * (ch + bar), cw, ch);
    ctx.filter = 'none';
  });
}

// The overnight runs on a little screen on a stand ('done'): three jobs, each bar fills and is ticked. No numbers on it.
const JOBS = ['Calculations', 'Report checks', 'Drawings'];
function runTex() {
  const draw = (k) => (ctx, w, h) => {
    ctx.fillStyle = '#231a1e'; ctx.fillRect(0, 0, w, h);
    txt(ctx, 'Overnight runs', 60, 140, `400 118px ${SERIF}`, '#f7f7f2');
    JOBS.forEach((n, i) => {
      const y = 220 + i * 105, p = clamp(k * 3 - i);
      txt(ctx, n, 60, y + 46, `600 40px ${SANS}`, '#cfc6c9');
      ctx.fillStyle = '#3b2d33'; rr(ctx, 400, y + 16, 520, 40, 20); ctx.fill();
      if (p > 0.02) { ctx.fillStyle = C.lime; rr(ctx, 400, y + 16, Math.max(40, 520 * p), 40, 20); ctx.fill(); }
      if (p >= 1) tick(ctx, 990, y + 36, 40, C.lime, 9);
    });
  };
  const t = canvasTex(1100, 560, draw(0)); let cur = -1;
  t.set = (k) => { const q = Math.round(clamp(k) * 90) / 90; if (q !== cur) { cur = q; t.redraw(draw(q)); } };
  return t;
}
// The card on the laptop in 'overnight': the three long jobs by name and one button, "Run overnight". After the press
// the button reads "Running" and the first bar starts to fill (k). No numbers.
function overnightTex() {
  const draw = (pressed, k) => (ctx, w, h) => {
    ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = pressed ? C.lime : C.wine; ctx.fillRect(0, 0, 22, h);
    txt(ctx, 'Overnight runs', 70, 120, `400 82px ${SERIF}`, C.ink);
    JOBS.forEach((n, i) => {
      const y = 200 + i * 108;
      txt(ctx, n, 72, y + 56, `650 44px ${SANS}`, C.ink);
      ctx.fillStyle = '#e4e2d8'; rr(ctx, 500, y + 22, 600, 44, 22); ctx.fill();
      const p = i === 0 ? k : 0; if (p > 0.02) { ctx.fillStyle = C.limeDeep; rr(ctx, 500, y + 22, Math.max(44, 600 * p), 44, 22); ctx.fill(); }
    });
    if (!pressed) { ctx.fillStyle = C.wine; rr(ctx, 70, 560, 460, 120, 60); ctx.fill(); txt(ctx, 'Run overnight', 300, 640, `800 52px ${SANS}`, '#ffffff', 'center'); }
    else { ctx.fillStyle = C.lime; rr(ctx, 70, 560, 460, 120, 60); ctx.fill(); txt(ctx, 'Running', 300, 640, `800 52px ${SANS}`, C.ink, 'center'); }
  };
  const t = canvasTex(1200, 760, draw(false, 0)); let cur = '';
  t.set = (pressed, k) => { const q = `${pressed}${Math.round(clamp(k) * 120)}`; if (q !== cur) { cur = q; t.redraw(draw(pressed, Math.round(clamp(k) * 120) / 120)); } };
  return t;
}

export function makeStory({ scene, office }) {
  const S = new THREE.Group(); S.name = 'story'; scene.add(S);   // at the world origin: the children are in world units
  const { mugO, owner, chair, CHAIR_O, OWNER_O, lapO, lampO, lampOL, lampsOn, phone, phoneT, phoneCard, photoO, officeClock, officeSky, skies, keysAt, blinkAt } = office;

  // ---- the desk and what was on it, moved for this cut ----
  office.desk.scale.set(LAY.desk[0], 1, LAY.desk[1]); office.desk.position.z = 1.75 * (LAY.desk[1] - 1);
  photoO.name = 'photo-frame'; photoO.position.set(LAY.frame[0], DH, LAY.frame[1]); photoO.rotation.y = LAY.frame[2]; photoO.scale.setScalar(LAY.frameScale);
  phone.position.set(LAY.phone[0], DH, LAY.phone[1]); phone.rotation.y = LAY.phone[2]; phone.scale.setScalar(1.15);
  // the new photo, ready to slide into the office frame at the end (as the end frame's in day.js)
  const newPhoto = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 1.3), mat('#ffffff', { map: T3.photoTex('new'), roughness: 0.6 }));
  photoO.userData.tilt.add(newPhoto);
  // at night the lamp is far from the frame: the photos are lit a little from within so they read (both the same)
  for (const ph of [photoO.userData.ph, newPhoto]) { ph.material = ph.material.clone(); ph.material.emissive = new THREE.Color('#ffffff'); ph.material.emissiveMap = ph.material.map; ph.material.emissiveIntensity = 0; }
  const nightSky = nightSkyTex();
  // fur r4: the moon and the sun as discs that face the camera, their glows, and the hills in front (all-night only)
  const skyPlane = (map, w, h, order) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    m.renderOrder = order; m.visible = false; m.userData.noCast = true; S.add(m); return m; };
  const SKY_W = officeSky.geometry.parameters.width, SKY_H = officeSky.geometry.parameters.height;
  const MOON_R = 0.53, SUN_R = 0.59;   // world radii of the discs (the r3 moon was 27 and the sun 30 of the picture's 512)
  const moonGlow = skyPlane(glowTexOf('230,236,255', 0.45), MOON_R * 4.6, MOON_R * 4.6, 1), moonDisc = skyPlane(discTex('moon'), MOON_R * 2 / 0.94, MOON_R * 2 / 0.94, 2);
  const sunGlow = skyPlane(glowTexOf('255,214,140', 0.95), SUN_R * 7.3, SUN_R * 7.3, 1), sunDisc = skyPlane(discTex('sun'), SUN_R * 2 / 0.94, SUN_R * 2 / 0.94, 2);
  const hillsM = new THREE.Mesh(new THREE.PlaneGeometry(SKY_W, SKY_H), new THREE.MeshBasicMaterial({ map: nightSky.hills, transparent: true, depthWrite: false }));
  hillsM.renderOrder = 3; hillsM.visible = false; officeSky.add(hillsM); hillsM.position.z = 0.12;
  const camQ0 = new THREE.Quaternion();
  const NOGLOW = typeof location !== 'undefined' && new URLSearchParams(location.search).has('noglow');   // (a check: the discs alone)
  const NODISC = typeof location !== 'undefined' && new URLSearchParams(location.search).has('nodisc');   // (a check: the sky without them)
  // Fur r4, slice 2 (the seat: "the moon's glow is cut by a straight slanted edge"): a plane that faces the camera, set
  // 0.05 in front of the sky picture, which the camera sees at a slant, went through the sky on its far side, and that
  // part failed the depth test against the sky: a straight edge across the glow. Each disc and glow now slides toward the
  // camera along its own line of sight, scaled by the same factor (so it is drawn exactly as before), until its whole
  // round extent stands in front of the sky (by SKY_GAP); it stays well behind the wall and the window frame.
  const SKY_GAP = 0.03, camP0 = V(0, 0, 0), qSky = new THREE.Quaternion(), rL = V(0, 0, 0), uL = V(0, 0, 0), cL = V(0, 0, 0), pL = V(0, 0, 0);
  const placeDiscs = (km, ks, cam) => {
    cam.getWorldQuaternion(camQ0); cam.getWorldPosition(camP0); officeSky.updateMatrixWorld();
    officeSky.getWorldQuaternion(qSky).invert();
    rL.set(1, 0, 0).applyQuaternion(camQ0).applyQuaternion(qSky); uL.set(0, 1, 0).applyQuaternion(camQ0).applyQuaternion(qSky);
    const tilt = Math.hypot(rL.z, uL.z);   // how far a round plane facing the camera leans out of the sky's plane, a unit of radius
    cL.copy(camP0); officeSky.worldToLocal(cL);
    const mo = km < 1, so = ks > 0;
    for (const [m, on, px, dz] of [[moonGlow, mo, nightSky.moonAt(km), 0.05], [moonDisc, mo, nightSky.moonAt(km), 0.08], [sunGlow, so, nightSky.sunAt(ks), 0.05], [sunDisc, so, nightSky.sunAt(ks), 0.08]]) {
      m.visible = on && !(NOGLOW && (m === moonGlow || m === sunGlow)) && !NODISC;
      if (!on) continue;
      const h0 = m.geometry.parameters.width / 2;
      pL.set((px[0] / 512 - 0.5) * SKY_W, (0.5 - px[1] / 512) * SKY_H, dz);
      const k = Math.min(1, (cL.z - SKY_GAP) / (cL.z - dz + h0 * tilt));   // the point k of the way from the camera to the sky point
      pL.sub(cL).multiplyScalar(k).add(cL);
      m.position.copy(officeSky.localToWorld(pL)); m.quaternion.copy(camQ0); m.scale.setScalar(k);
      m.userData.skyGap = [pL.z - k * h0 * tilt, pL.z + k * h0 * tilt];   // (a check: its nearest and farthest point from the sky)
    }
    hillsM.visible = true;
  };
  const hideDiscs = () => { moonGlow.visible = moonDisc.visible = sunGlow.visible = sunDisc.visible = hillsM.visible = false; };
  // the light through the window (all-night): a spot light outside the window with the panes as its map
  const OWIN_C = L(6.6, 5.0, -5.0);
  const winLight = new THREE.SpotLight('#cfd8ff', 0, 60, 0.2, 0.15, 0); winLight.map = paneTex(); winLight.castShadow = true;
  winLight.shadow.mapSize.set(1024, 1024); winLight.shadow.bias = -0.0004; winLight.shadow.normalBias = 0.03; winLight.shadow.camera.near = 4; winLight.shadow.camera.far = 60;
  S.add(winLight, winLight.target);
  const moonCol = new THREE.Color('#c9d4ff'), sunCol = new THREE.Color('#ffc46e');
  // where the light comes from, as seen out of the window: az + is to the window's right (the room's +x), el up
  const placeWin = (az, el, col, k) => {
    const s = V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), D = 14;
    winLight.position.copy(OWIN_C).addScaledVector(s, D); winLight.target.position.copy(OWIN_C).addScaledVector(s, -6); winLight.target.updateMatrixWorld();
    winLight.angle = Math.atan(2.1 / D); winLight.color.copy(col); winLight.intensity = k;
  };

  // ---- the pile: in the scene itself, since feed() works in world space ----
  const R = rng(57);
  const docNames = ['Invoice', 'Quote', 'Letter', 'Report', 'Fee sheet', 'To do', 'Minutes', 'Drawing list'];
  const pile = Array.from({ length: PILE_N }, (_, i) => {
    const c = card(1.0, 1.4, { d: 0.02, r: 0.03, tex: T.docTex(docNames[i % 8], i + 70) });
    c.userData.from = L(P0[0] + (R() - 0.5) * 0.55, DH + 0.015 + i * 0.04, P0[1] + (R() - 0.5) * 0.4);
    c.userData.yaw = (R() - 0.5) * 1.1; c.name = `pile-${i}`; S.add(c); return c;
  });
  // the one more enquiry (9:48 pm), a teal envelope with "New enquiry" on it. It lies tilted up toward the front
  // (ENQ_TILT), its back edge on the pile's uneven top, so the words read to the camera.
  const enq = card(3.0, 2.0, { d: 0.09, r: 0.12, color: C.teal, tex: T.enquiryTex() }); enq.name = 'enquiry'; S.add(enq);
  const ENQ_S = 0.6, ENQ_TILT = 0.42, ENQ_YAW = 0.12;
  const enqRest = () => L(P0[0] + 0.05, DH + 0.06 + PILE_N * 0.04, P0[1] + 0.1);
  const enqLie = () => enqRest().add(V(0, Math.sin(ENQ_TILT) * 1.0 * ENQ_S, 0));   // its middle, lifted by the tilt

  // ---- the in-tray (day.js's, smaller): on the desk at night ----
  const tray = new THREE.Group(); tray.position.copy(L(LAY.tray[0], DH, LAY.tray[1])); tray.rotation.y = 0.06; tray.scale.setScalar(LAY.trayScale); S.add(tray);
  { const wm = mat(C.white, { roughness: 0.7 });
    for (const [w, h, d, x, y, z] of [[3.6, 0.12, 2.6, 0, 0.06, 0], [3.6, 0.9, 0.12, 0, 0.45, 1.24], [3.6, 0.9, 0.12, 0, 0.45, -1.24], [0.12, 0.9, 2.6, 1.74, 0.45, 0], [0.12, 0.9, 2.6, -1.74, 0.45, 0]]) { const m = new THREE.Mesh(box(w, h, d, 0.05), wm); m.position.set(x, y, z); tray.add(m); }
    const pl = card(2.2, 0.4, { d: 0.02, r: 0.06, tex: T.plateTex('In') }); pl.position.set(0, 0.45, 1.31); tray.add(pl);
    const R2 = rng(21); for (let i = 0; i < 5; i++) { const c = card(1.0, 1.4, { d: 0.02, r: 0.03, tex: T.docTex(['Letter', 'Invoice', 'Quote'][i % 3], i + 9) }); c.position.set((R2() - 0.5) * 1.6, 0.14 + i * 0.1, (R2() - 0.5) * 0.7); c.rotation.set(-HALF, (R2() - 0.5) * 0.8 + HALF, 0, 'YXZ'); tray.add(c); }
    shadowed(tray); }

  // ---- fur r4 (Meow: "the desk could use some other decorations that could show the "business" of works stacking up"):
  // in the drawers' place, on the floor against the desk's front at its right half (clear of where the owner and the
  // rep stand, of the helpers' path and of the captions), archive boxes with folders and loose sheets, a waste bin full
  // of paper balls, and sticky notes along the desk's front edge. There while the work piles up; gone once it is done.
  const PILEUP_VIEWS = ['night-desk', 'all-night', 'handshake', 'handover', 'press-one', 'go'];
  const pileup = new THREE.Group(); pileup.name = 'pileup'; S.add(pileup);
  const BALLS = [];
  { const FZ = 1.55 * LAY.desk[1] + office.desk.position.z + 0.08;   // the front panel's face (office local z)
    const board = mat('#e6d3a8', { roughness: 0.85 }), boardD = mat('#d6bd8a', { roughness: 0.85 }), paper = mat('#f6f3ea', { roughness: 0.9 });
    const labelT = canvasTex(256, 128, (ctx, w, h) => { ctx.fillStyle = '#f7f2e4'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = C.wine; ctx.fillRect(0, 0, w, 18);
      txt(ctx, 'P-0412', w / 2, 92, `400 54px ${SERIF}`, C.ink, 'center'); });
    const archive = (w, h, d, label) => {
      const g = new THREE.Group();
      const b = new THREE.Mesh(box(w, h * 0.86, d, 0.03), board); b.position.y = h * 0.43; g.add(b);
      const lid = new THREE.Mesh(box(w + 0.06, h * 0.2, d + 0.06, 0.03), boardD); lid.position.y = h * 0.9; g.add(lid);
      const hole = new THREE.Mesh(box(w * 0.22, h * 0.07, 0.02, 0.03), mat('#a88d5c')); hole.position.set(0, h * 0.62, d / 2 + 0.005); g.add(hole);
      if (label) { const l = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.42, w * 0.21), mat('#ffffff', { map: labelT, roughness: 0.8 })); l.position.set(0, h * 0.36, d / 2 + 0.006); g.add(l); }
      return g;
    };
    // two boxes stacked (the top one turned a little and set back), a third open beside them with folders standing in it
    const A = archive(1.3, 0.92, 0.95, true); A.name = 'box-low'; A.position.copy(L(3.25, 0, FZ + 0.62)); A.rotation.y = 0.06; pileup.add(A);
    const B = archive(1.2, 0.82, 0.9, true); B.name = 'box-top'; B.position.copy(L(3.18, 0.92, FZ + 0.6)); B.rotation.y = -0.16; pileup.add(B);
    const Cb = new THREE.Group(); Cb.name = 'box-open'; Cb.position.copy(L(1.85, 0, FZ + 0.7)); Cb.rotation.y = 0.22; pileup.add(Cb);
    { const b = new THREE.Mesh(box(1.15, 0.78, 0.9, 0.03), board); b.position.y = 0.39; Cb.add(b);
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.24), mat('#ffffff', { map: labelT, roughness: 0.8 })); lab.position.set(0, 0.36, 0.456); Cb.add(lab);
      [[C.manila, -0.3, 0.12, -0.12], ['#8a4a5a', -0.05, 0.2, 0.05], [C.teal, 0.22, 0.08, 0.16], [C.manila, 0.38, 0.15, -0.05]].forEach(([c, x, up, tilt]) => {
        const f = new THREE.Mesh(box(0.05, 0.75, 0.72, 0.02), mat(c, { roughness: 0.8 })); f.position.set(x, 0.62 + up, 0); f.rotation.z = tilt; Cb.add(f); }); }
    // loose sheets on the floor round them, and one leaning on the stack
    const R = rng(404);
    [[2.55, FZ + 1.35, 0.6], [4.05, FZ + 1.3, -0.4], [1.2, FZ + 1.3, 1.1], [3.7, FZ + 1.6, 0.2]].forEach(([x, z, yaw], i) => {
      const sh = card(0.62, 0.86, { d: 0.012, r: 0.02, tex: T.docTex(['Letter', 'Invoice', 'To do', 'Quote'][i], 120 + i) }); sh.position.copy(L(x, 0.008 + i * 0.002, z)); sh.rotation.set(-HALF, yaw + (R() - 0.5) * 0.2, 0, 'YXZ'); sh.name = `floor-sheet-${i}`; pileup.add(sh); });
    // fur r6 (Meow's note on r5, "a paper piercing the box"): r5's sheet (at 2.42, 0.42, FZ + 1.08, tilted 0.35, turned
    // 0.3) stood 0.23 into the stacked box and 0.06 into the open one. It now leans on the lower stacked box: its top
    // back edge 0.004 off the lid's front (A's local z 0.505, at height 0.80), its foot on the floor sheet under it
    // (0.026), left of the box's label (its right edge at A's local x -0.36, the label from -0.27), the left part past
    // the box's corner, in front of the open box (check-pierce.mjs: nothing it passes into)
    const lean = card(0.62, 0.86, { d: 0.012, r: 0.02, tex: T.docTex('Report', 131) });
    { const yB = 0.026, yT = 0.80, th = Math.acos((yT - yB) / 0.86), at = V(-0.67, yB + 0.43 * Math.cos(th), 0.505 + 0.004 + 0.43 * Math.sin(th));
      lean.position.copy(A.position).add(at.applyAxisAngle(V(0, 1, 0), A.rotation.y)); lean.rotation.set(-th, A.rotation.y, 0, 'YXZ'); }
    lean.name = 'leaning-sheet'; pileup.add(lean);
    // the waste bin, full of paper balls (all-night: it fills through the night)
    const bin = new THREE.Group(); bin.name = 'bin'; bin.position.copy(L(4.55, 0, FZ + 0.62)); pileup.add(bin);
    { const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.86, 32, 1, true), mat(C.wine, { roughness: 0.6, side: THREE.DoubleSide })); wall.position.y = 0.43; bin.add(wall);
      const bot = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), mat(C.wine)); bot.rotation.x = -HALF; bot.position.y = 0.02; bin.add(bot);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 32), mat('#7a3a49')); rim.rotation.x = HALF; rim.position.y = 0.86; bin.add(rim);
      const ballG = (seed) => { const g = new THREE.IcosahedronGeometry(0.15, 1), p = g.attributes.position, r = rng(seed);
        for (let i = 0; i < p.count; i++) { const k = 0.82 + r() * 0.36; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
      [[0, 0.55, 0], [-0.17, 0.62, 0.1], [0.16, 0.66, -0.08], [0.02, 0.8, 0.12], [-0.12, 0.88, -0.1], [0.18, 0.9, 0.12], [0.0, 1.0, -0.02], [0.52, 0.12, 0.25]].forEach(([x, y, z], i) => {
        const b = new THREE.Mesh(ballG(70 + i), paper); b.position.set(x, y, z); b.rotation.set(i, i * 2, 0); bin.add(b); BALLS.push(b); }); }
    // sticky notes along the desk top's front edge, hanging over it
    const TOPZ = 1.75 * LAY.desk[1] + office.desk.position.z + 0.012;
    // (on the right half only, above the boxes: on the left half they stood just over go's caption)
    [[0.7, C.lime, 0.08], [1.55, '#f7c9d2', -0.1], [2.15, C.cream, 0.05], [3.3, C.lime, -0.06], [3.95, C.manila, 0.12], [4.6, '#f7c9d2', -0.04]].forEach(([x, c, rz]) => {
      const n = new THREE.Mesh(box(0.34, 0.34, 0.012, 0.01), mat(c, { roughness: 0.85 })); n.position.copy(L(x, DH - 0.2, TOPZ)); n.rotation.z = rz; n.name = 'sticky'; pileup.add(n); });
    shadowed(pileup); }
  pileup.visible = false;

  // ---- the button (pass 5): no words; the Cavies mark large on the cap, upright to the camera; nothing on the base ----
  // Its shape, size and place are pass 4's. CAP: the cap's colours (T3.CAPS), ?cap=a|b|c on the page (the sheet only;
  // a, the wine cap, is the film's).
  const CAP = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('cap')) || 'a', CAPK = T3.CAPS[CAP] || T3.CAPS.a;
  const BTN = L(LAY.button[0], DH, LAY.button[1]), BS = LAY.buttonScale;
  const button = new THREE.Group(); button.name = 'button'; button.position.copy(BTN); button.scale.setScalar(BS); S.add(button);
  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.04, 0.3, 64), mat(C.white)); bBase.position.y = 0.15; button.add(bBase);
  const bCap = new THREE.Group(); button.add(bCap);
  const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.8, 0.34, 64), mat(CAPK.side, { roughness: 0.45 })); capM.position.y = 0.17; bCap.add(capM);
  const capTop = new THREE.Mesh(new THREE.CircleGeometry(0.74, 64), mat('#ffffff', { map: T3.capTex(CAP), roughness: 0.45 }));
  capTop.rotation.set(-HALF, 0, 0); capTop.position.y = 0.343; capTop.userData.noCast = true; bCap.add(capTop);
  // the rim: a thin bead round the cap's top edge, in the side's colour; at the press it glows lime and stays soft-lit
  // through 'go' (an opaque mesh, so it is in the depth pass like the cap)
  const rimCol = new THREE.Color(CAPK.side), limeCol = new THREE.Color(C.lime);
  const rimM = new THREE.MeshStandardMaterial({ color: rimCol.clone(), emissive: C.lime, emissiveIntensity: 0, roughness: 0.4 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.775, 0.032, 12, 96), rimM); rim.rotation.x = -HALF; rim.position.y = 0.335; bCap.add(rim);
  const markTex = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}mark-symbol-paper.png`); markTex.colorSpace = THREE.SRGBColorSpace;
  markTex.repeat.set(896 / 1024, 800 / 1024); markTex.offset.set(64 / 1024, 128 / 1024);   // the kit's symbol by its ink box (the lid's decal, paper on wine)
  const markMat = new THREE.MeshStandardMaterial({ map: markTex, transparent: true, roughness: 0.6 });
  shadowed(button); rim.castShadow = false;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.0, 96), new THREE.MeshBasicMaterial({ color: C.limeDeep, transparent: true, opacity: 0, depthWrite: false }));
  ring.rotation.x = -HALF; ring.position.set(BTN.x, DH + 0.02, BTN.z); ring.scale.setScalar(BS); S.add(ring);
  // the press's magic (pass 5), each a scene object: one ring out across the desk, a soft lime pool on the desk round the
  // base, and sparkles that rise round the button. The ring and the pool lie flat on the desk (the desk's own depth is
  // under them); the sparkles are opaque little stars, so they write depth and a fur paw is hidden only where a
  // sparkle is truly in front of it. They fade by shrinking, never by opacity, so they stay in the depth pass.
  const GLOW_I = 0.3;   // the Blender-only lime lamp at the cap (lamps, below): its three.js intensity at the full glow
  const glowTex = canvasTex(256, 256, (ctx, w, h) => { const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: C.limeDeep, map: glowTex, transparent: true, opacity: 0, depthWrite: false }));
  pool.rotation.x = -HALF; pool.position.set(BTN.x, DH + 0.012, BTN.z); pool.scale.setScalar(BS * 2.7); pool.userData.noCast = true; S.add(pool);
  const ringTex = canvasTex(512, 512, (ctx, w, h) => { const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.43, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.62, 'rgba(255,255,255,0.9)'); g.addColorStop(0.78, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); });
  const magicRing = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: C.limeDeep, map: ringTex, transparent: true, opacity: 0, depthWrite: false }));
  magicRing.rotation.x = -HALF; magicRing.position.set(BTN.x, DH + 0.022, BTN.z); magicRing.userData.noCast = true; S.add(magicRing);
  const starShape = (() => { const sh = new THREE.Shape(), n = 4, ro = 1, ri = 0.26;
    for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + HALF, r = i % 2 ? ri : ro; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    return sh; })();
  const starGeo = new THREE.ShapeGeometry(starShape);
  // story fur r2 (Meow: "the press magic can be slightly more visible"): ten sparkles, half as large again, each alive
  // about 0.8 s (was eight, about 0.47 s)
  const SPARK_N = 10, SR = rng(88);
  const sparks = Array.from({ length: SPARK_N }, (_, i) => {
    const m = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: i % 3 === 1 ? '#fffbe8' : C.lime, side: THREE.DoubleSide, toneMapped: false }));
    m.userData.noCast = true; m.visible = false; S.add(m);
    const ang = (i / SPARK_N) * Math.PI * 2 + (SR() - 0.5) * 0.5;
    m.userData.s = { ang, r: BS * (0.95 + SR() * 0.35), y0: 0.3 + SR() * 0.2, rise: 0.35 + SR() * 0.25, t0: 0.03 + SR() * 0.1, life: 0.72 + SR() * 0.16, size: 1.5 * (0.062 + SR() * 0.035), spin: (SR() - 0.5) * 1.2 };
    return m;
  });

  // ---- round 3: the Cavies rep and its case ----
  // The rep: a stand-in built as the family's are (family.js), the owner's size, in the mark's coat. No name on screen.
  const rep = figure('rep'); office.G.add(rep); rep.visible = false;
  // The case: wine, a lid hinged at the back, a handle at the back edge, the small Cavies mark on the lid. Lying flat on
  // the desk it opens toward the camera; carried, it hangs from the handle with the lid (and the mark) to the front.
  const CW = 1.3, CH = 0.32, CD = 0.9;
  const caseG = new THREE.Group(); caseG.name = 'case'; caseG.userData.heldBy = 'rep'; S.add(caseG); caseG.visible = false;   // (names and heldBy: pierce.js)
  const caseBody = new THREE.Group(); caseG.add(caseBody);   // its origin: the middle of the bottom
  { const wine = mat(C.wine, { roughness: 0.5 }), lining = mat('#f4ead8', { roughness: 0.9 });
    const bot = new THREE.Mesh(box(CW, 0.06, CD, 0.03), wine); bot.position.y = 0.03; caseBody.add(bot);
    for (const [w, d, x, z] of [[CW, 0.06, 0, CD / 2 - 0.03], [CW, 0.06, 0, -CD / 2 + 0.03], [0.06, CD, CW / 2 - 0.03, 0], [0.06, CD, -CW / 2 + 0.03, 0]]) { const m = new THREE.Mesh(box(w, CH, d, 0.03), wine); m.position.set(x, CH / 2, z); caseBody.add(m); }
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(CW - 0.12, CD - 0.12), lining); inner.rotation.x = -HALF; inner.position.y = 0.065; caseBody.add(inner);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 10, 24, Math.PI), mat(C.ink, { roughness: 0.5 })); handle.position.set(0, CH * 0.55, -CD / 2 - 0.02); handle.rotation.set(HALF, 0, 0); caseBody.add(handle);
    shadowed(caseBody); }
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, CH, -CD / 2); caseBody.add(lidPivot);
  { const lid = new THREE.Mesh(box(CW, 0.07, CD, 0.03), mat(C.wine, { roughness: 0.5 })); lid.position.set(0, 0.035, CD / 2); lidPivot.add(lid);
    const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34 * 800 / 896), markMat); lm.rotation.x = -HALF; lm.position.set(CW * 0.28, 0.074, CD / 2 + 0.12); lm.userData.noCast = true; lidPivot.add(lm);
    shadowed(lidPivot); lm.castShadow = false; }
  const CASE_AT = L(LAY.case[0], DH, LAY.case[1]);

  // ---- round 3: the phone in the owner's paw at 9:00 AM (the call): the desk phone's body, a call on its screen ----
  const callT = T3.callTex();
  const callPhone = card(0.86, 1.56, { d: 0.08, r: 0.13, tex: callT, color: '#2a2226' }); S.add(callPhone); callPhone.visible = false; callPhone.name = 'call-phone'; callPhone.userData.heldBy = 'paw';
  callPhone.userData.face.material = new THREE.MeshStandardMaterial({ color: '#ffffff', map: callT, emissive: '#ffffff', emissiveMap: callT, emissiveIntensity: 0.85, roughness: 0.4 });
  const CALL_AT = L(1.7, DH + 1.55, 2.0), CALL_YAW = 0.2;
  const CALL_PAW = [0.06, -0.48, -0.68], CALL_DIR = [0.8, -1.38, 0.82];   // the holding paw in the phone's frame, and its forearm's way

  // ---- the list: the five stations' props, one at a time, at the work spot ----
  const W = L(LAY.work[0], DH, LAY.work[1]);
  const stand = (tex, w, h, scale) => {
    const g = new THREE.Group(); g.position.copy(W); g.rotation.y = 0.12; g.scale.setScalar(scale); S.add(g);
    const c = card(w, h, { d: 0.04, r: 0.05, tex }); c.position.set(0, h / 2 + 0.14, 0); c.rotation.x = -0.2; g.add(c);
    const base = new THREE.Mesh(box(w + 0.28, 0.14, 0.7, 0.05), mat(C.wine)); base.position.set(0, 0.07, -0.1); g.add(base);
    return shadowed(g);
  };
  const propTex = T.proposalTex(), repTex = T2.reportTex(), gridTex = T2.gridTex({ totals: true }), invTex = T2.invoiceTex();
  const draftS = stand(propTex, 1.62, 2.26, 0.95), reportS = stand(repTex, 1.9, 2.64, 0.82), sheetS = stand(gridTex, 3.3, 2.2, 0.72), invS = stand(invTex, 1.8, 2.18, 0.95);
  sheetS.position.x += 0.35;   // (fur pass: the sheet 0.35 right and the folder below 0.1 right, so the helper's face beside each is clear)
  const fileF = folder(2.5, 1.8, { frontTex: T.folderLabelTex('P-0412', '14 Harbour Lane'), tabX: -0.62, d: 0.1 }); fileF.position.copy(W).add(V(0.1, 0, 0)); fileF.rotation.y = 0.12; fileF.scale.setScalar(0.75); S.add(fileF);
  const fileDocs = [0, 1].map((i) => { const a = card(0.7, 0.98, { d: 0.02, r: 0.03, tex: T.docTex(i ? 'Brief' : 'Plans', 3 + i) }); S.add(a); return a; });
  const invFolder = folder(2.2, 1.5, { color: '#8a4a5a', tabX: -0.5, tabW: 0.95, tabTex: T.tabTex('Invoices', C.wine, '#ffffff'), d: 0.1 });
  invFolder.position.copy(W).add(V(-1.9, 0, -1.6)); invFolder.rotation.y = 0.3; invFolder.scale.setScalar(0.7); S.add(invFolder);
  const invCopy = card(0.8, 1.0, { d: 0.02, r: 0.03, tex: T.docTex('Invoice', 4) }); S.add(invCopy);
  Object.entries({ draftS, reportS, sheetS, invS, fileF, invFolder }).forEach(([k, o]) => { o.name = k; });
  const listProps = { 'list-draft': [draftS], 'list-file': [fileF], 'list-report': [reportS], 'list-sheet': [sheetS], 'list-invoice': [invS, invFolder] };

  // ---- the send card ----
  const sendTex = T.confirmTex('Send P-0412 to Dana?', 'Fee proposal · 14 Harbour Lane', 'Send', 'Sent');
  const sendCard = card(3.0, 1.44, { d: 0.05, r: 0.12, tex: sendTex }); S.add(sendCard);
  const SEND_AT = L(0.45, DH + 1.95, 0.4), SEND_S = 0.8;

  // ---- r9: the reply under the Sent card ('yes', the view 'reply') ----
  const replyCard = card(3.0, 1.08, { d: 0.05, r: 0.12, tex: T.replyTex() }); replyCard.name = 'reply-card'; S.add(replyCard); replyCard.visible = false;
  // ---- r9: in 'next' the button stands at the owner's right paw, left of the laptop, where a seated paw reaches it ----
  const BTN_N = L(-1.6, DH, -0.35);
  // r9 fur (must 1): in 'next' the envelope comes to rest on the desk, its bottom edge on the desk top and its back
  // leaning on the back of the laptop's lid, so its label faces the camera. The pile's place has nothing to lean on,
  // and lying flat there, seen from this low camera, its label could not be read; leaning anywhere near it, it stood
  // in front of the photo frame. NEXT_X: its middle (office x), on the lid's right part, clear of the button and the
  // frame. NEXT_LEAN: the envelope's angle up from the desk. nextRest(lean) turns it about its bottom edge.
  const NEXT_X = 0.5, NEXT_LEAN = 1.22, NEXT_H = 2.0 * 0.6;
  let nextB = null;
  const nextRest = (lean) => {
    const u = V(0, Math.sin(lean), -Math.cos(lean));
    if (!nextB) {
      const hg = lapO.userData.hinge; lapO.updateMatrixWorld(true);
      const p0 = hg.localToWorld(V(0, 0, 0.03)), n = hg.localToWorld(V(0, 0, 1.03)).sub(p0).normalize();
      const uR = V(0, Math.sin(NEXT_LEAN), -Math.cos(NEXT_LEAN));
      // the bottom back edge B on the desk; its top back edge B + H u on the lid's back: (B + H u - p0) . n = 0
      nextB = L(NEXT_X, DH, 0); nextB.z = p0.z + (-(nextB.x - p0.x) * n.x - (nextB.y - p0.y) * n.y - NEXT_H * uR.dot(n)) / n.z;
    }
    return nextB.clone().addScaledVector(u, NEXT_H / 2);
  };

  // ---- round 3: the overnight card over the laptop ----
  const ovTex = overnightTex();
  const ovCard = card(3.0, 1.9, { d: 0.05, r: 0.12, tex: ovTex }); S.add(ovCard); ovCard.visible = false;
  const OV_AT = L(-0.75, DH + 2.0, 0.7), OV_S = 1.1;

  // ---- the overnight runs, a little screen on the desk at the front left ('done') ----
  const runT = runTex();
  const runG = new THREE.Group(); runG.position.copy(L(LAY.run[0], DH, LAY.run[1])); runG.rotation.y = LAY.run[2]; runG.scale.setScalar(LAY.runScale); S.add(runG); runG.name = 'clr-screen';
  { const scr = card(2.2, 1.12, { d: 0.08, r: 0.1, tex: runT, back: C.tower }); scr.position.y = 1.4; scr.rotation.x = -0.1; runG.add(scr);
    scr.userData.face.material = new THREE.MeshStandardMaterial({ color: '#ffffff', map: runT, emissive: '#ffffff', emissiveMap: runT, emissiveIntensity: 0.9, roughness: 0.4 });
    const stem = new THREE.Mesh(box(0.16, 0.9, 0.12, 0.04), mat(C.tower)); stem.position.set(0, 0.45, -0.04); runG.add(stem);
    const foot = new THREE.Mesh(box(0.9, 0.08, 0.5, 0.03), mat(C.tower)); foot.position.y = 0.04; runG.add(foot); shadowed(runG); runG.userData.scr = scr; }
  // fur r5 (note B, the check): the screen's text block, the title, the three rows, their bars and ticks (runTex: canvas
  // x 60 to 1035, y 20 to 490 of 1100 x 560, on kit.js card's face: 2.16 x 1.08 at z 0.083), as four corners, in world space; the empty strip below
  // the last row is left out (a helper may cross it)
  const runBlock = () => { runG.updateMatrixWorld(true); const sc = runG.userData.scr, u = (x) => -1.08 + (x / 1100) * 2.16, v = (y) => 0.54 - (y / 560) * 1.08;
    return [[60, 20], [1035, 20], [1035, 490], [60, 490]].map(([x, y]) => sc.localToWorld(V(u(x), v(y), 0.083))); };
  // round 2's warm bounce light for its night desk; no shot of round 3 uses it (it stays at 0, in the state's lamps)
  const bounce = new THREE.PointLight('#ffdcae', 0, 10, 1.6); bounce.position.copy(L(-2.6, DH + 1.2, 3.9)); S.add(bounce);
  // the fur pass (5 Dec 2026): two lamps for the Blender side only, so the fur takes the light the room has. The window
  // light of all-night (the spot outside the window, in the scene; `fill`: the mean light inside the panes' square, the
  // bars taken out, and the panes' half width over the cone's, for Blender's round spot). The press's lime glow: a point light at the
  // button's cap that is never added to the scene (the plates stay as they are), on with the rim's glow in press-one.
  const glowL = new THREE.PointLight(C.lime, 0, 3, 2);
  const lamps = [{ name: 'office desk lamp bounce', set: 'office', light: bounce, on: () => 0 },
    { name: 'office window light', set: 'office', light: winLight, on: () => (winLight.visible ? 1 : 0), fill: [0.88, 0.734] },
    { name: 'button glow', set: 'office', light: glowL, on: () => (glowL.intensity > 0 ? 1 : 0) }];
  const stampT = T.stampTex();
  const RUN_SRC_Y = 0.95, RUN_LIFT = 0.4;   // fur r6: where the results leave the screen (its local y) and the arc's lift
  const results = [1, 2, 3].map((n) => {
    const s = card(1.0, 1.4, { d: 0.02, r: 0.04, tex: T.resultTex(n) });
    const st = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), new THREE.MeshStandardMaterial({ map: stampT, transparent: true, roughness: 0.6, emissive: C.lime, emissiveMap: stampT, emissiveIntensity: 0.25 }));
    st.position.set(0.15, -0.32, 0.03); st.rotation.z = -0.2; s.add(st); s.userData.stamp = st; s.name = `result-${n}`; S.add(s); return s;
  });

  // ================= cameras: [target x, y, z, distance, azimuth, elevation], start and end =================
  const o = (x, y, z) => [O.x + x, O.y + y, O.z + z];
  // fur r4 (note 4): the handshake aimed 0.32 higher (was 2.7), so the door's top sits 29 px lower, as far under the
  // caption's baseline as in the handover (33 px both, measured on the frame where the caption is complete)
  const HS_Y = 3.02;
  // the close framing of the photo (shots 3 and 19a): square on to it, as the old end's (day.js), for its new size
  const FC = L(LAY.frame[0], DH + 0.82 * LAY.frameScale, LAY.frame[1]);
  const FAZ = LAY.frame[2] + 0.42, FR = (k) => [FC.x + Math.cos(FAZ) * k, FC.y + 0.05, FC.z - Math.sin(FAZ) * k];
  const fr = [[...FR(1.6), 7.9, FAZ, 0.2], [...FR(1.6), 7.6, FAZ, 0.2]];
  const NIGHT = [[...o(0.5, 3.9, -0.6), 26.0, 0.06, 0.13], [...o(-0.9, 3.5, 0.45), 13.4, 0.07, 0.15]];   // shot 1
  // pass 5: aimed 0.35 to the left (was 1.8), so with the button gone the finished thing and the helper sit a little
  // further right and the lower right is not an empty hole
  const LISTCAM = [[...o(1.45, DH + 0.95, 0.85), 9.6, -0.12, 0.22], [...o(1.45, DH + 0.95, 0.85), 9.2, -0.12, 0.22]];
  const CAM = {
    'night-desk': NIGHT, 'photo-end': fr,
    // the split (pass 4): each half is the middle 956 pixels of its own full frame. The left: home at 9:47 PM, the
    // dinner shot's room and side of the table (az 0), further back and higher so the empty chair, its plate, the
    // child and the partner are all whole in the strip. The right: the photo, square on, whole and large.
    'home-wait': [[K.x - 0.75, 2.4, K.z - 0.3, 39.5, 0.0, 0.5], [K.x - 0.75, 2.4, K.z - 0.3, 38.3, 0.0, 0.5]],
    photo: [[...FR(0), 8.1, FAZ, 0.2], [...FR(0), 7.8, FAZ, 0.2]],
    // all-night: shot 1's first framing, held still (only the sky, the light and the clock run)
    'all-night': [NIGHT[0], NIGHT[0]],
    // the call: close on the phone in the paw, the photo frame behind it on the right
    // (pass 4: aimed 0.25 lower, so the phone sits higher and the caption under it is clear of it and the forearm)
    call: [[CALL_AT.x + 0.5, CALL_AT.y - 0.3, CALL_AT.z, 6.9, 0.22, 0.1], [CALL_AT.x + 0.5, CALL_AT.y - 0.3, CALL_AT.z, 6.6, 0.22, 0.1]],
    // the handshake: in front of the desk's left half, the pile and its envelope at the right
    handshake: [[...o(-1.4, HS_Y, 3.4), 23.5, 0.04, 0.1], [...o(-1.4, HS_Y, 3.4), 22.8, 0.04, 0.1]],
    // the handover: the desk's left end (the rep and the case) to the button's place at the front right
    handover: [[...o(-2.0, DH + 0.9, 0.6), 23.5, 0.0, 0.2], [...o(-2.0, DH + 0.9, 0.6), 23.0, 0.0, 0.2]],
    'press-one': [[...o(LAY.button[0] - 0.1, DH + 0.5, LAY.button[1] - 0.3), 7.4, 0.32, 0.42], [...o(LAY.button[0] - 0.1, DH + 0.5, LAY.button[1] - 0.3), 6.9, 0.32, 0.41]],
    // go: the helpers at the left, the pile and the button at the right
    go: [[...o(-0.2, DH + 0.5, 1.1), 13.8, -0.03, 0.32], [...o(-0.2, DH + 0.5, 1.1), 13.3, -0.03, 0.32]],
    'send-one': [[...o(1.8, DH + 1.35, -0.8), 9.3, -0.1, 0.5], [...o(1.8, DH + 1.35, -0.8), 8.9, -0.1, 0.5]],
    // r9 'yes': the set of send-one from a little right of it and lower, so the cut reads and the reply has room under
    // the card. The Sent card is no further from the camera than once settled in send-one (depth 7.77 to 7.47 here, 7.81 to 7.45 there), so no line on it is smaller
    // than send-one's smallest; aimed under the two cards' middle, so they stand clear of the caption
    reply: [[...o(1.85, DH + 1.3, 0.4), 7.8, 0.12, 0.3], [...o(1.85, DH + 1.3, 0.4), 7.5, 0.12, 0.3]],
    // r9 'next': all-night's framing, held still: the mirror
    next: [NIGHT[0], NIGHT[0]],
    // (pass 4: further back and aimed lower, so the three have room and the button is whole in the frame)
    overnight: [[...o(0.95, DH + 1.2, 0.5), 13.9, 0.02, 0.27], [...o(0.95, DH + 1.2, 0.5), 13.4, 0.02, 0.27]],
    // done (pass 4): the old 5:02 view brought in on the desk's left half, the door, the lamp and the chair, so the
    // overnight screen's heading reads and each helper can be told apart
    'after-evening': [[...o(-2.35, DH + 1.05, 0.2), 17.6, 0.05, 0.15], [...o(-2.35, DH + 1.05, 0.2), 17.0, 0.05, 0.15]],
    'photo-end:2': 'end:2',
  };
  for (const v of LIST) CAM[v] = LISTCAM;
  const SHOWN = { 'photo-end:2': 'Z' }; for (const v of STORY_OFFICE) SHOWN[v] = 'O';

  // ================= the helpers (world x, z; y: they stand on the desk) =================
  const ow = (x, z) => [O.x + x, O.z + z];
  const WT = LAY.wait.map(([x, z]) => ow(x, z));
  // the list's helper in each shot: how far left of the work spot, how far in front of it, heading (round 2's fur pass)
  const LH = { draft: [1.5, -0.2, -1.25], file: [1.55, -0.2, -1.4], report: [1.5, -0.2, -1.25], sheet: [1.5, -0.2, -1.4], invoice: [1.6, -0.2, -1.35] };
  const LIST_CI = { 'list-draft': 2, 'list-file': 0, 'list-report': 2, 'list-sheet': 0, 'list-invoice': 1 };   // which helper works each list shot
  const listPose = (n, k, pop) => { const a = [null, null, null]; a[LIST_CI[n]] = { p: ow(LAY.work[0] - LH[k][0], LAY.work[1] + LH[k][1]), y: DH, f: LH[k][2], pop: [pop] }; return a; };
  // handover: out of the case, the furthest first (lavender, then ginger, then teal), each on its own arc, so no path
  // crosses a helper already down; a hop each once all are down (the wave)
  const HO_T0 = [2.05, 1.8, 1.55], HO_FROM = [[0.2, 0.15], [0.3, -0.15], [0.45, 0.1]];   // r3: -0.25, 0, 0.25 across the case
  const POSE = {
    handover: [0, 1, 2].map((i) => ({ y: DH, arrive: { from: ow(LAY.case[0] + HO_FROM[i][0], LAY.case[1] + HO_FROM[i][1]), to: WT[i], t0: HO_T0[i], fast: true, rise: 0.2, jumpAt: 0.2, jumpDur: 0.5, h: [1.0, 1.2, 1.5][i] }, f: [-0.9, -0.6, -0.35][i], pop: [[3.05], [2.9], [2.75]][i] })),
    // the press: they wait where they landed, out of the close-up, turned toward the button
    'press-one': [0, 1, 2].map((i) => ({ p: WT[i], y: DH, f: [-0.45, -0.25, -0.15][i] })),
    // go (pass 4): the three run in a loose line from the left to the pile, the line slanting from the front left
    // to the back right. The one in front of each is to its left and nearer, so it covers only that one's back, never
    // its face (each faces its way, to the right and a little to the camera). Ginger leads, at the back; lavender in
    // the middle; teal last, in front. They start a little apart (the press close-up did not show them).
    go: [
      // (fur r4: the lines further back, teal's from z 2.1 to 1.5, lavender's from 1.2 to 0.9; r3's in the comment)
      // (fur r7, the check of things through things: r4's lines stood the three 0.3 to 0.54 into each other, and ginger ran
      // 0.51 into the pile face first and 0.26 into the laptop's front. Now ginger stops left of the pile, its nose clear,
      // in front of the laptop; the three 1.65 apart, so the bare bodies are clear and the fur may touch. r4's in the comment)
      { y: DH, path: [ow(-3.85, 1.6), ow(-3.15, 1.6), ow(-2.5, 1.3)], t0: 0.3, t1: 1.75, f0: -0.45, f: -0.75 },   // r4 (-3.0, 1.45) (-2.0, 1.55) (-1.0, 1.45)
      { y: DH, path: [ow(-0.5, 0.68), ow(0.1, 0.8), ow(0.7, 0.85)], t0: 0.0, t1: 1.4, f0: -0.4, f: -0.75 },     // r4 (-1.7, 0.25) (-0.2, 0.35) (1.3, 0.25)
      { y: DH, path: [ow(-2.3, 0.95), ow(-1.55, 1.05), ow(-0.85, 1.05)], t0: 0.15, t1: 1.6, f0: -0.42, f: -0.75 },    // r4 (-2.6, 0.85) (-1.2, 0.95) (0.2, 0.85)
    ],
    'list-draft': listPose('list-draft', 'draft', 1.4), 'list-file': listPose('list-file', 'file', 1.45), 'list-report': listPose('list-report', 'report', 1.4),
    'list-sheet': listPose('list-sheet', 'sheet', 1.4), 'list-invoice': listPose('list-invoice', 'invoice', 1.45),
    // (round 2, group 3) teal and ginger right of the card, turned to it, a hop at "Sent"
    // (fur r7, the check of things through things: round 2's teal (3.9, -0.7) stood 0.37 into ginger (2.85, -0.35) and
    // 0.48 into the photo frame. Now side by side, teal to ginger's right and a little nearer, both bodies clear; ginger
    // turned 0.3 more to the camera, so its face stays right of the caption's end)
    // (fur r8, the seat's note on r7: the caption's full stop ended 23 px from ginger's fur by its left foot and cheek. The
    // pair moves 0.04 right together, so the caption's ink is at least 24 px clear of the fur in every frame)
    'send-one': [{ p: ow(3.94, 0.05), y: DH, f: -HALF - 0.75, pop: [2.25] }, { p: ow(2.66, -0.6), y: DH, f: -HALF - 0.4, pop: [2.32] }, null],   // r7 (3.9, 0.05) (2.62, -0.6)
    // r9 'yes': send-one's pair where they stood, the same order; they cheer when the reply lands (two hops each)
    reply: [{ p: ow(3.94, 0.05), y: DH, f: -HALF - 0.75, pop: [1.05, 1.62] }, { p: ow(2.66, -0.6), y: DH, f: -HALF - 0.4, pop: [1.15, 1.72] }, null],
    // r9 'next': the three wait at the desk's left end, left of the button, so none stands in front of the press (the mug
    // is off the desk here); a hop at the press, then they run to the envelope at the pile's place, one after another
    // (lavender, teal, ginger last round the button's front), and stand in a row in front of it and cheer. Body centres
    // 1.53 or more apart all the way (the bare bodies touch at about 1.48), 1.6 or more from the button's
    // (r9 fur, must 1: the envelope now leans on the laptop's lid, so the three gather at its right, where the pile
    // stood: teal beside it, lavender further right, ginger, the last, in front between them. Teal turns to the
    // envelope and lavender to the right, so ginger covers only their backs. The animatic's ends: teal (2.35, 1.45),
    // ginger (0.8, 1.5), lavender (3.9, 1.55), a row in front of the floating envelope)
    next: [
      { y: DH, path: [ow(-3.9, 1.55), ow(2.25, 1.5), ow(2.3, 0.0)], t0: 1.75, t1: 2.85, f0: -0.75, f: -2.2, pop: [1.45, 3.2], popH: 0.5 },
      { y: DH, path: [ow(-3.45, -0.1), ow(-2.4, 1.25), ow(1.0, 1.55), ow(3.1, 1.55)], t0: 2.2, t1: 3.2, f0: -0.6, f: -1.57, pop: [1.5, 3.35], popH: 0.5 },
      // (r9 fur: in fur lavender's cheek reached the button's left end where it waited, and its hop at the press covered a
      // quarter of the cap. It waits 0.3 nearer, facing us (was (-2.35, 1.25), f0 -0.9), and does not hop at the press)
      { y: DH, path: [ow(-2.35, 1.55), ow(2.6, 1.3), ow(3.9, 0.0)], t0: 1.55, t1: 2.6, f0: -1.57, f: -0.65, pop: [3.05], popH: 0.5 },
    ],
    // overnight: all three right of the card, turned to it; a hop each at the press, then off to the first job
    // (pass 4: further apart, a loose slant, not a tight row)
    overnight: [{ p: ow(1.6, -0.75), y: DH, f: -HALF - 0.8, pop: [2.25, 3.1] }, { p: ow(2.95, -0.1), y: DH, f: -HALF - 0.65, pop: [2.35, 3.2] }, { p: ow(4.25, 0.6), y: DH, f: -HALF - 0.5, pop: [2.45, 3.3] }],
    // done (the old 5:02 view): they work at the front left by the overnight screen and answer the owner's wave with a
    // hop each (the old timing, half a beat apart)
    // (pass 4: spread round the larger screen: teal at its right filing the results, ginger at its left, lavender
    // further right; each clear of the others)
    // (fur r4: teal 0.3 back, ginger 0.95 in from the left end and clear of the run screen, lavender 0.15 off the
    // laptop: r3 (-1.75, 1.75), (-4.85, 1.25), (-0.2, 0.6))
    // (fur r5, Meow's note B on r4: ginger stood in front of the screen's rows. Now from the left teal, lavender, ginger,
    // all right of the screen, in a slant back to the right, so each one in front covers only the back of the one behind
    // it (they face right and toward us): teal 0.2 right, its hops lower (popH 0.45, was 0.7) so they clear the screen's
    // rows; lavender between; ginger right of lavender, back, clear of the photo frame and below the wave. r4: (-1.75,
    // 1.45), (-3.9, 1.3), (-0.2, 0.75))
    'after-evening': [{ p: ow(-1.45, 1.45), y: DH, f: -0.85, pop: [1.72, 3.0], popH: 0.45 }, { p: ow(1.15, 0.5), y: DH, f: -1.2, pop: [2.0] }, { p: ow(-0.15, 1.0), y: DH, f: -1.0, pop: [2.29] }],
    'photo-end:2': 'end:2',
  };

  // ================= the timeline =================
  const v3 = new THREE.Vector3(), camQ = new THREE.Quaternion();
  const arc = (a, b, k, lift) => v3.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k) + Math.sin(k * Math.PI) * lift, lerp(a.z, b.z, k));
  const hover = (obj, at, t, a, cam, s = 1) => { const kin = seg(t, a, a + 0.35); obj.visible = kin > 0; obj.position.set(at.x, at.y + Math.sin(t * 1.7) * 0.04, at.z); cam.getWorldQuaternion(camQ); obj.quaternion.copy(camQ).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.12, 0))); obj.scale.setScalar(Math.max(0.0001, E.back(kin)) * s); };
  const fly = (obj, from, to, t, a, dur, lift = 1.0, s0 = 0.9, s1 = 0.4) => { const k = tw(t, a, a + dur, E.io); obj.visible = k > 0 && k < 1; obj.position.copy(arc(from, to, k, lift)); obj.rotation.set(lerp(-1.3, 0, k), 0.2, (1 - k) * 0.7); obj.scale.setScalar(lerp(s0, s1, k)); };
  let presses = [];
  const isStory = (view) => view in SHOWN || view === 'after-evening';
  const idxOf = (v) => (v === 'after-evening' ? STORY_OFFICE.indexOf('overnight') + 0.5 : STORY_OFFICE.indexOf(v));
  // the owner's body frame from the rep's frame and back: an office-local place
  const local = (w) => w.clone().sub(O);

  function pose(t, shot, view, ctx) {
    presses = []; bounce.intensity = 0;
    S.visible = isStory(view) && view !== 'photo-end:2';
    newPhoto.visible = false; rep.visible = false; caseG.visible = false; callPhone.visible = false; ovCard.visible = false; replyCard.visible = false;
    hideDiscs();
    if (!S.visible) return;
    const name = shot.name, light = STORY_LIGHT[view], night = light === 'night';
    const lt = view === 'all-night' ? AN(t - shot.a) : t - shot.a;   // r4: the night runs faster (AN, above)
    const idx = idxOf(view), from = (v) => idx >= STORY_OFFICE.indexOf(v);

    // ---- the office as the story has it (the 5:02 exit is day.js's own, 'after-evening') ----
    const nk = view === 'all-night' ? dayK(lt) : 0;
    winLight.intensity = 0; winLight.visible = view === 'all-night' || view === 'next';
    if (view === 'next') placeWin(-0.42, 0.5, sunCol, 55);   // r9: the afternoon sun from the window's left (the morning's came from its right)
    if (view === 'all-night') {
      // the moon's light: from the window's right, high, swinging over to the left as the moon crosses; gone as it sets.
      // The sun's: from low at the right, climbing, warm and strong by 9 AM.
      const km = moonK(lt), ks = sunK(lt), moonOn = (1 - seg(km, 0.78, 0.98)) * seg(lt, 0.0, 0.6);
      if (ks > 0.02) placeWin(lerp(0.62, 0.38, ks), lerp(0.3, 0.55, E.out(ks)), sunCol, 95 * E.out(seg(ks, 0, 0.7)));
      else placeWin(lerp(0.7, -0.55, km), 0.62 + Math.sin(km * Math.PI) * 0.12, moonCol, 7 * moonOn);
    }
    if (view !== 'after-evening') {
      hideDiscs();
      if (view === 'all-night') { nightSky.set(moonK(lt), nk, sunK(lt)); officeSky.material.map = nightSky; placeDiscs(moonK(lt), sunK(lt), ctx.camera); }
      else officeSky.material.map = night ? skies.night : light === 'morning' ? skies.morning : light === 'late' ? skies.late : light === 'afternoon' ? skies.afternoon : skies.day;
      // the wall clock: the corner clock's time where it shows (it runs in all-night), else WALL
      const ck = storyClock(name, lt);
      if (view === 'all-night') { const m = minutesAt(lt); officeClock.userData.set(Math.floor(m / 60) % 24, m % 60); }
      else if (ck) officeClock.userData.set(ck[0] % 12 + (ck[2] === 'PM' ? 12 : 0), ck[1]);
      else { const [hh, mm] = WALL[name] || [9, 2]; officeClock.userData.set(hh, mm); }
      office.hideOld();
      officeClock.visible = lapO.visible = lampO.visible = photoO.visible = mugO.visible = true;
      if (view === 'next') mugO.visible = false;   // r9: the desk's left end is the helpers' place in 'next'
      // the phone: on the desk until the owner takes it up to call (round 2: on the desk until 5:02)
      phone.visible = ['night-desk', 'photo', 'all-night'].includes(view);
      owner.visible = ['night-desk', 'all-night', 'handshake', 'handover', 'next'].includes(view); chair.visible = true;
      chair.position.copy(CHAIR_O); chair.rotation.y = 0;
      // the laptop: open while the owner works, shut once the owner has gone home; half shut behind the Send card
      const shut = view === 'photo-end';
      lapO.userData.hinge.rotation.x = shut ? -1.52 : view === 'send-one' || view === 'reply' ? -0.5 : 0.22; lapO.userData.screen.material.emissiveIntensity = shut ? 0 : 0.5; lapO.updateMatrixWorld(true);
      // the lamp: on at night, fading out as the day comes in all-night, on again for the overnight runs
      const lampOn = night ? 1 : view === 'all-night' ? 1 - seg(nk, 0.55, 0.9) : view === 'overnight' ? 1 : 0; lampO.userData.set(lampOn); lampsOn.office = lampOn;
      lampO.updateMatrixWorld(true); lampO.userData.lightAt.getWorldPosition(lampOL.position); lampOL.intensity = lampOn * 16;
      // the phone: "Dinner's getting cold" at 9:47 (shot 1), dark after
      const ringK = view === 'night-desk' ? seg(lt, 1.55, 1.7) : 0; phoneT.set(ringK);
      phoneCard.userData.face.material.emissiveIntensity = ringK * 0.9; phone.position.y = DH + bump(lt, 1.55, 1.67) * 0.05 + bump(lt, 1.75, 1.87) * 0.05;
      // the photo glows a little at night so it reads in the dark room
      photoO.userData.ph.material.emissiveIntensity = newPhoto.material.emissiveIntensity = night ? 0.42 : view === 'all-night' ? 0.42 * (1 - seg(nk, 0.4, 0.8)) : 0;
    }

    // ---- the owner ----
    // typing: the owner leans LEAN0 and looks at the top of the screen, SCR_UP above its middle (round 2's fur pass)
    const H0 = -HALF + 0.08, SCR_UP = 0.45, LEAN0 = 0.1, scr = () => lapO.userData.screen.getWorldPosition(V()).add(V(0, SCR_UP, 0));
    const phoneW = phone.localToWorld(V(0, 1.0, 0)), pileTop = enqLie();
    if (view === 'night-desk' || view === 'photo') {
      // typing; the phone lights up (1.55 s), a look at it (2.0 to 3.2), back to the screen
      const glance = view === 'night-desk' ? tw(lt, 1.95, 2.35) * (1 - tw(lt, 3.1, 3.6)) : 0;
      const look = scr().lerp(phoneW, glance);
      poseFigure(owner, { at: OWNER_O, heading: H0 + 0.25 * glance, lean: LEAN0 });
      poseFigure(owner, { at: OWNER_O, heading: H0 + 0.25 * glance, lean: LEAN0, hands: [keysAt(owner, 1, t), keysAt(owner, -1, t)], holds: [null, null], look, face: 'tired', blink: blinkAt(t, 1) });
    } else if (view === 'all-night') {
      // the ping and the enquiry lands (0.25 to 0.7); the owner stops and looks at it (0.6 to 0.95); the head sinks
      // (1.05 to 1.75), the paws off the keys. Then the night runs (1.8 to 6.3): back up and typing (2.2 to 2.7), a
      // slump (3.9 to 4.5), up again (4.9 to 5.3), typing into the morning.
      const look1 = tw(lt, 0.6, 0.95), sink = tw(lt, 1.05, 1.75, E.io) * (1 - tw(lt, 2.2, 2.7, E.io)), slump = tw(lt, 3.9, 4.5, E.io) * (1 - tw(lt, 4.9, 5.3, E.io));
      const off = tw(lt, 0.95, 1.3) * (1 - tw(lt, 2.3, 2.7)), off2 = tw(lt, 3.9, 4.2) * (1 - tw(lt, 5.0, 5.3)), offK = Math.max(off, off2);
      const lean = LEAN0 + 0.28 * sink + 0.2 * slump, squash = 1 - 0.12 * sink - 0.06 * slump, heading = H0 + 0.18 * look1 * (1 - sink) * (1 - tw(lt, 2.2, 2.7));
      poseFigure(owner, { at: OWNER_O, heading, lean });
      const typing = lt < 0.6 || lt > 2.5;
      const keyL = keysAt(owner, 1, typing ? t : 0.13), keyR = keysAt(owner, -1, typing ? t : 0.13);
      const hands = [REST(-1).map((r, j) => lerp(keyL[j], r, offK)), REST(1).map((r, j) => lerp(keyR[j], r, offK))];
      const deskFront = L(0.2, DH, 0.6);
      const look = scr().lerp(pileTop, look1 * (1 - tw(lt, 2.2, 2.7))).lerp(deskFront, Math.max(sink, slump));
      poseFigure(owner, { at: OWNER_O, heading, lean, squash, hop: -0.42 * sink - 0.2 * slump, hands, holds: [null, null], look, face: 'tired', blink: (lt > 1.6 && lt < 2.2) || (lt > 4.3 && lt < 4.9) ? true : blinkAt(t, 1), ears: Math.max(sink, slump * 0.6) });
    } else if (view === 'handshake') {
      // standing on the floor in front of the desk's left half, facing the rep; paws meet (0.2 to 0.7), three shakes
      // (0.7 to 2.2), let go (2.45 to 2.9)
      const OH = [-0.6, 0, 4.3], RH = [-5.0, 0, 4.3], hO = Math.PI + 0.3, hR = -0.3;
      // story fur r2: in profile the owner's glasses stood off the face; the fur's head turns the face toward the camera
      // (to FACE_MAX from it), the eyes keep the rep, the body and the paws as they were
      const HS_FACE = 1;
      const meet = L(-2.8, 2.35, 4.4); meet.y += 0.11 * Math.sin((lt - 0.7) * Math.PI * 2 * 2.0) * seg(lt, 0.7, 0.8) * (1 - seg(lt, 2.1, 2.25));
      const reach = tw(lt, 0.2, 0.7) * (1 - tw(lt, 2.45, 2.9));
      const bob = Math.sin(lt * 3.1) * 0.015;
      const eyeO = L(OH[0] + Math.cos(hO) * 1.0, BODY.eye[1] * 1.2, OH[2] - Math.sin(hO) * 1.0), eyeR = L(RH[0] + Math.cos(hR) * 1.0, BODY.eye[1] * 1.2, RH[2] - Math.sin(hR) * 1.0);
      poseFigure(owner, { at: OH, heading: hO, seated: false });
      const mO = toBody(owner, meet), oR = REST(1).map((r, j) => lerp(r, mO[j], reach));
      poseFigure(owner, { at: OH, heading: hO, seated: false, squash: 1 + bob, hands: [null, oR], holds: [null, reach > 0.9 ? 'paw' : null], look: eyeR, face: 'happy', blink: blinkAt(t, 1), faceCam: HS_FACE });
      rep.visible = true;
      poseFigure(rep, { at: RH, heading: hR, seated: false });
      const mR = toBody(rep, meet), rL = REST(-1).map((r, j) => lerp(r, mR[j], reach));
      const caseHold = [0.95, 1.05, 1.05];   // the right paw at its side, low, the case hanging from it
      poseFigure(rep, { at: RH, heading: hR, seated: false, squash: 1 - bob, hands: [rL, caseHold], holds: [reach > 0.9 ? 'paw' : null, 'case'], look: eyeO, face: 'happy', blink: blinkAt(t, 6) });
      // the case hangs from the right paw, the lid and its mark to the camera
      caseG.visible = true; lidPivot.rotation.x = 0;
      const pw = rep.userData.arms[1].world.clone();
      caseG.position.copy(pw).add(V(0, -0.12, 0)); caseG.rotation.set(HALF, 0, 0); caseG.rotation.order = 'YXZ'; caseG.rotation.y = hR + HALF + Math.sin(lt * 2.2) * 0.04;
      // carried, the body hangs below the handle: the handle is at the case's back (-z), which the turn puts on top
      caseBody.position.set(0, 0, CD / 2 + 0.02);
    } else if (view === 'handover') {
      // the owner back in the chair, watching the case open, happy
      const lookC = CASE_AT.clone().add(V(0, 0.3, 0)).lerp(BTN, tw(lt, 1.3, 2.3));
      poseFigure(owner, { at: OWNER_O, heading: H0 - 0.2, lean: LEAN0 });
      poseFigure(owner, { at: OWNER_O, heading: H0 - 0.2, lean: LEAN0 + 0.06 * tw(lt, 0.9, 1.4), hop: bump(lt, 2.4, 2.75) * 0.25, hands: [REST(-1), REST(1)], holds: [null, null], look: lookC, face: lt > 0.9 ? 'happy' : 'flat', blink: blinkAt(t, 1), eyesFollow: true });
      // the rep at the desk's left end beside the case it has set down (fur r7: down before the shot opens), and turns
      // a little to the owner as the case opens
      const RO = [-6.75, 0, 1.6], hR = -0.25 - 0.2 * tw(lt, 1.0, 1.6);
      rep.visible = true;
      // fur r7 (Meow's note on r6, "hand piercing table here"): standing, the rep is too short to reach over the desk top
      // (its shoulder 0.83 under the top and 0.4 outside the desk's end; a straight arm to the case cuts the corner by
      // up to 0.29). So the case is down when the shot opens and the rep's paws rest at its sides, as from 0.9 before.
      const down = 1;
      caseG.visible = true; caseG.rotation.set(0, 0, 0); caseBody.position.set(0, 0, 0);
      caseG.position.copy(CASE_AT).add(V(-0.45 * (1 - down), 0.22 * (1 - down), 0.12 * (1 - down))); caseG.rotation.z = 0.12 * (1 - down);
      lidPivot.rotation.x = -1.95 * tw(lt, 0.75, 1.1, E.out);
      caseG.updateMatrixWorld(true);
      const grip = caseBody.localToWorld(V(-CW / 2 + 0.08, CH + 0.06, -0.1));
      poseFigure(rep, { at: RO, heading: hR, seated: false });
      poseFigure(rep, { at: RO, heading: hR, seated: false, hands: [null, null], holds: [null, null], look: lt < 1.0 ? grip : owner.userData.body.localToWorld(V(BODY.eye[0], BODY.eye[1], 0)), face: 'happy', blink: blinkAt(t, 6) });
    }

    // ---- the pile ----
    const left = PILE_LEFT[view] ?? (view === 'after-evening' ? 0 : PILE_N);
    const enqOn = from('all-night') && !from('list-draft') && view !== 'photo';
    pile.forEach((c, i) => { c.visible = i < left && view !== 'photo'; c.position.copy(c.userData.from); c.rotation.set(-HALF, c.userData.yaw, 0, 'YXZ'); c.scale.setScalar(1); });
    // the pile wobbles when the enquiry lands on it (all-night, from 0.7 s): a lean that dies away, more at the top
    const wob = view === 'all-night' && lt > 0.7 ? Math.exp(-(lt - 0.7) * 4.5) * Math.sin((lt - 0.7) * 22) : 0;
    if (wob) pile.forEach((c, i) => { const hk = i / PILE_N; c.position.x += wob * 0.09 * hk * hk; c.rotation.z = -wob * 0.05 * hk; });
    enq.visible = false;
    if (view === 'all-night') {
      // a ping and one more enquiry drops onto the top of the pile (0.25 to 0.7), lands with a small bounce
      const k = tw(lt, 0.25, 0.7, E.in); enq.visible = lt > 0.2;
      const top = enqLie(); enq.position.set(top.x + wob * 0.09, lerp(top.y + 3.2, top.y, k) + bump(lt, 0.7, 0.92) * 0.18, top.z);
      enq.rotation.set(-HALF + ENQ_TILT * k + (1 - k) * 0.5 + bump(lt, 0.7, 0.92) * 0.12, ENQ_YAW - (1 - k) * 0.6, -wob * 0.05, 'YXZ'); enq.scale.setScalar(ENQ_S);
    } else if (view === 'next') {
      // r9: the mirror. The same drop at the same times, but the pile is gone. (r9 fur, must 1: in the animatic it stopped
      // in the air at the pile's height, in front of the photo.) It falls nearly upright, its face to the camera, lands
      // on its bottom edge at 0.7 s, tips back onto the laptop's lid with a small rock, and rests there.
      const k = tw(lt, 0.25, 0.7, E.in); enq.visible = lt > 0.2;
      const lean = lt < 0.7 ? 1.45 : lerp(1.45, NEXT_LEAN, E.out(seg(lt, 0.7, 0.9))) + bump(lt, 0.9, 1.08) * 0.05;
      const mid = nextRest(lean); enq.position.set(mid.x, mid.y + (1 - k) * 3.2, mid.z);
      enq.rotation.set(-HALF + lean + (1 - k) * 0.3, -(1 - k) * (1 - k) * 0.6, 0, 'YXZ'); enq.scale.setScalar(ENQ_S);
    } else if (enqOn) { enq.visible = true; enq.position.copy(enqLie()); enq.rotation.set(-HALF + ENQ_TILT, ENQ_YAW, 0, 'YXZ'); enq.scale.setScalar(ENQ_S); }
    // the list: the shot's helper eats from the top of the pile (the enquiry first, in the first list shot), then the
    // finished thing comes out
    if (LIST.includes(view)) {
      const ci = LIST_CI[view]; let a0 = shot.a + 0.08;
      // (fur r7, the check of things through things: the enquiry flew from the pile through the draft sheet in front of
      // it; now it swings forward round the sheet's right edge and across its front to the helper's mouth)
      if (view === 'list-draft') { ctx.feed(enq, t, a0, 0.6, ci, enqLie(), { s0: ENQ_S, s1: 0.19, len: 2.0, yaw0: ENQ_YAW, via: L(3.7, DH + 1.6, 3.6) }); a0 += 0.32; }
      for (let j = 0; j < EAT_N - (view === 'list-draft' ? 1 : 0); j++) { const i = left - 1 - j; if (i < 0) break; ctx.feed(pile[i], t, a0 + j * 0.16, 0.45, ci, pile[i].userData.from, { len: 1.4, yaw0: pile[i].userData.yaw, s1: 0.5 }); }
    }

    // ---- fur r4: the work stacking up by the desk, while it piles up (gone in 'done' and the kept close shots) ----
    pileup.visible = PILEUP_VIEWS.includes(view);
    { const n = view === 'night-desk' ? 4 : view === 'all-night' ? 4 + Math.floor(3.999 * seg(lt, AN_KEEP + 0.4, 5.6)) : BALLS.length;   // the bin fills through the night
      BALLS.forEach((b, i) => { b.visible = i < n; }); }

    // ---- the in-tray (at night and in the press, round 3) and the button ----
    // (the press close-up keeps the tray: its corner is at the frame's left edge in round 2's press-one)
    tray.visible = view === 'night-desk' || view === 'all-night' || view === 'press-one';
    // pass 5: the button is on the desk in three shots only: it arrives (handover), it is pressed (press-one), the
    // helpers leave from it (go). From the first list shot on, its job is done and it is gone.
    button.visible = view === 'handover' || view === 'press-one' || view === 'go' || view === 'next';
    const BP = view === 'next' ? BTN_N : BTN;   // r9: in 'next' the button stands at the owner's right paw
    button.position.copy(BP); button.scale.setScalar(BS); button.rotation.set(0, 0, 0);
    const HIT = shot.a + 1.75, NHIT = shot.a + 1.45;   // NHIT: r9 'next', the owner's own press
    bCap.position.y = 0.28 - (name === 'press-one' ? bump(t, HIT - 0.02, HIT + 0.3) * 0.15 : view === 'next' ? bump(t, NHIT - 0.02, NHIT + 0.3) * 0.15 : 0);
    { const k = view === 'handover' ? seg(lt, 2.35, 3.2) : 0; ring.visible = k > 0 && k < 1; ring.scale.setScalar(BS * (1 + E.out(k) * 4)); ring.material.opacity = (1 - k) * 0.6; }
    if (view === 'handover') {
      // out of the open case (1.05 to 1.3), up and over to its place at the front right (1.3 to 2.35), a small bounce
      const up = tw(lt, 1.05, 1.3, E.out), fl = tw(lt, 1.3, 2.35, E.io);
      button.visible = lt > 1.02;
      const inCase = CASE_AT.clone().add(V(0, 0.1 + up * 0.75, 0));
      button.position.copy(arc(inCase, BTN, fl, 1.9)); button.position.y += bump(lt, 2.35, 2.6) * 0.12;
      button.scale.setScalar(BS * lerp(0.55, 1, up)); button.rotation.y = (1 - fl) * 1.2;
    }
    // the mark upright to the camera: the cap's top turned so the mark's top points away from the camera
    { const dx = button.position.x - ctx.camera.position.x, dz = button.position.z - ctx.camera.position.z;
      capTop.rotation.z = Math.atan2(-dx, -dz) - button.rotation.y; }
    // the magic (pass 5): at the hit the rim glows lime (up in 0.15 s, and at full strength to the cut; story fur r2, it
    // settled to a soft glow by 0.9 s); a soft glow stays on through 'go'; one ring runs out across the desk (1.1 s); the
    // sparkles rise and are gone within about 0.8 s
    const tH = t - HIT, pressed = name === 'press-one' && tH >= 0, tN = t - NHIT, nPressed = view === 'next' && tN >= 0;
    // r9 'next': the rim glows at the press and settles to go's soft glow; one ring runs out (no sparkles: press-one's
    // magic stays its own)
    const glow = view === 'go' ? 0.45 : pressed ? E.out(seg(tH, 0, 0.15)) : nPressed ? E.out(seg(tN, 0, 0.15)) * (1 - 0.55 * seg(tN, 0.4, 1.0)) : 0;
    pool.position.set(BP.x, DH + 0.012, BP.z); magicRing.position.set(BP.x, DH + 0.022, BP.z);
    rimM.color.copy(rimCol).lerp(limeCol, clamp(glow * 2)); rimM.emissiveIntensity = glow * 1.1;
    pool.visible = glow > 0; pool.material.opacity = glow * 0.4;
    glowL.intensity = name === 'press-one' ? glow * GLOW_I : 0; glowL.position.set(BTN.x, DH + (bCap.position.y + 0.343) * BS + 0.08, BTN.z); glowL.updateMatrixWorld();
    { const k = pressed ? seg(tH, 0.02, 1.12) : nPressed ? seg(tN, 0.02, 1.12) : 0; magicRing.visible = k > 0 && k < 1;
      magicRing.scale.setScalar(BS * (1.0 + E.out(k) * 4.2)); magicRing.material.opacity = Math.pow(1 - k, 0.95) * E.out(seg(k, 0, 0.06)); }   // (story fur r2: a little brighter; was 0.95 (1 - k)^1.3)
    for (const sp of sparks) {
      const u = sp.userData.s, k = pressed ? (tH - u.t0) / u.life : -1;
      sp.visible = k > 0 && k < 1; if (!sp.visible) continue;
      const sz = u.size * E.out(seg(k, 0, 0.25)) * (1 - E.in(seg(k, 0.45, 1)));
      sp.position.set(BTN.x + Math.cos(u.ang) * u.r, DH + u.y0 + u.rise * E.out(k), BTN.z + Math.sin(u.ang) * u.r);
      sp.quaternion.copy(ctx.camera.quaternion); sp.rotateZ(u.spin * k); sp.scale.setScalar(Math.max(0.0001, sz));
    }
    // fur r4 (note 5): the owner's paw comes down onto the button from the far side, top right (the owner sits behind
    // the desk), steep, so its pad faces down onto the cap and the cap's near rim stays whole in front of it; it rests
    // (main.js doPress `rest`): the pad's lowest point 0.08 over the cap top, the felt's fibres (0.067 long) between.
    // In r3 it came from the viewer's side, nearly level, and its pad was placed by its tip: its lower half went into the cap
    const PQ = { edge: [0.9, 1.25], near: 1.6, rest: 0.08 };
    if (name === 'press-one') {
      button.updateMatrixWorld(true);
      // pass 5: the paw lifts soon after the press (from 0.3 s) and is gone by 0.72 s, so the glowing mark shows again
      // before the cut
      presses.push({ paw: 'owner', in: shot.a + 0.4, hit: HIT, lift: HIT + 0.3, out: HIT + 0.72, at: L(LAY.button[0], DH + (bCap.position.y + 0.343) * BS, LAY.button[1]), size: 1.4, edge: PQ.edge, near: PQ.near, dip: 0, rest: PQ.rest });
    }

    // ---- r9 'next': the owner looks up at the envelope, glad, and presses the button with the right paw ----
    // press-one's rule: the pad rests on the cap's top (its lowest point PQ.rest over it, the felt's fibres between) and
    // goes down with the cap. The paw is the stand-in's own (BODY.paw, along the arm), so its lowest point is worked out
    // from its ellipsoid as main.js doPress does for the pressing paw.
    if (view === 'next') {
      const NH = NHIT - shot.a;
      const look1 = tw(lt, 0.55, 0.85), reach = tw(lt, 0.95, NH - 0.04, E.io) * (1 - tw(lt, NH + 0.32, NH + 0.8, E.io));
      const lookB = tw(lt, 0.85, 1.1) * (1 - tw(lt, NH + 0.45, NH + 0.9));
      // up off the seat as it leans in (hop), so the shoulder stays above the cap and the arm comes down onto it
      const lean = LEAN0 + 0.2 * reach, heading = H0 + 0.16 * look1 * (1 - lookB) - 0.14 * reach, hop = 0.07 * look1 * (1 - reach) + 0.62 * reach;
      poseFigure(owner, { at: OWNER_O, heading, lean, hop });
      button.updateMatrixWorld(true);
      const capW = button.localToWorld(V(0, bCap.position.y + 0.343, 0));
      const cB = V(...toBody(owner, capW)), uB = V(...toBody(owner, capW.clone().add(V(0, 1, 0)))).sub(cB).normalize();
      const SH = V(BODY.shoulder[0], BODY.shoulder[1], BODY.shoulder[2]), PH = BODY.paw, restB = PQ.rest / owner.userData.sc;
      const qq = new THREE.Quaternion(), u = V(0, 0, 0); let pb = cB.clone().addScaledVector(uB, PH[1] + restB);
      for (let it = 0; it < 3; it++) {
        qq.setFromUnitVectors(V(0, 1, 0), pb.clone().sub(SH).normalize()); u.copy(uB).applyQuaternion(qq.clone().invert());
        pb = cB.clone().addScaledVector(uB, Math.hypot(PH[0] * u.x, PH[1] * u.y, PH[2] * u.z) + restB);
      }
      const typing = lt < 0.55 || lt > NH + 0.8;
      const keyL = keysAt(owner, 1, typing ? t : 0.13), keyR = keysAt(owner, -1, typing ? t : 0.13);
      const offL = tw(lt, 0.6, 0.9) * (1 - tw(lt, NH + 0.6, NH + 0.95));
      const hands = [REST(-1).map((r, j) => lerp(keyL[j], r, offL)), keyR.map((k0, j) => lerp(k0, pb.getComponent(j), reach) + uB.getComponent(j) * 0.5 * Math.sin(Math.PI * reach))]   // over the cap's rim on the way in and out;
      const look = scr().lerp(nextRest(NEXT_LEAN), look1 * (1 - lookB) * (1 - tw(lt, NH + 1.2, NH + 1.7))).lerp(capW, lookB);
      poseFigure(owner, { at: OWNER_O, heading, lean, hop, hands, holds: [null, null], look, face: lt > 0.6 ? 'happy' : 'flat', blink: blinkAt(t, 1), eyesFollow: true });
    }

    // ---- the call: the phone in the owner's paw ----
    if (view === 'call') {
      callPhone.visible = true; callPhone.position.copy(CALL_AT); callPhone.position.y += Math.sin(lt * 2.1) * 0.012;
      callPhone.rotation.set(-0.08, CALL_YAW, 0.04); callPhone.scale.setScalar(1); callPhone.updateMatrixWorld(true);
      // the paw holds it from behind (story fur r2): the paw behind the phone's lower third, the forearm up from below
      // and behind it, so the phone covers the paw and only the forearm shows under it (was: the pad in front, by the
      // red button, and the phone seemed to float)
      const at = callPhone.localToWorld(V(CALL_PAW[0], CALL_PAW[1], CALL_PAW[2])), dir = callPhone.localToWorld(V(CALL_DIR[0], CALL_DIR[1], CALL_DIR[2])).sub(callPhone.localToWorld(V(0, 0, 0))).normalize();
      presses.push({ paw: 'owner', hold: true, at, dir, size: 1.25, fore: 9 });
    }

    // ---- the list ----
    for (const [v, list] of Object.entries(listProps)) for (const p of list) p.visible = view === v;
    fileDocs.forEach((d) => { d.visible = false; }); invCopy.visible = false;
    // each finished thing builds from 0.55 s and is held still and whole from about 1.35 s to the cut (0.9 s or more)
    if (view === 'list-draft') { propTex.set(Math.round(tw(lt, 0.55, 1.35, E.lin) * 200) / 200); draftS.scale.setScalar(0.95 * (1 + bump(lt, 1.35, 1.6) * 0.04)); }
    if (view === 'list-file') {
      const k = seg(lt, 0.5, 0.85); fileF.scale.set(0.75, 0.75 * Math.max(0.0001, E.back(k)) * (1 + bump(lt, 1.35, 1.55) * 0.06 + bump(lt, 1.6, 1.8) * 0.05), 0.75);
      fileF.userData.label.visible = true;
      fileDocs.forEach((d, i) => fly(d, W.clone().add(V(1.6, 1.6, 0.4)), fileF.position.clone().add(V(0, 1.1, 0.12)), t, shot.a + 0.8 + i * 0.25, 0.55, 0.9, 0.85, 0.4));
    }
    if (view === 'list-report') repTex.set(tw(lt, 0.5, 1.25, E.lin), tw(lt, 1.3, 1.6, E.io));
    if (view === 'list-sheet') gridTex.set(tw(lt, 0.5, 1.45, E.lin));
    if (view === 'list-invoice') {
      invTex.set(tw(lt, 0.5, 1.2, E.lin));
      // the copy leaves from behind the invoice, low, so nothing crosses its heading
      fly(invCopy, W.clone().add(V(0.1, 1.0, -0.45)), invFolder.position.clone().add(V(0, 0.9, 0.1)), t, shot.a + 1.3, 0.5, 0.7, 0.9, 0.45);
      invFolder.scale.set(0.7, 0.7 * (1 + bump(lt, 1.78, 2.02) * 0.08), 0.7);
    }

    // ---- send (round 2, as it was) ----
    sendCard.visible = false;
    if (view === 'send-one') {
      const SHIT = shot.a + 2.1;
      hover(sendCard, SEND_AT, t, shot.a + 0.05, ctx.camera, SEND_S);
      sendCard.scale.multiplyScalar(1 - bump(t, SHIT - 0.04, SHIT + 0.2) * 0.05); sendTex.set(t >= SHIT + 0.05 ? 1 : 0);
      sendCard.updateMatrixWorld(true);
      presses.push({ paw: 'card', in: shot.a + 0.9, hit: SHIT, out: SHIT + 1.3, at: sendCard.localToWorld(V(-0.72, -0.3, 0.06)), size: 1.25 * SEND_S, edge: [-1.25, -0.35], near: 0.8, dip: 0.08 });
    }

    // ---- r9 'yes' (the view 'reply'): the Sent card holds; the reply slides up under it and settles ----
    if (view === 'reply') {
      hover(sendCard, SEND_AT, t, shot.a - 1, ctx.camera, SEND_S); sendTex.set(1); sendCard.updateMatrixWorld(true);
      const k = seg(lt, 0.45, 0.85); replyCard.visible = k > 0;
      replyCard.position.copy(sendCard.localToWorld(V(0.15 - 0.5 * (1 - E.out(k)), -1.38 - 0.4 * (1 - E.out(k)), 0)));
      replyCard.quaternion.copy(sendCard.quaternion); replyCard.scale.setScalar(Math.max(0.0001, E.back(k)) * SEND_S * (1 + bump(lt, 0.85, 1.1) * 0.04));
    }

    // ---- overnight: the card over the laptop; the paw presses Run overnight; the first bar starts ----
    if (view === 'overnight') {
      const OHIT = shot.a + 2.1;
      hover(ovCard, OV_AT, t, shot.a + 0.05, ctx.camera, OV_S);
      ovCard.scale.multiplyScalar(1 - bump(t, OHIT - 0.04, OHIT + 0.2) * 0.05); ovTex.set(t >= OHIT + 0.05, tw(t, OHIT + 0.3, shot.b, E.lin) * 0.45);
      ovCard.updateMatrixWorld(true);
      presses.push({ paw: 'card', in: shot.a + 0.9, hit: OHIT, out: OHIT + 0.85, at: ovCard.localToWorld(V(-1.27, -0.62, 0.06)), size: 1.25 * OV_S, edge: [-1.25, -0.3], near: 0.8, dip: 0.08 });
    }

    // ---- the overnight runs on the little screen, and the results filed beside it ('done') ----
    runG.visible = view === 'after-evening';
    results.forEach((s) => { s.visible = false; });
    if (view === 'after-evening') {
      const lt2 = lt - (shot.lead || 0);
      runT.set(lerp(0.05, 0.55, seg(lt, 0.2, shot.b - shot.a)));
      // fur r6: each card leaves from the screen's lower edge on a low arc (was its middle, 1.4, with a lift of 1.2: every
      // card rose over the title, and "runs" smudged; check-screen.mjs --title)
      runG.updateMatrixWorld(true); const src = runG.localToWorld(V(0.3, RUN_SRC_Y, 0.2)), RS = 0.55;
      results.forEach((s, i) => {
        const a0 = 0.5 + i * 1.1, k = tw(lt2 + 0.3, a0, a0 + 0.6, E.io); s.visible = k > 0;
        s.position.copy(arc(src, L(-2.75 + i * 0.05, DH + 0.03 + i * 0.03, 2.3 + (i % 2) * 0.05), k, RUN_LIFT)); s.rotation.set(-HALF, 0, lerp(0, (i - 1) * 0.16, k)); s.scale.setScalar(lerp(0.5, 1, k) * RS);
        const sk = seg(lt2 + 0.3, a0 + 0.65, a0 + 0.9); s.userData.stamp.visible = sk > 0; s.userData.stamp.scale.setScalar(Math.max(0.0001, lerp(2.2, 1, E.out5(sk)))); s.userData.stamp.material.opacity = sk;
      });
    }

    // ---- 19a: the same close framing as shot 3; the new photo slides down into the frame and settles ----
    if (view === 'photo-end') {
      const k = E.out(seg(lt, 0.25, 1.3)), settle = bump(lt, 1.3, 1.6);
      newPhoto.visible = k > 0; newPhoto.position.set(0, 0.82 + (1 - k) * 1.7 - settle * 0.03, 0.12);
    }
  }

  return { CAM, SHOWN, POSE, pose, presses: () => presses, isStory, lamps, rep, runBlock };
}
