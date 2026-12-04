// The story cut (studio-os growth/showcase/TREATMENT-2.md, 4 Dec 2026): one evening, lost and given back.
// One person, one want (home for dinner), one clock, one place, one press to start and one to send, and the photo
// frame as the thread. Only drawn with ?cut=story (shots.js). Every helper shot happens on the owner's own desk in
// the office (day.js, set O): the desk is made bigger for this cut (10.3 by 4.55; the old cut's is 8.6 by 3.5) so the
// helpers' props fit beside the owner's laptop, lamp and photo frame. The helpers stay their size (about 1.1 tall);
// the owner is about 3.9. Like main.js and day.js, pose(t) sets everything from t alone.
import * as THREE from 'three';
import { C, E, clamp, lerp, seg, tw, bump, rng, mat, shadowed, card, folder, box, canvasTex, rr, txt, tick, SERIF, SANS } from './kit.js';
import * as T from './tex.js';
import * as T2 from './tex2.js';
import * as T3 from './tex3.js';
import { poseFigure, toBody, REST } from './family.js';
import { O, DH } from './day.js';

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
  phone: [-3.35, 1.45, 0.2],     // the phone at the front left
  tray: [-1.0, 1.85],            // the in-tray at the front, left of middle (the helpers pop up behind it)
  trayScale: 0.6,
  button: [3.45, 1.8],           // the button, beside the pile at the front right
  buttonScale: 0.72,
  work: [1.15, 1.75],            // where the list's props stand, in front of and left of the pile
  run: [-3.45, 1.6, 0.3],        // shot 16: the overnight runs' little screen, about where the phone stood in shot 1 (x, z, turn)
  runScale: 0.42,                //   a little under the helpers' scale (group 3: 0.3 left and smaller, was -3.15 and 0.5, to make room for ginger)
};
const P0 = LAY.pile;

// shot 6, the pop-up (pass 2): when each helper rises (teal, ginger, lavender; lavender first) and how long its jump is.
// sound.mjs puts each pop at t0 + 0.05 and each landing at t0 + 0.2 + the jump.
export const POP_T0 = [0.63, 0.39, 0.15], POP_JUMP = [0.5, 0.55, 0.6];

// The clock of every shot (the corner clock, the wall clock and the phone agree with it)
export const STORY_CLOCK = {
  'night-desk': [9, 47, 'PM'], photo: [9, 47, 'PM'], 'one-more': [9, 48, 'PM'], 'morning-desk': [9, 2, 'AM'], 'press-one': [9, 2, 'AM'],
  'pop-up': [9, 2, 'AM'], eat: [9, 3, 'AM'], 'list-draft': [9, 10, 'AM'], 'list-file': [11, 3, 'AM'], 'list-report': [12, 55, 'PM'],
  'list-sheet': [2, 48, 'PM'], 'list-invoice': [4, 40, 'PM'], 'send-one': [4, 45, 'PM'], done: [5, 2, 'PM'], dinner: [6, 30, 'PM'],
  'night-desk-2': [9, 47, 'PM'], 'photo-end': [9, 47, 'PM'],
};
export const STORY_OFFICE = ['night-desk', 'photo', 'one-more', 'morning-desk', 'press-one', 'pop-up', 'eat', 'list-draft', 'list-file',
  'list-report', 'list-sheet', 'list-invoice', 'send-one', 'night-desk-2', 'photo-end'];
export const STORY_LIGHT = { 'night-desk': 'night', photo: 'night', 'one-more': 'night', 'night-desk-2': 'night', 'photo-end': 'night' };
const LIST = ['list-draft', 'list-file', 'list-report', 'list-sheet', 'list-invoice'];
// how many cards of the pile are left at the start of each view (it starts at PILE_N; the enquiry is on top of it
// from 'one-more' until it is eaten first in 'eat')
const PILE_N = 26;
const PILE_LEFT = { eat: PILE_N, 'list-draft': 13, 'list-file': 10, 'list-report': 7, 'list-sheet': 4, 'list-invoice': 2, 'send-one': 0 };

// The overnight runs on a little screen on a stand: three jobs, each bar fills and is ticked. No numbers on it.
function runTex() {
  const draw = (k) => (ctx, w, h) => {
    ctx.fillStyle = '#231a1e'; ctx.fillRect(0, 0, w, h);
    txt(ctx, 'Overnight runs', 60, 110, `400 70px ${SERIF}`, '#f7f7f2');
    ['Calculations', 'Report checks', 'Drawings'].forEach((n, i) => {
      const y = 190 + i * 120, p = clamp(k * 3 - i);
      txt(ctx, n, 60, y + 44, `600 40px ${SANS}`, '#cfc6c9');
      ctx.fillStyle = '#3b2d33'; rr(ctx, 400, y + 14, 520, 40, 20); ctx.fill();
      if (p > 0.02) { ctx.fillStyle = C.lime; rr(ctx, 400, y + 14, Math.max(40, 520 * p), 40, 20); ctx.fill(); }
      if (p >= 1) tick(ctx, 990, y + 34, 40, C.lime, 9);
    });
  };
  const t = canvasTex(1100, 560, draw(0)); let cur = -1;
  t.set = (k) => { const q = Math.round(clamp(k) * 90) / 90; if (q !== cur) { cur = q; t.redraw(draw(q)); } };
  return t;
}

export function makeStory({ scene, office }) {
  const S = new THREE.Group(); S.name = 'story'; scene.add(S);   // at the world origin: the children are in world units
  const { mugO, owner, chair, CHAIR_O, OWNER_O, lapO, lampO, lampOL, lampsOn, phone, phoneT, phoneCard, photoO, officeClock, officeSky, skies, keysAt, blinkAt } = office;

  // ---- the desk and what was on it, moved for this cut ----
  office.desk.scale.set(LAY.desk[0], 1, LAY.desk[1]); office.desk.position.z = 1.75 * (LAY.desk[1] - 1);
  photoO.position.set(LAY.frame[0], DH, LAY.frame[1]); photoO.rotation.y = LAY.frame[2]; photoO.scale.setScalar(LAY.frameScale);
  phone.position.set(LAY.phone[0], DH, LAY.phone[1]); phone.rotation.y = LAY.phone[2]; phone.scale.setScalar(1.15);
  // the new photo, ready to slide into the office frame at the end (as the end frame's in day.js)
  const newPhoto = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 1.3), mat('#ffffff', { map: T3.photoTex('new'), roughness: 0.6 }));
  photoO.userData.tilt.add(newPhoto);
  // at night the lamp is far from the frame: the photos are lit a little from within so they read (both the same)
  for (const ph of [photoO.userData.ph, newPhoto]) { ph.material = ph.material.clone(); ph.material.emissive = new THREE.Color('#ffffff'); ph.material.emissiveMap = ph.material.map; ph.material.emissiveIntensity = 0; }

  // ---- the pile: in the scene itself, since feed() works in world space ----
  const R = rng(57);
  const docNames = ['Invoice', 'Quote', 'Letter', 'Report', 'Fee sheet', 'To do', 'Minutes', 'Drawing list'];
  const pile = Array.from({ length: PILE_N }, (_, i) => {
    const c = card(1.0, 1.4, { d: 0.02, r: 0.03, tex: T.docTex(docNames[i % 8], i + 70) });
    c.userData.from = L(P0[0] + (R() - 0.5) * 0.55, DH + 0.015 + i * 0.04, P0[1] + (R() - 0.5) * 0.4);
    c.userData.yaw = (R() - 0.5) * 1.1; S.add(c); return c;
  });
  // the one more enquiry (9:48 pm), on top of the pile from 'one-more' until a helper eats it first in 'eat'. Pass 2:
  // a teal envelope with "New enquiry" on it (pass 1's white card was lost on the white pile). It lies tilted up
  // toward the front (ENQ_TILT), its back edge on the pile's uneven top, so the words read to the camera.
  const enq = card(3.0, 2.0, { d: 0.09, r: 0.12, color: C.teal, tex: T.enquiryTex() }); S.add(enq);
  const ENQ_S = 0.6, ENQ_TILT = 0.42, ENQ_YAW = 0.12;
  const enqRest = () => L(P0[0] + 0.05, DH + 0.06 + PILE_N * 0.04, P0[1] + 0.1);
  const enqLie = () => enqRest().add(V(0, Math.sin(ENQ_TILT) * 1.0 * ENQ_S, 0));   // its middle, lifted by the tilt

  // ---- the in-tray (day.js's, smaller) ----
  const tray = new THREE.Group(); tray.position.copy(L(LAY.tray[0], DH, LAY.tray[1])); tray.rotation.y = 0.06; tray.scale.setScalar(LAY.trayScale); S.add(tray);
  { const wm = mat(C.white, { roughness: 0.7 });
    for (const [w, h, d, x, y, z] of [[3.6, 0.12, 2.6, 0, 0.06, 0], [3.6, 0.9, 0.12, 0, 0.45, 1.24], [3.6, 0.9, 0.12, 0, 0.45, -1.24], [0.12, 0.9, 2.6, 1.74, 0.45, 0], [0.12, 0.9, 2.6, -1.74, 0.45, 0]]) { const m = new THREE.Mesh(box(w, h, d, 0.05), wm); m.position.set(x, y, z); tray.add(m); }
    const pl = card(2.2, 0.4, { d: 0.02, r: 0.06, tex: T.plateTex('In') }); pl.position.set(0, 0.45, 1.31); tray.add(pl);
    const R2 = rng(21); for (let i = 0; i < 5; i++) { const c = card(1.0, 1.4, { d: 0.02, r: 0.03, tex: T.docTex(['Letter', 'Invoice', 'Quote'][i % 3], i + 9) }); c.position.set((R2() - 0.5) * 1.6, 0.14 + i * 0.1, (R2() - 0.5) * 0.7); c.rotation.set(-HALF, (R2() - 0.5) * 0.8 + HALF, 0, 'YXZ'); tray.add(c); }
    shadowed(tray); }

  // ---- the button: "New proposal" on the cap, the Cavies mark on the base (it says who sent it) ----
  const BTN = L(LAY.button[0], DH, LAY.button[1]), BS = LAY.buttonScale;
  const button = new THREE.Group(); button.position.copy(BTN); button.scale.setScalar(BS); S.add(button);
  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.04, 0.3, 64), mat(C.white)); bBase.position.y = 0.15; button.add(bBase);
  const bCap = new THREE.Group(); button.add(bCap);
  const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.8, 0.34, 64), mat(C.wine, { roughness: 0.45 })); capM.position.y = 0.17; bCap.add(capM);
  const capTop = new THREE.Mesh(new THREE.CircleGeometry(0.74, 64), mat('#ffffff', { map: T3.buttonTex('New', 'proposal', C.wine, '#ffffff'), roughness: 0.45 }));
  capTop.rotation.set(-HALF, 0, -0.2); capTop.position.y = 0.343; capTop.userData.noCast = true; bCap.add(capTop);
  const markTex = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}cavies-mark.png`); markTex.colorSpace = THREE.SRGBColorSpace;
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), new THREE.MeshStandardMaterial({ map: markTex, transparent: true, roughness: 0.6 }));
  mark.userData.noCast = true; button.add(mark);
  const MARK_YAW = 0.3;   // the mark sits on the base's side, turned to the press camera (front right)
  mark.position.set(Math.sin(MARK_YAW) * 1.025, 0.15, Math.cos(MARK_YAW) * 1.025); mark.rotation.y = MARK_YAW;
  shadowed(button); mark.castShadow = false;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.0, 96), new THREE.MeshBasicMaterial({ color: C.limeDeep, transparent: true, opacity: 0, depthWrite: false }));
  ring.rotation.x = -HALF; ring.position.set(BTN.x, DH + 0.02, BTN.z); ring.scale.setScalar(BS); S.add(ring);

  // ---- the list: the five stations' props, one at a time, at the work spot ----
  const W = L(LAY.work[0], DH, LAY.work[1]);
  const stand = (tex, w, h, scale) => {
    const g = new THREE.Group(); g.position.copy(W); g.rotation.y = 0.12; g.scale.setScalar(scale); S.add(g);
    const c = card(w, h, { d: 0.04, r: 0.05, tex }); c.position.set(0, h / 2 + 0.14, 0); c.rotation.x = -0.2; g.add(c);
    const base = new THREE.Mesh(box(w + 0.28, 0.14, 0.7, 0.05), mat(C.wine)); base.position.set(0, 0.07, -0.1); g.add(base);
    return shadowed(g);
  };
  const propTex = T.proposalTex(), repTex = T2.reportTex(), gridTex = T2.gridTex(), invTex = T2.invoiceTex();
  const draftS = stand(propTex, 1.62, 2.26, 0.95), reportS = stand(repTex, 1.9, 2.64, 0.82), sheetS = stand(gridTex, 3.3, 2.2, 0.72), invS = stand(invTex, 1.8, 2.18, 0.95);
  sheetS.position.x += 0.35;   // (fur pass: the sheet 0.35 right and the folder below 0.1 right, so the helper's face beside each is clear)
  const fileF = folder(2.5, 1.8, { frontTex: T.folderLabelTex('P-0412', '14 Harbour Lane'), tabX: -0.62, d: 0.1 }); fileF.position.copy(W).add(V(0.1, 0, 0)); fileF.rotation.y = 0.12; fileF.scale.setScalar(0.75); S.add(fileF);
  const fileDocs = [0, 1].map((i) => { const a = card(0.7, 0.98, { d: 0.02, r: 0.03, tex: T.docTex(i ? 'Brief' : 'Plans', 3 + i) }); S.add(a); return a; });
  const invFolder = folder(2.2, 1.5, { color: '#8a4a5a', tabX: -0.5, tabW: 0.95, tabTex: T.tabTex('Invoices', C.wine, '#ffffff'), d: 0.1 });
  // (pass 2: further in and back, so its whole "Invoices" tab is in the frame; at -2.0 the edge cut it to "oices")
  invFolder.position.copy(W).add(V(-1.9, 0, -1.6)); invFolder.rotation.y = 0.3; invFolder.scale.setScalar(0.7); S.add(invFolder);
  const invCopy = card(0.8, 1.0, { d: 0.02, r: 0.03, tex: T.docTex('Invoice', 4) }); S.add(invCopy);
  const listProps = { 'list-draft': [draftS], 'list-file': [fileF], 'list-report': [reportS], 'list-sheet': [sheetS], 'list-invoice': [invS, invFolder] };

  // ---- the send card ----
  const sendTex = T.confirmTex('Send P-0412 to Dana?', 'Fee proposal · 14 Harbour Lane', 'Send', 'Sent');
  const sendCard = card(3.0, 1.44, { d: 0.05, r: 0.12, tex: sendTex }); S.add(sendCard);
  // pass 2: seen from higher, so the "New proposal" button at the front right is under the frame's bottom edge and only
  // the card's Send is pressed; the card hangs left of middle with the photo frame beside it on the right
  // (group 3, 4 Dec 2026: 0.5 further left, to make room for the helpers between the card and the photo frame)
  const SEND_AT = L(0.45, DH + 1.95, 0.4), SEND_S = 0.8;

  // ---- the overnight runs, under the lamp ----
  const runT = runTex();
  // (pass 2: a small screen at the front left, where the phone stood in shot 1, clear of the chair and the photo frame;
  // in pass 1 it stood high in the middle, over the chair)
  const runG = new THREE.Group(); runG.position.copy(L(LAY.run[0], DH, LAY.run[1])); runG.rotation.y = LAY.run[2]; runG.scale.setScalar(LAY.runScale); S.add(runG);
  { const scr = card(2.2, 1.12, { d: 0.08, r: 0.1, tex: runT, back: C.tower }); scr.position.y = 1.4; scr.rotation.x = -0.1; runG.add(scr);
    scr.userData.face.material = new THREE.MeshStandardMaterial({ color: '#ffffff', map: runT, emissive: '#ffffff', emissiveMap: runT, emissiveIntensity: 0.9, roughness: 0.4 });
    const stem = new THREE.Mesh(box(0.16, 0.9, 0.12, 0.04), mat(C.tower)); stem.position.set(0, 0.45, -0.04); runG.add(stem);
    const foot = new THREE.Mesh(box(0.9, 0.08, 0.5, 0.03), mat(C.tower)); foot.position.y = 0.04; runG.add(foot); shadowed(runG); }
  // shot 16: the lamp's light thrown back off the white desk top onto the helpers' fronts (the lamp is behind them,
  // so without it their faces and coats were nearly black). In the state's lamps, so the fur gets it too.
  // (fur pass, 4 Dec 2026: from 0.9 over the desk's front to past its front edge and higher, BOUNCE, so it lights the
  // helpers as before and the warm spot it left on the desk under the screen is broad and faint)
  const BOUNCE = { at: [-2.6, 1.2, 3.9], I: 13.6, D: 10 };
  const bounce = new THREE.PointLight('#ffdcae', 0, BOUNCE.D, 1.6); bounce.position.copy(L(BOUNCE.at[0], DH + BOUNCE.at[1], BOUNCE.at[2])); S.add(bounce);
  let bounceOn = 0;
  const lamps = [{ name: 'office desk lamp bounce', set: 'office', light: bounce, on: () => bounceOn }];
  const stampT = T.stampTex();
  const results = [1, 2, 3].map((n) => {
    const s = card(1.0, 1.4, { d: 0.02, r: 0.04, tex: T.resultTex(n) });
    const st = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), new THREE.MeshStandardMaterial({ map: stampT, transparent: true, roughness: 0.6, emissive: C.lime, emissiveMap: stampT, emissiveIntensity: 0.25 }));
    st.position.set(0.15, -0.32, 0.03); st.rotation.z = -0.2; s.add(st); s.userData.stamp = st; S.add(s); return s;
  });
  const zT = T.zTex();
  const zs = [0, 1, 2].map(() => { const z = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: zT, transparent: true, depthWrite: false })); S.add(z); return z; });

  // ================= cameras: [target x, y, z, distance, azimuth, elevation], start and end =================
  const o = (x, y, z) => [O.x + x, O.y + y, O.z + z];
  // the close framing of the photo (shots 2 and 17a): square on to it, as the old end's (day.js), for its new size
  const FC = L(LAY.frame[0], DH + 0.82 * LAY.frameScale, LAY.frame[1]);
  // the frame sits left of the middle, so the pile (left of it on the desk) is out of the picture and the caption has
  // the right half; both shots of the pair use this one framing
  // (from a little to the right of square on, so the pile, in front of the frame on its left, is out of the picture)
  const FAZ = LAY.frame[2] + 0.42, FR = (k) => [FC.x + Math.cos(FAZ) * k, FC.y + 0.05, FC.z - Math.sin(FAZ) * k];
  const fr = [[...FR(1.6), 7.9, FAZ, 0.2], [...FR(1.6), 7.6, FAZ, 0.2]];
  const NIGHT = [[...o(0.5, 3.9, -0.6), 26.0, 0.06, 0.13], [...o(-0.9, 3.5, 0.45), 13.4, 0.07, 0.15]];   // shots 1 and 16
  const MID = [[...o(0.9, 3.75, 0.2), 15.0, 0.04, 0.15], [...o(0.9, 3.7, 0.25), 14.2, 0.04, 0.15]];      // shots 3 and 4
  const LISTCAM = [[...o(1.8, DH + 0.95, 0.85), 9.6, -0.12, 0.22], [...o(1.8, DH + 0.95, 0.85), 9.2, -0.12, 0.22]];
  const CAM = {
    'night-desk': NIGHT, 'night-desk-2': NIGHT, photo: fr, 'photo-end': fr, 'one-more': MID, 'morning-desk': MID,
    'press-one': [[...o(LAY.button[0] - 0.1, DH + 0.5, LAY.button[1] - 0.3), 7.4, 0.32, 0.42], [...o(LAY.button[0] - 0.1, DH + 0.5, LAY.button[1] - 0.3), 6.9, 0.32, 0.41]],
    'pop-up': [[...o(0.9, DH + 0.95, 0.75), 12.6, -0.08, 0.24], [...o(0.9, DH + 0.95, 0.75), 12.0, -0.08, 0.24]],
    eat: [[...o(P0[0] - 0.1, DH + 0.6, P0[1] + 0.2), 10.4, -0.22, 0.3], [...o(P0[0] - 0.1, DH + 0.6, P0[1] + 0.2), 9.7, -0.22, 0.29]],
    'send-one': [[...o(1.8, DH + 1.35, -0.8), 9.3, -0.1, 0.5], [...o(1.8, DH + 1.35, -0.8), 8.9, -0.1, 0.5]],   // (the caption at the bottom left since group 3; the laptop's lid is half shut behind the card)
    'photo-end:2': 'end:2',
  };
  for (const v of LIST) CAM[v] = LISTCAM;
  const SHOWN = { 'photo-end:2': 'Z' }; for (const v of STORY_OFFICE) SHOWN[v] = 'O';

  // ================= the helpers (world x, z; y: they stand on the desk) =================
  const ow = (x, z) => [O.x + x, O.z + z];
  const TB = (i) => ow(LAY.tray[0] - 0.9 + i * 0.9, LAY.tray[1] - 1.25);         // behind the in-tray, under the desk top (pass 2: 0.9 apart, was 0.75)
  // eating places round the pile: left of it facing right, behind it facing us, right of it facing left
  const EAT = [{ p: ow(P0[0] - 1.35, P0[1] + 0.35), f: -0.6 }, { p: ow(P0[0] - 0.05, P0[1] - 1.15), f: -HALF }, { p: ow(P0[0] + 1.35, P0[1] + 0.45), f: Math.PI + 0.25 }];
  // the list's helper in each shot: how far left of the work spot, how far in front of it, heading
  // (fur pass, 4 Dec 2026: the Blender helper is bigger than the stand-in and the left edge cut its face at the eye;
  // pass 2 had 1.45 0.35 -0.55, file 1.6 0.3 -0.5, sheet 1.85 0.4 -0.5)
  const LH = { draft: [1.5, -0.2, -1.25], file: [1.55, -0.2, -1.4], report: [1.5, -0.2, -1.25], sheet: [1.5, -0.2, -1.4], invoice: [1.6, -0.2, -1.35] };
  const POSE = {
    // pass 2: the one that pops first goes furthest (lavender, to the right of the pile), then ginger, then teal, so no
    // path crosses another helper; ginger lands in front of the pile (behind it, its face was hidden) and is behind it
    // at 9:03 in 'eat'. The pops stay on the sound's cues (t0 0.15, 0.39, 0.63).
    // Each rises in 0.2 s and is off at once on its own arc: the first longest and highest, the last short and low.
    'pop-up': [0, 1, 2].map((i) => ({ y: DH, arrive: { from: TB(i), to: [EAT[0].p, ow(2.0, 1.4), ow(P0[0] + 1.5, P0[1] + 0.15)][i], t0: POP_T0[i], fast: true, rise: 0.2, jumpAt: 0.2, jumpDur: POP_JUMP[i], h: [1.0, 1.6, 2.0][i] }, f: [-0.7, -HALF + 0.35, EAT[2].f + 0.45][i] })),
    // (fur pass, 4 Dec 2026: ginger lands 0.3 further left and lavender lands 0.3 further back, turned 0.45 more to the camera, so the
    // taller Blender helpers' faces are all clear at the end; ginger was in front of lavender's face)
    eat: EAT.map((e) => ({ ...e, y: DH })),
    // the list: one helper at each prop, a hop when it is done
    // (left of the prop, turned to it and to us, so the pile behind on the right stays in view)
    'list-draft': [null, null, { p: ow(LAY.work[0] - LH.draft[0], LAY.work[1] + LH.draft[1]), y: DH, f: LH.draft[2], pop: [1.15] }],
    'list-file': [{ p: ow(LAY.work[0] - LH.file[0], LAY.work[1] + LH.file[1]), y: DH, f: LH.file[2], pop: [1.2] }, null, null],
    'list-report': [null, null, { p: ow(LAY.work[0] - LH.report[0], LAY.work[1] + LH.report[1]), y: DH, f: LH.report[2], pop: [1.15] }],
    'list-sheet': [{ p: ow(LAY.work[0] - LH.sheet[0], LAY.work[1] + LH.sheet[1]), y: DH, f: LH.sheet[2], pop: [1.15] }, null, null],
    'list-invoice': [null, { p: ow(LAY.work[0] - LH.invoice[0], LAY.work[1] + LH.invoice[1]), y: DH, f: LH.invoice[2], pop: [1.2] }, null],
    // (group 3, 4 Dec 2026: teal and ginger stand right of the card, in front of the photo frame's lower half, turned to the
    // card, and hop at "Sent". The paw comes in from the left, so it crosses no fur, and the caption is at the bottom left.
    // Under the card the Blender helpers were cut by it and the paw came up through them.)
    'send-one': [{ p: ow(3.9, -0.7), y: DH, f: -HALF - 0.75, pop: [2.25] }, { p: ow(2.85, -0.35), y: DH, f: -HALF - 0.7, pop: [2.32] }, null],
    // the night (pass 2): all three left of the empty chair, in the lamp's light, turned so their own coats face us
    // (teal, ginger, lavender). Teal files the results that come off the screen, ginger keeps watch by the lamp,
    // lavender is asleep at the desk's left end. (Fur pass: teal 0.25 further back; the Blender teal is bigger than the
    // stand-in and its chest came through the in-tray's back wall.)
    // (Group 3, 4 Dec 2026: the camera is nearly level, so the helpers read only side by side, and the screen hides
    // whatever stands behind it at face height. Ginger hid behind teal and the screen. Now, left to right: lavender asleep
    // at the left end, turned to us and 0.2 further forward; the screen; ginger just right of it, watching it; teal
    // behind the in-tray, its face on the right, clear of the chair. Teal files the results into the tray.)
    'night-desk-2': [{ p: ow(-1.6, 0.05), y: DH, f: -0.6, pop: [1.6, 2.45, 3.3] }, { p: ow(-2.55, 0.45), y: DH, f: -HALF - 0.35 }, { p: ow(-4.75, -0.4), y: DH, f: -HALF + 0.3, sleep: true }],
    'photo-end:2': 'end:2',
  };

  // ================= the timeline =================
  const v3 = new THREE.Vector3(), camQ = new THREE.Quaternion();
  const arc = (a, b, k, lift) => v3.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k) + Math.sin(k * Math.PI) * lift, lerp(a.z, b.z, k));
  const hover = (obj, at, t, a, cam, s = 1) => { const kin = seg(t, a, a + 0.35); obj.visible = kin > 0; obj.position.set(at.x, at.y + Math.sin(t * 1.7) * 0.04, at.z); cam.getWorldQuaternion(camQ); obj.quaternion.copy(camQ).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.12, 0))); obj.scale.setScalar(Math.max(0.0001, E.back(kin)) * s); };
  const fly = (obj, from, to, t, a, dur, lift = 1.0, s0 = 0.9, s1 = 0.4) => { const k = tw(t, a, a + dur, E.io); obj.visible = k > 0 && k < 1; obj.position.copy(arc(from, to, k, lift)); obj.rotation.set(lerp(-1.3, 0, k), 0.2, (1 - k) * 0.7); obj.scale.setScalar(lerp(s0, s1, k)); };
  let presses = [];
  const isStory = (view) => view in SHOWN || view === 'after-evening';

  function pose(t, shot, view, ctx) {
    presses = []; bounceOn = 0; bounce.intensity = 0;
    S.visible = isStory(view) && view !== 'photo-end:2';
    newPhoto.visible = false;
    if (!S.visible) return;
    const lt = t - shot.a, name = shot.name, night = STORY_LIGHT[view] === 'night';
    const idx = STORY_OFFICE.indexOf(view), after = (v) => idx >= STORY_OFFICE.indexOf(v) || view === 'after-evening';

    // ---- the office as the story has it (the 5:02 exit is day.js's own, 'after-evening') ----
    if (view !== 'after-evening') {
      const [hh, mm] = STORY_CLOCK[name];
      officeSky.material.map = night ? skies.night : skies.day; officeClock.userData.set(hh + (STORY_CLOCK[name][2] === 'PM' && hh < 12 ? 12 : 0), mm);
      office.hideOld();
      // (the borrowed 5:02 shot hides the phone and the mug; here they are always on the desk)
      officeClock.visible = lapO.visible = lampO.visible = photoO.visible = phone.visible = mugO.visible = true;
      // the owner took the phone home at 5:02
      if (view === 'night-desk-2' || view === 'photo-end') phone.visible = false;
      // the owner: at the desk at night and in the morning; at home (not here) once the cavies have the desk
      const atDesk = ['night-desk', 'one-more', 'morning-desk'].includes(view);
      owner.visible = atDesk; chair.visible = true;
      // (shot 16 keeps shot 1's chair where it stood: empty, its back plainly seen; pass 1 turned it aside)
      chair.position.copy(CHAIR_O); chair.rotation.y = 0;
      // the laptop: open while the owner works, shut once the owner has gone home
      const shut = view === 'night-desk-2' || view === 'photo-end';
      // (shot 13, group 3: the lid half shut, so it hides behind the card and the caption at the bottom left is on light desk)
      lapO.userData.hinge.rotation.x = shut ? -1.52 : view === 'send-one' ? -0.5 : 0.22; lapO.userData.screen.material.emissiveIntensity = shut ? 0 : 0.5; lapO.updateMatrixWorld(true);
      // the lamp: on at night
      const lampOn = night ? 1 : 0; lampO.userData.set(lampOn); lampsOn.office = lampOn;
      lampO.updateMatrixWorld(true); lampO.userData.lightAt.getWorldPosition(lampOL.position); lampOL.intensity = lampOn * 16;
      // the phone: "Dinner's getting cold" at 9:47 (shot 1), dark after
      const ringK = view === 'night-desk' ? seg(lt, 1.55, 1.7) : 0; phoneT.set(ringK);
      phoneCard.userData.face.material.emissiveIntensity = ringK * 0.9; phone.position.y = DH + bump(lt, 1.55, 1.67) * 0.05 + bump(lt, 1.75, 1.87) * 0.05;
      // the photo glows a little at night so it reads in the dark room
      photoO.userData.ph.material.emissiveIntensity = newPhoto.material.emissiveIntensity = night ? 0.42 : 0;
    }

    // ---- the owner ----
    // (fur pass, 4 Dec 2026: typing, the owner leans 0.1, not 0.2, and looks at the top of the screen, SCR_UP above
    // its middle. The Blender head also nods toward what it looks at, and its face went down behind the laptop's lid.)
    const H0 = -HALF + 0.08, SCR_UP = 0.45, LEAN0 = 0.1, scr = () => lapO.userData.screen.getWorldPosition(V()).add(V(0, SCR_UP, 0));
    const phoneW = phone.localToWorld(V(0, 1.0, 0)), pileTop = enqLie(), btnW = BTN.clone().add(V(0, 0.3, 0));
    if (view === 'night-desk' || view === 'photo') {
      // typing; the phone lights up (1.55 s), a look at it (2.0 to 3.2), back to the screen
      const glance = view === 'night-desk' ? tw(lt, 1.95, 2.35) * (1 - tw(lt, 3.1, 3.6)) : 0;
      const look = scr().lerp(phoneW, glance);
      poseFigure(owner, { at: OWNER_O, heading: H0 + 0.25 * glance, lean: LEAN0 });
      poseFigure(owner, { at: OWNER_O, heading: H0 + 0.25 * glance, lean: LEAN0, hands: [keysAt(owner, 1, t), keysAt(owner, -1, t)], holds: [null, null], look, face: 'tired', blink: blinkAt(t, 1) });
    } else if (view === 'one-more') {
      // typing; the ping and the enquiry lands (0.55 to 1.0); the owner stops and looks at it (0.95 to 1.35); the
      // head sinks: a slow lean down toward the desk and a slump (1.55 to 2.7), the paws come off the keys
      const look1 = tw(lt, 0.95, 1.35), sink = tw(lt, 1.55, 2.7, E.io), off = tw(lt, 1.4, 1.9);
      // (pass 2: a bigger slump, so it reads past the laptop lid: the whole body sinks lower and the ears droop)
      const lean = LEAN0 + 0.28 * sink, squash = 1 - 0.12 * sink, heading = H0 + 0.18 * look1 * (1 - sink);
      poseFigure(owner, { at: OWNER_O, heading, lean });
      const keyL = keysAt(owner, 1, look1 > 0 ? t * 0 + 0.13 : t), keyR = keysAt(owner, -1, look1 > 0 ? 0.13 : t);
      const hands = [REST(-1).map((r, j) => lerp(keyL[j], r, off)), REST(1).map((r, j) => lerp(keyR[j], r, off))];
      const deskFront = L(0.2, DH, 0.6);
      const look = scr().lerp(pileTop, look1).lerp(deskFront, sink);
      poseFigure(owner, { at: OWNER_O, heading, lean, squash, hop: -0.42 * sink, hands, holds: [null, null], look, face: 'tired', blink: lt > 2.5 ? true : blinkAt(t, 1), ears: sink });
    } else if (view === 'morning-desk') {
      // the next morning, upright, paws on the desk: a look at the enquiry still on the pile (0.2 to 0.7), then from
      // the pile to the button (1.5 to 2.1), and a lean toward it (2.2 to 3.0)
      const toPile = tw(lt, 0.2, 0.7), toBtn = tw(lt, 1.5, 2.1), lean2 = tw(lt, 2.2, 3.0);
      const heading = H0 + 0.22 * toPile - 0.1 * toBtn;
      poseFigure(owner, { at: OWNER_O, heading, lean: 0.1 + 0.12 * lean2 });
      const look = scr().lerp(pileTop, toPile).lerp(btnW, toBtn);
      poseFigure(owner, { at: OWNER_O, heading, lean: 0.1 + 0.12 * lean2, hands: [REST(-1), REST(1)], holds: [null, null], look, face: toBtn > 0.5 ? 'happy' : 'flat', blink: blinkAt(t, 1), eyesFollow: true });
    }

    // ---- the pile ----
    const left = view === 'after-evening' ? 0 : PILE_LEFT[view] ?? (after('eat') ? 0 : PILE_N);
    const enqOn = after('one-more') && !after('eat');
    // the pile wobbles when the enquiry lands on it (shot 3, from 1.0 s): a lean that dies away, more at the top
    const wob = view === 'one-more' && lt > 1.0 ? Math.exp(-(lt - 1.0) * 4.5) * Math.sin((lt - 1.0) * 22) : 0;
    // (the pile is kept out of the photo close-up, shot 2, so it matches 17a but for the photo: a sliver showed at the left)
    pile.forEach((c, i) => { c.visible = i < left && view !== 'photo'; c.position.copy(c.userData.from); c.rotation.set(-HALF, c.userData.yaw, 0, 'YXZ'); c.scale.setScalar(1);
      const hk = i / PILE_N; c.position.x += wob * 0.09 * hk * hk; c.rotation.z = -wob * 0.05 * hk; });
    enq.visible = false;
    if (view === 'one-more') {
      // a ping and one more enquiry drops onto the top of the pile (0.55 to 1.0), lands with a small bounce
      const k = tw(lt, 0.55, 1.0, E.in); enq.visible = lt > 0.5;
      const top = enqLie(); enq.position.set(top.x + wob * 0.09, lerp(top.y + 3.2, top.y, k) + bump(lt, 1.0, 1.22) * 0.18, top.z);
      enq.rotation.set(-HALF + ENQ_TILT * k + (1 - k) * 0.5 + bump(lt, 1.0, 1.22) * 0.12, ENQ_YAW - (1 - k) * 0.6, -wob * 0.05, 'YXZ'); enq.scale.setScalar(ENQ_S);
    } else if (enqOn) { enq.visible = true; enq.position.copy(enqLie()); enq.rotation.set(-HALF + ENQ_TILT, ENQ_YAW, 0, 'YXZ'); enq.scale.setScalar(ENQ_S); }
    if (view === 'eat') {
      // the enquiry first, then the pile from the top, three at a time. (Fur pass, 4 Dec 2026: the teal helper at the
      // pile's left eats the enquiry. The middle one, behind the pile, ate it out of sight: its mouth is behind the pile.)
      ctx.feed(enq, t, shot.a + 0.3, 0.8, 0, enqLie(), { s0: ENQ_S, s1: 0.19, len: 2.0, yaw0: ENQ_YAW });
      const n = PILE_N - PILE_LEFT['list-draft'];
      for (let j = 0; j < n; j++) { const i = PILE_N - 1 - j; ctx.feed(pile[i], t, shot.a + 1.0 + Math.floor(j / 3) * 0.27 + (j % 3) * 0.06, 0.52, j % 3, pile[i].userData.from, { len: 1.4, yaw0: pile[i].userData.yaw, s1: 0.5 }); }
    }

    // ---- the in-tray and the button (the button is on the desk from the morning on) ----
    tray.visible = view !== 'photo' && view !== 'photo-end' && !LIST.includes(view);
    button.visible = after('morning-desk') && view !== 'photo-end';
    const HIT = shot.a + 1.75;
    bCap.position.y = 0.28 - (name === 'press-one' ? bump(t, HIT - 0.02, HIT + 0.3) * 0.15 : 0);
    { const k = name === 'press-one' ? seg(t, HIT + 0.05, HIT + 1.0) : 0; ring.visible = k > 0 && k < 1; ring.scale.setScalar(BS * (1 + E.out(k) * 4)); ring.material.opacity = (1 - k) * 0.6; }
    if (name === 'press-one') {
      button.updateMatrixWorld(true);
      presses.push({ paw: 'owner', in: shot.a + 0.4, hit: HIT, out: shot.b - 0.05, at: L(LAY.button[0], DH + (bCap.position.y + 0.343) * BS, LAY.button[1]), size: 1.4, edge: [0.75, -1.25], near: 0.62, dip: 0 });
    }

    // ---- the list ----
    for (const [v, list] of Object.entries(listProps)) for (const p of list) p.visible = view === v;
    fileDocs.forEach((d) => { d.visible = false; }); invCopy.visible = false;
    if (view === 'list-draft') { propTex.set(Math.round(tw(lt, 0.1, 1.15, E.lin) * 200) / 200); draftS.scale.setScalar(0.95 * (1 + bump(lt, 1.15, 1.4) * 0.04)); }
    if (view === 'list-file') {
      const k = seg(lt, 0.05, 0.4); fileF.scale.set(0.75, 0.75 * Math.max(0.0001, E.back(k)) * (1 + bump(lt, 0.95, 1.15) * 0.06 + bump(lt, 1.2, 1.4) * 0.05), 0.75);
      fileF.userData.label.visible = true;
      fileDocs.forEach((d, i) => fly(d, W.clone().add(V(1.6, 1.6, 0.4)), fileF.position.clone().add(V(0, 1.1, 0.12)), t, shot.a + 0.35 + i * 0.25, 0.55, 0.9, 0.85, 0.4));
    }
    if (view === 'list-report') repTex.set(tw(lt, 0.05, 0.95, E.lin), tw(lt, 1.0, 1.4, E.io));
    if (view === 'list-sheet') gridTex.set(tw(lt, 0.05, 1.3, E.lin));
    if (view === 'list-invoice') {
      invTex.set(tw(lt, 0.05, 0.85, E.lin));
      // the copy leaves from behind the invoice, low, so nothing crosses its heading (pass 1: from its face, over the heading)
      fly(invCopy, W.clone().add(V(0.1, 1.0, -0.45)), invFolder.position.clone().add(V(0, 0.9, 0.1)), t, shot.a + 0.9, 0.5, 0.7, 0.9, 0.45);
      invFolder.scale.set(0.7, 0.7 * (1 + bump(lt, 1.38, 1.62) * 0.08), 0.7);
    }

    // ---- send ----
    sendCard.visible = false;
    if (view === 'send-one') {
      const SHIT = shot.a + 2.1;
      hover(sendCard, SEND_AT, t, shot.a + 0.05, ctx.camera, SEND_S);
      sendCard.scale.multiplyScalar(1 - bump(t, SHIT - 0.04, SHIT + 0.2) * 0.05); sendTex.set(t >= SHIT + 0.05 ? 1 : 0);
      sendCard.updateMatrixWorld(true);
      presses.push({ paw: 'card', in: shot.a + 0.9, hit: SHIT, out: SHIT + 1.3, at: sendCard.localToWorld(V(-0.72, -0.3, 0.06)), size: 1.25 * SEND_S, edge: [-1.25, -0.35], near: 0.8, dip: 0.08 });   // (group 3: from the left edge, level and flatter; from below it came up through the helpers)
    }

    // ---- the overnight runs ----
    runG.visible = view === 'night-desk-2';
    bounceOn = view === 'night-desk-2' ? 1 : 0; bounce.intensity = bounceOn * BOUNCE.I;
    results.forEach((s) => { s.visible = false; }); zs.forEach((z) => { z.visible = false; });
    if (view === 'night-desk-2') {
      runT.set(lerp(0.15, 1.0, seg(lt, 0.3, 3.9)));
      // the results come off the screen and are filed into the in-tray, right of teal's face (group 3: they arc high, over
      // the helpers' heads; they used to land on a stack in front of the teal helper, where ginger stands now)
      runG.updateMatrixWorld(true); const from = runG.localToWorld(V(0.3, 1.4, 0.2)), RS = 0.55;
      results.forEach((s, i) => {
        const a0 = 0.9 + i * 0.85, k = tw(lt, a0, a0 + 0.6, E.io); s.visible = k > 0;
        s.position.copy(arc(from, L(-0.55 + i * 0.04, DH + 0.25 + i * 0.03, 1.35 + (i % 2) * 0.05), k, 1.3)); s.rotation.set(-HALF, 0, lerp(0, (i - 1) * 0.16, k)); s.scale.setScalar(lerp(0.5, 1, k) * RS);
        const sk = seg(lt, a0 + 0.65, a0 + 0.9); s.userData.stamp.visible = sk > 0; s.userData.stamp.scale.setScalar(Math.max(0.0001, lerp(2.2, 1, E.out5(sk)))); s.userData.stamp.material.opacity = sk;
      });
      const sl = POSE['night-desk-2'][2].p;
      // the z's rise from the sleeper's own head and drift left, away from the lamp shade
      zs.forEach((z, i) => { const k = ((t * 0.55 + i / 3) % 1); z.visible = true; z.position.set(sl[0] - 0.05 - k * 0.45, DH + 1.05 + k * 1.1, sl[1] + 0.2); ctx.camera.getWorldQuaternion(camQ); z.quaternion.copy(camQ); z.scale.setScalar(0.5 + k * 0.8); z.material.opacity = Math.sin(k * Math.PI) * 0.9; });
    }

    // ---- 17a: the same close framing as shot 2; the new photo slides down into the frame and settles ----
    if (view === 'photo-end') {
      const k = E.out(seg(lt, 0.25, 1.3)), settle = bump(lt, 1.3, 1.6);
      newPhoto.visible = k > 0; newPhoto.position.set(0, 0.82 + (1 - k) * 1.7 - settle * 0.03, 0.12);
    }
  }

  return { CAM, SHOWN, POSE, pose, presses: () => presses, isStory, lamps };
}
