// "One press" - the Cavies automation film. A deterministic timeline: film.render(t) draws second t.
// Cut like a launch film: short shots, hard cuts on the beat, a slow push inside each shot. No frame is type alone.
// One day shown twice: the owner's day before (day.js), one press, the work, the same moments given back.
// The cavies do the work by eating it: paper goes in, finished work comes out.
import '@fontsource/dm-serif-display/400.css';
import '@fontsource/dm-serif-display/400-italic.css';
import '@fontsource-variable/manrope/wght.css';
import './style.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode,
  SMAAEffect, TiltShiftEffect, VignetteEffect, KernelSize,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { C, E, clamp, lerp, seg, tw, bump, rng, mat, shadowed, card, folder, mug, plant, lamp, box } from './kit.js';
import { makeCavies } from './cavy.js';
import * as T from './tex.js';
import * as T2 from './tex2.js';
import { buildOverlay } from './overlay.js';
import { SHOTS, DURATION, shotAt, viewOf, STORY, HALF as HALF_SIDE } from './shots.js';
import { makeStory, STORY_OFFICE, STORY_LIGHT, STORY_RAMP, SPLIT } from './story.js';
import { makeDay } from './day.js';
import { pressPaw, posePaw, BODY as FBODY, ARM } from './family.js';
import * as T3 from './tex3.js';
import { makePasses } from './passes.js';
import { makePierce } from './pierce.js';

export const FPS = 30;
const W = 1920, H = 1080;
const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture');
const SS = Number(params.get('ss') || (CAPTURE ? 2 : 1));
const HALF = Math.PI / 2;

async function boot() {
  await Promise.all([
    document.fonts.load('400 40px "DM Serif Display"'), document.fonts.load('italic 400 40px "DM Serif Display"'),
    document.fonts.load('500 40px "Manrope Variable"'), document.fonts.load('800 40px "Manrope Variable"'),
  ]);
  await document.fonts.ready;
  await Promise.all([T3.loadPhotos(), T3.loadMark()]);   // the two photos in the frame (Blender stills, public/photo-*.jpg); the mark (the story cut's phone)

  const stage = document.getElementById('stage');
  const canvas = document.getElementById('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(SS); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.ground);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.3;

  const camera = new THREE.PerspectiveCamera(22, W / H, 1, 400);
  const sun = new THREE.DirectionalLight('#fffaf3', 2.05);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#ffffff', '#dcdcd6', 0.8); scene.add(hemi);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat(C.ground, { roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // One group per station. A station is drawn only in its own shots and in the closing wide shot.
  const G = {}; for (const k of 'ABCDEFGHOKPZ') { G[k] = new THREE.Group(); G[k].name = `set-${k}`; scene.add(G[k]); }   // (names: pierce.js's report)
  const SHOWN = { pile: 'A', press: 'A', munch: 'A', enquiry: 'A', board: 'B', draft: 'B', send: 'B', won: 'B', job: 'C', night: 'D', inbox: 'E', report: 'F', sheet: 'G', money: 'H', wide: 'ABCDEFGH' };
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  const stand = (group, tex, w, h, at, scale = 1.25, yaw = 0.08) => {
    const g = new THREE.Group(); g.position.copy(at); g.rotation.y = yaw; g.scale.setScalar(scale); group.add(g);
    const c = card(w, h, { d: 0.04, r: 0.05, tex }); c.position.set(0, h / 2 + 0.14, 0); c.rotation.x = -0.2; g.add(c);
    const base = new THREE.Mesh(box(w + 0.28, 0.14, 0.7, 0.05), mat(C.wine)); base.position.set(0, 0.07, -0.1); g.add(base);
    return shadowed(g);
  };
  const makeLock = () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(box(0.46, 0.38, 0.16, 0.07), mat(C.lime, { roughness: 0.4 })));
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 14, 28, Math.PI), mat('#f2f0ea', { roughness: 0.3, metalness: 0.6 })); shackle.position.y = 0.19; g.add(shackle);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 20), mat(C.ink)); hole.rotation.x = HALF; hole.position.z = 0.085; g.add(hole);
    g.userData.shackle = shackle; return shadowed(g);
  };

  // ================= station A: the desk before =================
  const R = rng(11);
  const clutter = [];
  const docNames = ['Invoice', 'Quote', 'Minutes', 'Drawing list', 'Letter', 'Report', 'Fee sheet', 'To do'];
  const noteCols = [C.lime, C.lilac, C.teal, C.pink];
  for (let i = 0; i < 30; i++) {
    const isNote = i % 4 === 3;
    const c = isNote ? card(0.62, 0.62, { d: 0.02, r: 0.03, tex: T.noteTex(noteCols[Math.floor(i / 4) % 4]) }) : card(1.0, 1.4, { d: 0.02, r: 0.03, tex: T.docTex(docNames[i % 8], i + 1) });
    const a = R() * Math.PI * 2, rad = Math.sqrt(R());
    c.userData.from = P(0.5 + Math.cos(a) * rad * 3.1, 0.012 + i * 0.022, -0.7 + Math.sin(a) * rad * 1.6);
    c.userData.yaw = (R() - 0.5) * 2.4; c.userData.len = isNote ? 0.62 : 1.4;
    G.A.add(c); clutter.push(c);
  }
  const mugA = mug(); mugA.position.set(-3.9, 0, -1.6); mugA.rotation.y = 0.6; G.A.add(mugA);
  const email = card(3.0, 2.0, { d: 0.05, r: 0.12, tex: T.emailTex() }); G.A.add(email);

  const BTN = P(3.3, 0, 1.6);
  const button = new THREE.Group(); button.position.copy(BTN); G.A.add(button);
  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.04, 0.22, 64), mat(C.white)); bBase.position.y = 0.11; button.add(bBase);
  const bCap = new THREE.Group(); button.add(bCap);
  const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.8, 0.34, 64), mat(C.wine, { roughness: 0.45 })); capM.position.y = 0.17; bCap.add(capM);
  // the label sits in the middle of the cap (Meow, 2 Dec 2026), turned to the press camera; the paw covers it only as it presses
  const capTop = new THREE.Mesh(new THREE.CircleGeometry(0.74, 64), mat('#ffffff', { map: T3.buttonTex('New', 'proposal', C.wine, '#ffffff'), roughness: 0.45 }));
  capTop.rotation.set(-HALF, 0, 0.28); capTop.position.y = 0.343; capTop.userData.noCast = true; bCap.add(capTop);
  shadowed(button);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.0, 96), new THREE.MeshBasicMaterial({ color: C.limeDeep, transparent: true, opacity: 0, depthWrite: false }));
  ring.rotation.x = -HALF; ring.position.set(BTN.x, 0.02, BTN.z); G.A.add(ring);
  const ownerPaw = pressPaw(); scene.add(ownerPaw);   // the owner presses the button (a pointer until 2 Dec 2026)
  const cardPaw = pressPaw(); scene.add(cardPaw);     // and Send, Won and Sign off (the pointer arrow until pass 2): one paw presses everything

  const FOLDER = P(3.0, 0, -3.4);
  const leadFolder = folder(2.5, 1.8, { frontTex: T.folderLabelTex('P-0412', '14 Harbour Lane'), tabX: -0.62, d: 0.1 });
  leadFolder.position.copy(FOLDER); leadFolder.rotation.y = 0.1; G.A.add(leadFolder);
  const attach = [0, 1].map((i) => { const a = card(0.7, 0.98, { d: 0.02, r: 0.03, tex: T.docTex(i ? 'Brief' : 'Plans', 3 + i) }); G.A.add(a); return a; });

  // ================= station B: logged, drafted, sent =================
  const board = new THREE.Group(); board.position.set(13.7, 0, -2.0); board.rotation.x = -0.08; G.B.add(board);
  const panel = card(6.2, 3.6, { d: 0.14, r: 0.16, tex: T.boardTex() }); panel.position.y = 2.45; board.add(panel);
  for (const sx of [-2.4, 2.4]) { const leg = new THREE.Mesh(box(0.16, 0.9, 0.16, 0.05), mat(C.wine)); leg.position.set(sx, 0.4, 0.02); board.add(leg); }
  const colX = [-1.98, 0, 1.98], rowY = (r) => 2.45 + 0.52 - r * 0.74;
  for (const [c, r] of [[0, 0], [0, 1], [1, 0], [2, 0]]) { const p = card(1.72, 0.62, { d: 0.05, r: 0.08, tex: T.tileTex('', '') }); p.position.set(colX[c], rowY(r), 0.15); board.add(p); }
  const tile = card(1.72, 0.62, { d: 0.06, r: 0.08, tex: T.tileTex('P-0412', 'Harbour Lane', C.lime) }); board.add(tile);
  shadowed(board);
  const propTex = T.proposalTex();
  const proposal = stand(G.B, propTex, 1.62, 2.26, P(10.1, 0, 1.0), 1.4, 0.1);
  const sendTex = T.confirmTex('Send P-0412 to Dana?', 'Fee proposal · 14 Harbour Lane', 'Send', 'Sent');
  const sendCard = card(3.0, 1.44, { d: 0.05, r: 0.12, tex: sendTex }); G.B.add(sendCard);
  const wonTex = T.confirmTex('Dana said yes.', 'Open the job for P-0412?', 'Won', 'Job J-0188 open', 'P-0412 · 14 Harbour Lane');
  const wonCard = card(3.0, 1.44, { d: 0.05, r: 0.12, tex: wonTex }); G.B.add(wonCard);
  const reply = card(2.4, 1.6, { d: 0.05, r: 0.1, tex: T2.mailTex('Dana Whitlock', 'Yes please, go ahead.', 'DW', C.lilac) }); G.B.add(reply);
  // a small burst of paper confetti when the job is won
  const CR = rng(5), confCols = [C.lime, C.lilac, C.teal, C.wine, C.cream, C.pink];
  const confetti = Array.from({ length: 46 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), mat(confCols[i % 6], { side: THREE.DoubleSide, roughness: 0.8 })); m.castShadow = true;
    const a = CR() * Math.PI * 2, sp = 1.6 + CR() * 3.2; m.userData.v = P(Math.cos(a) * sp, 3.2 + CR() * 3.4, Math.sin(a) * sp * 0.6 + 0.6); m.userData.spin = P(CR() * 9, CR() * 9, CR() * 9);
    G.B.add(m); return m;
  });
  const planeG = new THREE.BufferGeometry();
  planeG.setAttribute('position', new THREE.Float32BufferAttribute([0.6, 0, 0, -0.5, 0.06, 0.42, -0.5, 0.02, 0, 0.6, 0, 0, -0.5, 0.02, 0, -0.5, 0.06, -0.42, 0.6, 0, 0, -0.5, 0.02, 0, -0.5, -0.2, 0], 3));
  planeG.computeVertexNormals();
  const paperPlane = new THREE.Mesh(planeG, mat(C.white, { side: THREE.DoubleSide })); paperPlane.castShadow = true; G.B.add(paperPlane);

  // ================= station C: the job sets itself up =================
  const tray = new THREE.Group(); tray.position.set(21.6, 0, 0); tray.rotation.y = 0.2; G.C.add(tray);
  const wm = mat(C.white, { roughness: 0.7 });
  const trayBox = new THREE.Group(); tray.add(trayBox);
  for (const [w, h, d, x, y, z] of [[2.9, 0.12, 2.3, 0, 0.06, 0], [2.9, 0.6, 0.12, 0, 0.3, 1.09], [2.9, 0.6, 0.12, 0, 0.3, -1.09], [0.12, 0.6, 2.3, 1.39, 0.3, 0], [0.12, 0.6, 2.3, -1.39, 0.3, 0]]) { const m = new THREE.Mesh(box(w, h, d, 0.05), wm); m.position.set(x, y, z); trayBox.add(m); }
  const plate = card(2.2, 0.38, { d: 0.02, r: 0.06, tex: T.plateTex('J-0188 · 14 Harbour Lane') }); plate.position.set(0, 0.31, 1.16); trayBox.add(plate);
  const jobFolders = ['Drawings', 'Reports', 'Calcs', 'Letters', 'Fees'].map((n, i) => {
    const fees = i === 4;
    const f = folder(2.4, 1.3, { color: fees ? '#8a4a5a' : [C.manila, '#f3e3b8', C.manila, '#f3e3b8'][i], tabX: -0.86 + i * 0.43, tabW: 0.66, tabTex: T.tabTex(n, fees ? C.wine : C.white, fees ? '#ffffff' : C.ink) });
    f.userData.home = { z: -0.78 + i * 0.36, y: 0.12 + (4 - i) * 0.13 };
    tray.add(f); return f;
  });
  const templates = ['Report', 'Calcs', 'Letter', 'Drawing list'].map((n, i) => { const s = card(0.86, 1.2, { d: 0.02, r: 0.03, tex: T.docTex(n, i + 2) }); tray.add(s); return s; });
  const lock = makeLock(); tray.add(lock);
  shadowed(tray);
  const plantC = plant(); plantC.position.set(25.0, 0, -1.7); G.C.add(plantC);

  // ================= station D: the night shift =================
  const lampD = lamp(); lampD.position.set(28.7, 0, 2.9); lampD.rotation.y = -0.5; G.D.add(lampD);
  const lampLight = new THREE.PointLight('#ffcf8a', 0, 16, 1.7); lampLight.position.set(29.8, 2.6, 3.3); scene.add(lampLight);
  const glow = new THREE.PointLight(C.lime, 0, 12, 1.8); glow.position.set(37.4, 1.8, 2.2); scene.add(glow);
  const towers = [33.2, 35.2].map((x) => {
    const g = new THREE.Group(); g.position.set(x, 0, -1.0); G.D.add(g);
    const body = new THREE.Mesh(box(1.35, 2.8, 2.0, 0.12, 6), mat(C.tower, { roughness: 0.5 })); body.position.y = 1.4; g.add(body);
    const leds = [];
    for (let i = 0; i < 9; i++) {
      const l = new THREE.Mesh(box(0.62, 0.11, 0.04, 0.03), new THREE.MeshStandardMaterial({ color: '#4a3a40', emissive: C.lime, emissiveIntensity: 0, roughness: 0.4 }));
      l.position.set(0, 0.6 + i * 0.2, 1.01); l.userData.noCast = true; g.add(l); leds.push(l);
    }
    const slot = new THREE.Mesh(box(0.95, 0.05, 0.04, 0.02), mat('#120c0e')); slot.position.set(0, 0.36, 1.01); g.add(slot);
    shadowed(g); g.userData.leds = leds; return g;
  });
  const statTex = T.statusTex();
  const monitor = new THREE.Group(); monitor.position.set(37.9, 0, -0.6); monitor.rotation.y = -0.38; G.D.add(monitor);
  const screen = card(3.2, 1.7, { d: 0.1, r: 0.12, tex: statTex, back: C.tower }); screen.position.y = 1.55; screen.rotation.x = -0.1; monitor.add(screen);
  screen.userData.face.material = new THREE.MeshStandardMaterial({ color: '#ffffff', map: statTex, emissive: '#ffffff', emissiveMap: statTex, emissiveIntensity: 0.3, roughness: 0.4 });
  const mStem = new THREE.Mesh(box(0.2, 0.8, 0.14, 0.05), mat(C.tower)); mStem.position.set(0, 0.4, -0.02); monitor.add(mStem);
  const mFoot = new THREE.Mesh(box(1.3, 0.1, 0.7, 0.04), mat(C.tower)); mFoot.position.set(0, 0.05, 0); monitor.add(mFoot);
  shadowed(monitor);
  const stampT = T.stampTex();
  const results = [1, 2, 3].map((n) => {
    const s = card(1.3, 1.82, { d: 0.02, r: 0.04, tex: T.resultTex(n) });
    const st = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), new THREE.MeshStandardMaterial({ map: stampT, transparent: true, roughness: 0.6, emissive: C.lime, emissiveMap: stampT, emissiveIntensity: 0.25 }));
    st.position.set(0.2, -0.42, 0.03); st.rotation.z = -0.2; s.add(st); s.userData.stamp = st;
    G.D.add(s); return s;
  });
  const zT = T.zTex();
  const zs = [0, 1, 2].map(() => { const z = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: zT, transparent: true, depthWrite: false })); scene.add(z); return z; });

  // ================= the everyday work: a second row of stations =================
  const Z2 = -11;
  // E: documents come in
  const OE = P(5, 0, Z2);
  const recv = folder(2.3, 1.6, { frontTex: T.folderLabelTex('Received', 'J-0188 · today'), tabX: -0.55, d: 0.1 }); recv.position.set(OE.x - 2.5, 0, OE.z - 0.8); recv.rotation.y = 0.2; G.E.add(recv);
  const waitTex = T2.waitingTex();
  const waitCard = card(3.0, 1.74, { d: 0.05, r: 0.12, tex: waitTex }); G.E.add(waitCard);
  const mails = [['Kit Arden', 'Drawings, rev C', 'KA', C.teal], ['Noor Vale', 'Survey report', 'NV', C.lime]].map((m) => { const c = card(1.5, 1.0, { d: 0.03, r: 0.07, tex: T2.mailTex(...m) }); G.E.add(c); return c; });
  const recvDocs = [0, 1].map((i) => { const a = card(0.7, 0.98, { d: 0.02, r: 0.03, tex: T.docTex(i ? 'Survey' : 'Drawings', 5 + i) }); G.E.add(a); return a; });
  // F: reports
  const OF = P(14, 0, Z2);
  const repTex = T2.reportTex();
  stand(G.F, repTex, 1.9, 2.64, P(OF.x + 0.4, 0, OF.z - 0.5), 1.25, 0.06);
  const tplBox = new THREE.Group(); tplBox.position.set(OF.x - 3.3, 0, OF.z - 1.3); tplBox.rotation.y = 0.25; G.F.add(tplBox);
  const tb = new THREE.Mesh(box(2.3, 0.6, 0.9, 0.06), mat(C.white, { roughness: 0.7 })); tb.position.y = 0.3; tplBox.add(tb);
  const tplPlate = card(2.0, 0.36, { d: 0.02, r: 0.06, tex: T.plateTex('Templates') }); tplPlate.position.set(0, 0.3, 0.46); tplBox.add(tplPlate);
  ['Report', 'Letter', 'Memo'].forEach((n, i) => { const s = card(0.9, 1.26, { d: 0.02, r: 0.03, tex: T.docTex(n, i + 2) }); s.position.set(-0.6 + i * 0.6, 1.05, -0.15 + i * 0.12); s.rotation.x = -0.18; tplBox.add(s); });
  shadowed(tplBox);
  const tplFly = card(0.9, 1.26, { d: 0.02, r: 0.03, tex: T.docTex('Report', 2) }); G.F.add(tplFly);
  const signTex = T.confirmTex('Report ready.', 'All four sections checked', 'Sign off', 'Signed off', 'Your name goes on it');
  const signCard = card(3.0, 1.44, { d: 0.05, r: 0.12, tex: signTex }); G.F.add(signCard);
  const notes = [0, 1, 2].map((i) => { const c = card(0.62, 0.62, { d: 0.02, r: 0.03, tex: T2.scribbleTex([C.lime, C.lilac, C.teal][i], i + 1) }); c.userData.from = P(OF.x + 3.6 + i * 0.75, 0.02, OF.z + 2.7 + (i % 2) * 0.3); c.userData.yaw = (i - 1) * 0.4; G.F.add(c); return c; });
  // G: spreadsheets
  const OG = P(23, 0, Z2);
  const gridTex = T2.gridTex();
  stand(G.G, gridTex, 3.3, 2.2, P(OG.x - 0.4, 0, OG.z - 0.5), 1.15, 0.06);
  const tapeTex = T2.tapeTex(); tapeTex.wrapT = THREE.ClampToEdgeWrapping;
  const TAPE = 3.2; const tape = card(0.45, TAPE, { d: 0.02, r: 0.03, tex: tapeTex }); G.G.add(tape);
  // H: invoices and figures
  const OH = P(32, 0, Z2);
  const invTex = T2.invoiceTex();
  stand(G.H, invTex, 1.8, 2.18, P(OH.x - 0.2, 0, OH.z - 0.5), 1.3, 0.06);
  const invFolder = folder(2.2, 1.5, { color: '#8a4a5a', tabX: -0.5, tabW: 0.95, tabTex: T.tabTex('Invoices', C.wine, '#ffffff'), d: 0.1 }); invFolder.position.set(OH.x - 3.3, 0, OH.z - 0.2); invFolder.rotation.y = 0.25; G.H.add(invFolder);
  const invLock = makeLock(); invLock.position.set(0.3, 0.7, 0.2); invFolder.add(invLock);
  const invCopy = card(0.8, 1.0, { d: 0.02, r: 0.03, tex: T.docTex('Invoice', 4) }); G.H.add(invCopy);
  const figTex = T2.figuresTex();
  const figCard = card(3.0, 1.74, { d: 0.05, r: 0.12, tex: figTex }); G.H.add(figCard);
  const receipts = [0, 1, 2].map((i) => { const c = card(0.5, 0.7, { d: 0.02, r: 0.03, tex: T2.receiptTex(i + 1) }); c.userData.from = P(OH.x + 3.0 + i * 0.62, 0.02 + i * 0.01, OH.z + 3.0 + (i % 2) * 0.25); c.userData.yaw = (i - 1) * 0.5; G.H.add(c); return c; });

  // ================= the cavies =================
  // Where each of the three is in each shot. p: stands there. p0 -> p1: scoots there by t1 (seconds into the
  // shot). f: the way it faces. pop: when it hops (seconds into the shot).
  const FIN = -0.62;
  const POSE = {
    munch: [{ p0: [9, -6.5], p1: [0.5, -3.4], t1: 1.0, f: -HALF }, { p0: [7, -6.7], p1: [-1.8, -3.0], t1: 1.1, f: -HALF + 0.25 }, { p0: [11, -6.3], p1: [2.8, -3.0], t1: 1.2, f: -HALF - 0.25 }],
    enquiry: [{ p: [0.5, -3.4], f: -HALF, pop: [1.1] }, { p: [-1.8, -3.0], f: -HALF + 0.25 }, null],
    board: [null, { p: [16.3, -0.7], f: -2.0, pop: [0.75] }, null],
    draft: [null, null, { p: [7.9, 1.7], f: -0.3, pop: [2.92] }],
    send: [null, { p: [17.5, 0.6], f: -2.4, pop: [1.5] }, { p: [18.0, 2.2], f: -2.6, pop: [1.62] }],
    won: [null, { p: [17.3, 0.1], f: -2.2, pop: [2.25, 3.0] }, { p: [18.3, 1.2], f: -2.5, pop: [2.35, 3.1] }],
    job: [{ p: [19.4, 0.7], f: -0.5, pop: [3.65] }, { p: [24.3, 0.5], f: -1.9, pop: [3.75] }, { p: [24.0, -1.1], f: -2.1, pop: [3.85] }],
    inbox: [null, { p: [OE.x + 0.4, OE.z + 0.6], f: -1.05, pop: [2.9] }, null],
    report: [null, null, { p: [OF.x + 2.6, OF.z + 1.0], f: -1.05, pop: [3.75] }],
    sheet: [{ p: [OG.x + 2.9, OG.z + 0.6], f: -0.95, pop: [2.92] }, null, null],
    money: [null, { p: [OH.x + 2.3, OH.z + 1.3], f: -1.05, pop: [2.9] }, null],
    night: [{ p: [30.9, 1.3], f: -0.5 }, { p: [32.1, 2.0], f: -0.9 }, { p: [32.3, 0.5], f: -0.2 }],
    wide: [{ p: [15.5, 6.5], f: FIN, pop: [0.9, 2.3] }, { p: [17.1, 7.3], f: FIN, pop: [1.02, 2.42] }, { p: [18.6, 6.2], f: FIN, pop: [1.14, 2.54] }],
    // 'end:2' (after the photo): pops count from the start of the whole shot, so they add the photo's 2.3 s
    'end:2': [{ p: [68.4, 30], f: -HALF + 0.25, pop: [2.6, 4.1, 5.6] }, { p: [70.3, 30.5], f: -HALF, pop: [2.75, 4.25, 5.75] }, { p: [72.2, 30], f: -HALF - 0.25, pop: [2.9, 4.4, 5.9] }],
  };
  const day = makeDay({ scene, G, story: STORY ? { views: STORY_OFFICE, light: STORY_LIGHT, ramp: STORY_RAMP } : null });
  Object.assign(POSE, day.POSE); Object.assign(SHOWN, day.SHOWN);
  const cavies = makeCavies(); cavies.forEach((c) => scene.add(c));
  const base = [null, null, null], nom = [0, 0, 0];
  // y: the height it stands at (the owner's desk). arrive: out of the in-tray in a somersault. stretch: when it stretches.
  function cavyBase(i, t, shot, view) {
    const sp = POSE[view] && POSE[view][i];
    if (!sp) return null;
    const lt = t - shot.a - (shot.lead || 0); let pop = 0;   // lead: the story cut's borrowed shots
    const Y0 = sp.y || 0;                                     // the story cut: the arrive and the scoot on the owner's desk
    for (const p of sp.pop || []) { const k = seg(lt, p, p + 0.5); if (k > 0 && k < 1) pop = k; }
    if (sp.arrive) {
      // the story cut's pop-up sets its own rise, jump start, jump length and arc height (the old cut: 0.28, 0.34, 0.6, 2.0)
      // and `fast`: away from the in-tray at once, so the next one up has room
      const A = sp.arrive, R = A.rise ?? 0.28, J0 = A.t0 + (A.jumpAt ?? 0.34), J1 = J0 + (A.jumpDur ?? 0.6), HH = A.h ?? 2.0;
      const rise = seg(lt, A.t0, A.t0 + R), jump = seg(lt, J0, J1), land = bump(lt, J1, J1 + 0.26);
      const ex = A.fast ? 1 - (1 - jump) * (1 - jump) : E.io(jump);
      const x = lerp(A.from[0], A.to[0], ex), z = lerp(A.from[1], A.to[1], ex);
      const y = jump > 0 ? Math.sin(jump * Math.PI) * HH + (1 - jump) * 0.75 : lerp(-1.3, 0.75, E.out(rise));
      return { x, z, y: Y0 + Math.max(-1.3, y), heading: sp.f, hop: 0, sq: 1 - land * 0.22, pop: lt > J1 + 0.26 ? pop : 0, ground: Y0, roll: -E.io(jump) * Math.PI * 2 };   // pop: the story cut's handover waves after landing (no pops in the old cut's arrive)
    }
    if (sp.path) {
      // the story cut, round 3 ('go', 'handover'): a run along a list of points [x, z], from t0 to t1 (eased), with
      // the scoot's hop; it faces the way it runs and turns to f at the end
      const P = sp.path, segL = P.slice(1).map((q, j) => Math.hypot(q[0] - P[j][0], q[1] - P[j][1])), L = segL.reduce((s, x) => s + x, 0);
      const k = E.io(seg(lt, sp.t0, sp.t1)); let d = k * L, j = 0; while (j < segL.length - 1 && d > segL[j]) { d -= segL[j]; j++; }
      const u = segL[j] ? Math.min(1, d / segL[j]) : 1, a = P[j], b = P[j + 1];
      const moving = k > 0.002 && k < 0.998, ph = (k * L) / 0.95 + i * 0.37, travel = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      const f0 = sp.f0 ?? sp.f, fN = travel + Math.atan2(Math.sin(sp.f - travel), Math.cos(sp.f - travel)), hd = lt < sp.t0 ? f0 : lt > sp.t1 ? sp.f : lerp(travel, fN, tw(lt, sp.t1 - 0.3, sp.t1));   // fN: f by the shorter turn
      const sN = travel + Math.atan2(Math.sin(f0 - travel), Math.cos(f0 - travel)), hd2 = lt < sp.t0 + 0.25 ? lerp(sN, hd, tw(lt, sp.t0, sp.t0 + 0.25)) : hd;   // and from f0 into the run
      return { x: lerp(a[0], b[0], u), z: lerp(a[1], b[1], u), y: Y0, ground: Y0, heading: lt < sp.t0 ? f0 : hd2, hop: moving ? Math.abs(Math.sin(ph * Math.PI)) * 0.25 : 0, sq: moving ? 1 + 0.08 * Math.cos(ph * Math.PI * 2) : 1, pop, popH: sp.popH };   // popH: r9 'next' (none of the older runs sets it)
    }
    if (sp.p) { let sq = 1; for (const s0 of sp.stretch || []) sq *= 1 + 0.3 * bump(lt, s0, s0 + 0.6); return { x: sp.p[0], z: sp.p[1], y: sp.y || 0, heading: sp.f, hop: 0, sq, pop, popH: sp.popH, sleep: !!sp.sleep, ground: Y0 }; }   // popH (fur r5, the story's done): the hop's height, 0.7 if not given
    const k = E.out(seg(lt, 0, sp.t1));
    const dx = sp.p1[0] - sp.p0[0], dz = sp.p1[1] - sp.p0[1], L = Math.hypot(dx, dz);
    const moving = k < 0.995, ph = (L * k) / 0.95 + i * 0.37, travel = Math.atan2(-dz, dx);
    return { x: sp.p0[0] + dx * k, z: sp.p0[1] + dz * k, y: Y0, ground: Y0, heading: lerp(travel, sp.f, tw(lt, sp.t1 - 0.45, sp.t1)), hop: moving ? Math.abs(Math.sin(ph * Math.PI)) * 0.2 : 0, sq: moving ? 1 + 0.08 * Math.cos(ph * Math.PI * 2) : 1, pop };
  }
  // A cavy eats a flat thing: it lifts to the mouth, then slides in and is gone.
  // The mouth is the middle of the Blender cavy's "w" lips, just below its nose (blender/cavy_lib.py: nose at
  // y 0.505, lips from 0.379 to 0.421), in the cavy body's own frame, so the card follows the chewing wobble.
  // The card is placed once the cavies are posed (placeFed); the card each cavy holds goes to the state (bite).
  const MOUTH = new THREE.Vector3(0.7, 0.405, 0), mouthV = new THREE.Vector3(), fedLater = [], bite = [null, null, null];
  const cardW = (item) => {
    if (item.userData.w === undefined) { const g = item.userData.body && item.userData.body.geometry; if (g) { g.computeBoundingBox(); item.userData.w = g.boundingBox.max.x - g.boundingBox.min.x; } else item.userData.w = null; }
    return item.userData.w;
  };
  // lift: the share of dur spent lifting it to the mouth (the rest goes in). consume(kb): for a long strip (the
  // number tape) that is eaten from its near end instead of sliding in whole: its far end stays put, it gets shorter,
  // and the callback scrolls its texture.
  function feed(item, t, a, dur, ci, from, o = {}) {
    const { s0 = 1, s1 = 0.5, len = 1.4, yaw0 = 0, lift = 0.45, consume = null, via = null } = o;   // via (fur r7): a world point the flight curves through, in place of the arc
    const k = seg(t, a, a + dur); const c = base[ci];
    item.userData.eaten = k > 0 && k < 1 ? `helper${ci}` : null;   // fur r6: on its way into helper ci's mouth (pierce.js leaves it out)
    if (consume) consume(seg(k, lift, 1));
    if (k <= 0 || !c) { item.visible = k <= 0; item.position.copy(from); item.rotation.set(-HALF, yaw0, 0, 'YXZ'); item.scale.setScalar(s0); return; }
    if (k >= 1) { item.visible = false; return; }
    item.visible = true;
    const fx = Math.cos(c.heading), fz = -Math.sin(c.heading);
    const ka = E.io(seg(k, 0, lift)), kb = seg(k, lift, 1), L = len * s1, sc = lerp(s0, s1, ka) * (consume ? 1 : 1 - 0.3 * kb);
    fedLater.push(() => {
      const m = cavies[ci].userData.b.localToWorld(mouthV.copy(MOUTH));
      const Lr = consume ? L * Math.max(0.001, 1 - kb) : L;
      const sx = m.x + fx * (Lr / 2 + 0.06), sz = m.z + fz * (Lr / 2 + 0.06), slide = consume ? 0 : L * kb;
      if (via) { const u = 1 - ka, b = (p, q, r) => u * u * p + 2 * u * ka * q + ka * ka * r; item.position.set(b(from.x, via.x, sx) - fx * slide, b(from.y, via.y, m.y), b(from.z, via.z, sz) - fz * slide); }
      else item.position.set(lerp(from.x, sx, ka) - fx * slide, lerp(from.y, m.y, ka) + Math.sin(ka * Math.PI) * 0.45, lerp(from.z, sz, ka) - fz * slide);
    });
    let yawT = Math.atan2(-fx, -fz); while (yawT - yaw0 > Math.PI) yawT -= Math.PI * 2; while (yawT - yaw0 < -Math.PI) yawT += Math.PI * 2;
    item.rotation.set(-HALF + 0.06 * ka, lerp(yaw0, yawT, ka), 0, 'YXZ');
    item.scale.setScalar(sc); if (consume) item.scale.y = sc * Math.max(0.001, 1 - kb);
    if (kb > 0) {
      nom[ci] = 1; const w = cardW(item);
      if (w && (!bite[ci] || kb < bite[ci].kb)) bite[ci] = { kb, w: w * sc };       // the newest card in the mouth is the one held
    }
  }
  function placeFed() {
    for (const c of cavies) c.updateMatrixWorld(true);
    for (const f of fedLater) f();
    fedLater.length = 0;
  }

  // ================= camera: one slow push per shot =================
  const CAM = {
    pile: [[0.6, 0.9, 0.1, 14.6, 0.32, 0.62], [0.7, 0.9, 0.1, 13.5, 0.3, 0.62]],
    press: [[3.0, 0.5, 1.5, 9.6, 0.28, 0.6], [3.1, 0.5, 1.5, 8.8, 0.26, 0.6]],
    munch: [[0.5, 0.4, -1.9, 15.6, 0.1, 0.5], [0.5, 0.4, -2.2, 14.2, 0.08, 0.5]],
    enquiry: [[1.6, 0.8, -3.2, 11.4, 0.14, 0.42], [1.7, 0.8, -3.2, 10.6, 0.12, 0.42]],
    board: [[13.6, 1.9, -1.6, 14.4, 0.14, 0.44], [13.7, 1.9, -1.6, 13.6, 0.12, 0.44]],
    draft: [[9.4, 1.55, 1.0, 12.4, 0.2, 0.38], [9.4, 1.55, 1.0, 11.6, 0.18, 0.38]],
    send: [[15.0, 0.9, 2.2, 12.0, 0.03, 0.4], [15.1, 0.9, 2.2, 11.3, 0.0, 0.4]],
    won: [[14.0, 1.3, 0.4, 17.0, 0.06, 0.42], [14.1, 1.3, 0.4, 16.0, 0.04, 0.42]],
    job: [[21.9, 1.0, 0.1, 13.6, 0.24, 0.6], [22.0, 1.0, 0.1, 12.7, 0.2, 0.6]],
    inbox: [[OE.x + 0.8, 0.7, OE.z + 0.6, 14.4, 0.12, 0.44], [OE.x + 0.9, 0.7, OE.z + 0.6, 13.5, 0.1, 0.44]],
    report: [[OF.x + 0.5, 0.75, OF.z + 0.3, 16.2, 0.1, 0.42], [OF.x + 0.6, 0.75, OF.z + 0.3, 15.2, 0.08, 0.42]],
    sheet: [[OG.x + 0.9, 0.8, OG.z + 0.6, 14.4, 0.12, 0.44], [OG.x + 1.0, 0.8, OG.z + 0.6, 13.5, 0.1, 0.44]],
    money: [[OH.x + 0.6, 0.6, OH.z + 0.6, 15.4, 0.12, 0.44], [OH.x + 0.7, 0.6, OH.z + 0.6, 14.5, 0.1, 0.44]],
    night: [[34.5, 2.1, 0.4, 22.0, 0.3, 0.56], [34.7, 2.1, 0.4, 20.6, 0.25, 0.56]],
    wide: [[20, 0.6, -5.5, 60, 0.9, 0.46], [19.6, 0.6, -5.5, 63, 0.95, 0.46]],
    'end:2': [[70.3, 2.5, 30, 15.5, 0, 0.3], [70.3, 2.5, 30, 14.6, 0, 0.3]],
  };
  Object.assign(CAM, day.CAM);
  // the story cut (story.js): its office views; a string borrows another view's entry ('photo-end:2' is the old end card)
  const story = STORY ? makeStory({ scene, office: day.office }) : null;
  if (story) {
    for (const [dst, src] of [[CAM, story.CAM], [POSE, story.POSE], [SHOWN, story.SHOWN]]) for (const [k, v] of Object.entries(src)) dst[k] = typeof v === 'string' && dst !== SHOWN ? dst[v] : v;
  }
  const camT = new THREE.Vector3();
  let camRig = null;
  const SUN = [-38, 80, 46];
  function setCamera(t, shot, view, sunDir = SUN) {
    const c = CAM[view]; const span = shot.mid === undefined ? [shot.a, shot.b] : view.endsWith(':2') ? [shot.a + shot.mid, shot.b] : [shot.a, shot.a + shot.mid];
    let v;
    if (c.moves) {   // several moves inside one shot: [seconds into the shot, ...the six numbers], eased between keys
      const lt = t - span[0]; let i = 0; while (i < c.moves.length - 2 && lt > c.moves[i + 1][0]) i++;
      const A = c.moves[i], B = c.moves[i + 1], kk = E.io(seg(lt, A[0], B[0])); v = A.slice(1).map((x, j) => lerp(x, B[j + 1], kk));
    } else { const k = seg(t, span[0], span[1]); v = c[0].map((x, j) => lerp(x, c[1][j], k)); }
    camT.set(v[0], v[1], v[2]);
    const d = v[3], az = v[4], el = v[5];
    camRig = { target: [v[0], v[1], v[2]], dist: d, az, el };
    camera.position.set(camT.x + d * Math.sin(az) * Math.cos(el), camT.y + d * Math.sin(el), camT.z + d * Math.cos(az) * Math.cos(el));
    camera.lookAt(camT); camera.updateMatrixWorld();
    const S = Math.max(12, d * 0.5);
    const sc = sun.shadow.camera; sc.left = -S * 1.4; sc.right = S * 1.4; sc.top = S; sc.bottom = -S; sc.near = 1; sc.far = 260; sc.updateProjectionMatrix();
    const texel = (S * 2.8) / 4096; const sx = Math.round(camT.x / texel) * texel, sz = Math.round(camT.z / texel) * texel;
    sun.target.position.set(sx, 0, sz); sun.position.set(sx + sunDir[0], sunDir[1], sz + sunDir[2]); sun.target.updateMatrixWorld();
  }

  // ================= post =================
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
  composer.setSize(W, H, false);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new N8AOPostPass(scene, camera, W * SS, H * SS);
  ao.configuration.aoRadius = 0.9; ao.configuration.distanceFalloff = 1.0; ao.configuration.intensity = 2.2; ao.configuration.aoSamples = 16; ao.configuration.denoiseSamples = 8; ao.configuration.denoiseRadius = 8;
  ao.configuration.color = new THREE.Color('#3b2028');
  composer.addPass(ao);
  const bloom = new BloomEffect({ intensity: 0, luminanceThreshold: 0.92, luminanceSmoothing: 0.2, mipmapBlur: true, radius: 0.7 });
  composer.addPass(new EffectPass(camera, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL })));
  composer.addPass(new EffectPass(camera, new SMAAEffect()));
  const tilt = new TiltShiftEffect({ offset: 0.0, focusArea: 0.78, feather: 0.5, kernelSize: KernelSize.VERY_SMALL });
  composer.addPass(new EffectPass(camera, tilt, new VignetteEffect({ offset: 0.32, darkness: 0.38 })));

  const overlay = buildOverlay(document.getElementById('overlay'));

  // ================= the timeline =================
  const v3 = new THREE.Vector3(), q = new THREE.Quaternion();
  const qFlat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-HALF, 0, 0, 'YXZ'));
  const hoverQ = (yaw = 0, pitch = 0) => q.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0)));
  const arc = (from, to, k, lift) => v3.set(lerp(from.x, to.x, k), lerp(from.y, to.y, k) + Math.sin(k * Math.PI) * lift, lerp(from.z, to.z, k));
  const pop = (o, t, a, dur = 0.35, s = 1) => { const k = seg(t, a, a + dur); o.visible = k > 0; o.scale.setScalar(Math.max(0.0001, E.back(k) * s)); return k; };
  const hover = (o, at, t, a, yaw = -0.14) => { const kin = seg(t, a, a + 0.35); o.visible = kin > 0; o.position.set(at.x, at.y + Math.sin(t * 1.7) * 0.05, at.z); o.quaternion.copy(hoverQ(yaw, 0)); o.scale.setScalar(Math.max(0.0001, E.back(kin))); };
  // rise (render group C): a card filed out of a helper's head comes up from behind the head as the camera sees it. It
  // starts CARD_BACK further from the camera along the view and CARD_DROP lower, so the fur hides it, and that offset
  // eases out by CARD_JOIN of the flight, when the card is above the tuft; from there the path is the old one. The
  // Blender helper's head is bigger than the stand-in's, and the old start put the card through the tuft.
  const CARD_BACK = 1.3, CARD_DROP = 0.3, CARD_JOIN = 0.3, flyF = new THREE.Vector3();
  const fly = (o, from, to, t, a, dur, lift = 1.4, s0 = 0.9, s1 = 0.35, rise = false) => {
    const k = tw(t, a, a + dur, E.io); o.visible = k > 0 && k < 1; o.position.copy(arc(from, to, k, lift));
    if (rise && k < CARD_JOIN) { const w = 1 - E.smooth(k / CARD_JOIN); camera.getWorldDirection(flyF); o.position.addScaledVector(flyF, CARD_BACK * w); o.position.y -= CARD_DROP * w; }
    o.rotation.set(lerp(-1.3, 0, k), 0.2, (1 - k) * 0.7); o.scale.setScalar(lerp(s0, s1, k)); };
  // where a press's forearm leaves the frame: the point at screen position edge (NDC) and camera depth near times the paw's
  const ndcV = new THREE.Vector3(), camF = new THREE.Vector3();
  // the pad of the press paw (family.js pressPaw; family_lib PAW_HALF): its half sizes across, along the forearm, across
  const PAW_HALF = [0.1725, 0.16, 0.198], UP_Y = new THREE.Vector3(0, 1, 0), restQ = new THREE.Quaternion(), restU = new THREE.Vector3(), restS = new THREE.Vector3();
  const elbowFor = (at, edge, near) => {
    camera.getWorldDirection(camF); const d = at.clone().sub(camera.position).dot(camF) * near;
    ndcV.set(edge[0], edge[1], 0.5).unproject(camera).sub(camera.position).normalize();
    return camera.position.clone().addScaledVector(ndcV, d / ndcV.dot(camF));
  };
  // sets r2: the card presses come in from the frame edge nearest their button, straight across to it, so only the paw
  // and a short forearm are in frame (in r1 every card press came from the bottom right, a long forearm across)
  const nearestEdge = (at) => {
    ndcV.copy(at).project(camera); const x = ndcV.x, y = ndcV.y, O = 1.25;
    const d = [[(x + 1) * W, [-O, y]], [(1 - x) * W, [O, y]], [(1 - y) * H, [x, O]], [(y + 1) * H, [x, -O]]];
    d.sort((p, q) => p[0] - q[0]); return d[0][1];
  };
  // sets r3: from below, a little right of the button, steep, as Won comes in: from the top edge the forearm covered
  // the card's heading (Send, the sign-off); from here it stays under the buttons and clear of the caption (Send) and
  // of the helper under the button (the sign-off: from further right)
  const belowEdge = (at, dx = 0.1) => { ndcV.copy(at).project(camera); return [ndcV.x + dx, -1.25]; };
  const edgeOf = (a) => (a.edge === 'nearest' ? nearestEdge(a.at) : a.edge === 'below' ? belowEdge(a.at, a.dx) : a.edge);
  const nightCol = new THREE.Color('#8fa0ff'), dayCol = new THREE.Color('#fffaf3');
  const S = SHOTS;

  // pose(t) sets every object for second t; update(t) poses and draws.
  function pose(t, half = HALF_SIDE) {
    t = clamp(t, 0, DURATION - 0.001);
    const shot0 = shotAt(t), view = viewOf(shot0, t, half), tFilm = t;
    // the story cut, round 3: a shot kept from round 2 (`was`) is posed at its round 2 time, so its picture is round
    // 2's frame for frame (every t-driven wobble, blink and wag included); only the overlay takes the new time
    let shot = shot0;
    // (fur r4: on a frame the time is worked out in whole frames, so it is the stored frame's time bit for bit; in floats
    // it could land an ulp off and flip a quantised step, the proposal's typing in list-draft, by one; and never past the
    // stored shot's last frame: list-file and list-sheet are a frame longer on today's grid and hold it, as assemble.py does)
    if (shot0.was !== undefined) { const fN = Math.round(t * FPS); t = Math.abs(t * FPS - fN) < 1e-4 ? Math.min(fN - Math.round(shot0.a * FPS) + Math.round(shot0.was * FPS), Math.round(shot0.wasB * FPS) - 1) / FPS : t - shot0.a + shot0.was; shot = { ...shot0, a: shot0.was, b: shot0.wasB }; }   // b: round 2's end, so a camera move runs at round 2's pace (shot 3 is one frame longer now)
    const night = shot.name === 'night' ? 1 : 0;
    const lp = night ? null : day.light(view, t - shot.a, shot);
    setCamera(t, shot, view, lp ? lp.dir : SUN);
    for (const k of 'ABCDEFGHOKPZ') G[k].visible = (SHOWN[view] || '').includes(k);
    tilt.focusArea = view === 'end' || view === 'photo' || view === 'photo-end' ? 1.8 : 0.78;   // ('photo', 'photo-end': the story cut's close-ups)   // the photo close-up is sharp from top to bottom (pass 2)
    hemi.color.set(lp && lp.hemiCol ? lp.hemiCol : '#ffffff');
    if (lp) { sun.intensity = lp.sun; sun.color.copy(lp.col); hemi.intensity = lp.hemi; scene.environmentIntensity = lp.env; bloom.intensity = lp.bloom || 0; }
    else { sun.intensity = lerp(2.05, 0.42, night); sun.color.copy(dayCol).lerp(nightCol, night); hemi.intensity = lerp(0.8, 0.16, night); scene.environmentIntensity = lerp(0.3, 0.05, night); bloom.intensity = night * 0.75; }
    const dark = night || (lp ? lp.dark : 0);
    lampLight.intensity = night * 13; glow.intensity = night * 10; lampD.userData.bulb.material.emissiveIntensity = night * 4;
    lightNow = { set: day.setOf(view), dir: lp ? lp.dir : SUN, night: dark };
    for (let i = 0; i < 3; i++) { base[i] = cavyBase(i, t, shot, view); nom[i] = 0; bite[i] = null; }

    // --- A: the pile is eaten, sheet by sheet ---
    clutter.forEach((c, i) => {
      const a = S.munch.a + 1.15 + Math.floor(i / 3) * 0.27 + (i % 3) * 0.06;
      feed(c, t, a, 0.52, i % 3, c.userData.from, { len: c.userData.len, yaw0: c.userData.yaw, s1: 0.5 });
    });
    // --- A: the email lands, waits, and is eaten last ---
    const EA = P(-0.2, 2.0, 0.3), REST = P(0.5, 0.05, -1.3), IN = S.pile.a + 0.45;
    if (t < S.munch.a) {
      const k = tw(t, IN, IN + 0.8, E.out5); email.visible = t > IN;
      email.position.set(EA.x - (1 - k) * 9, EA.y + (1 - k) * 2.5 + Math.sin(t * 1.6) * 0.06, EA.z);
      email.quaternion.copy(hoverQ(0.1 - (1 - k) * 0.9, -0.03)); email.scale.setScalar(lerp(0.7, 1, k) * (1 + bump(t, IN + 0.8, IN + 1.15) * 0.05));
    } else if (t < S.enquiry.a) {
      const k = tw(t, S.munch.a, S.munch.a + 0.9, E.io); email.visible = true;
      email.position.lerpVectors(EA, REST, k); email.quaternion.copy(hoverQ(0.1, -0.03)).slerp(qFlat, k); email.scale.setScalar(lerp(1, 0.6, k));
    } else feed(email, t, S.enquiry.a + 0.15, 0.9, 0, REST, { s0: 0.6, s1: 0.19, len: 2.0 });   // 0.57 wide in the paws (bite 0.29 or less, sets r1)
    // --- A: out comes a numbered folder ---
    { const a = S.enquiry.a + 1.05; const k = pop(leadFolder, t, a, 0.4);
      leadFolder.scale.set(1, Math.max(0.0001, E.back(k)) * (1 + bump(t, a + 1.1, a + 1.35) * 0.06 + bump(t, a + 1.35, a + 1.6) * 0.05), 1);
      const l = leadFolder.userData.label; const lk = seg(t, a + 0.3, a + 0.62); l.visible = lk > 0; l.scale.setScalar(Math.max(0.0001, E.back(lk)));
      attach.forEach((s, i) => fly(s, P(0.5, 1.2, -3.4), P(FOLDER.x, 1.5, FOLDER.z + 0.15), t, a + 0.65 + i * 0.25, 0.5, 1.5, 0.9, 0.35, true)); }
    // --- A: the button, the press, the ripple ---
    const HIT1 = S.press.a + 1.2;
    bCap.position.y = 0.2 - bump(t, HIT1 - 0.02, HIT1 + 0.3) * 0.15;
    { const k = seg(t, HIT1 + 0.05, HIT1 + 1.2); ring.visible = k > 0 && k < 1; ring.scale.setScalar(1 + E.out(k) * 5); ring.material.opacity = (1 - k) * 0.6; }

    // --- B ---
    const LOG = S.board.a + 0.6, HIT2 = S.send.a + 1.3, HIT3 = S.won.a + 2.0;
    { const kp = seg(t, LOG, LOG + 0.4); tile.visible = kp > 0;
      const k1 = tw(t, HIT2 + 0.05, HIT2 + 0.7), k2 = tw(t, HIT3 + 0.1, HIT3 + 0.85);
      tile.position.set(lerp(lerp(colX[0], colX[1], k1), colX[2], k2), lerp(rowY(2), rowY(1), k1), 0.16 + (Math.sin(k1 * Math.PI) + Math.sin(k2 * Math.PI)) * 0.7);
      tile.scale.setScalar(Math.max(0.0001, E.back(kp))); }
    { const a = S.draft.a; pop(proposal, t, a, 0.35, 1.4); propTex.set(Math.round(tw(t, a + 0.4, a + 2.9, E.lin) * 200) / 200); }
    hover(sendCard, P(15.3, 1.7, 2.4), t, S.send.a);
    sendCard.scale.multiplyScalar(1 - bump(t, HIT2 - 0.04, HIT2 + 0.2) * 0.05); sendTex.set(t >= HIT2 + 0.05 ? 1 : 0);
    if (t >= S.send.b) sendCard.visible = false;
    // the reply comes in; the Won card asks; one press opens the job
    { const a = S.won.a; const k = tw(t, a + 0.15, a + 0.85, E.out5); reply.visible = t > a + 0.15;
      reply.position.set(12.3 - (1 - k) * 8, 3.3 + (1 - k) * 2 + Math.sin(t * 1.5) * 0.05, 2.2); reply.quaternion.copy(hoverQ(0.12 - (1 - k) * 0.7, 0)); reply.scale.setScalar(lerp(0.7, 1, k) * (1 + bump(t, a + 0.85, a + 1.15) * 0.05));
      hover(wonCard, P(15.4, 1.7, 2.6), t, a + 1.0); wonCard.scale.multiplyScalar(1 - bump(t, HIT3 - 0.04, HIT3 + 0.2) * 0.05); wonTex.set(t >= HIT3 + 0.05 ? 1 : 0);
      const tau = t - HIT3 - 0.05;
      confetti.forEach((m, i) => { const live = tau > 0 && tau < 1.9; m.visible = live; if (!live) return; const v = m.userData.v, sp = m.userData.spin;
        m.position.set(15.4 + v.x * tau, Math.max(0.03, 1.9 + v.y * tau - 4.6 * tau * tau), 2.6 + v.z * tau); m.rotation.set(sp.x * tau, sp.y * tau, sp.z * tau); m.scale.setScalar(Math.min(1, tau * 8) * (1 - seg(tau, 1.5, 1.9))); }); }
    { const k = seg(t, HIT2 + 0.15, S.send.b); paperPlane.visible = k > 0 && k < 1;
      const pos = (kk) => { const e = E.io(kk); return P(lerp(11.6, 20.5, e), 2.2 + Math.sin(e * Math.PI * 0.55) * 3.4 + Math.sin(e * 9) * 0.12, lerp(2.6, 0.5, e)); };
      const a = pos(k), b = pos(Math.min(1, k + 0.01)); paperPlane.position.copy(a);
      paperPlane.lookAt(b); paperPlane.rotateY(-HALF); paperPlane.rotateX(Math.sin(k * 12) * 0.2);
      paperPlane.scale.setScalar(Math.max(0.0001, E.back(seg(k, 0, 0.12)) * 1.6)); }

    // --- the owner's paw: every press (Send, Won, Sign off on the cards; the button) ---
    // Sets r1: only the paw and a short forearm. The forearm leaves the frame at `edge` (NDC x, y) with its far end
    // nearer the camera (`near`: that end's camera depth as a share of the paw's), so it comes in from the viewer's
    // side, foreshortened, as the viewer's own paw would. It slides in and back out along that line.
    sendCard.updateMatrixWorld(true); wonCard.updateMatrixWorld(true); signCard.updateMatrixWorld(true);
    const capTopW = P(BTN.x, bCap.position.y + 0.343, BTN.z);
    const presses = [
      { paw: ownerPaw, in: S.press.a + 0.5, hit: HIT1, out: S.press.b - 0.05, at: capTopW, size: 1.8, edge: [0.7, -1.25], near: 0.62, dip: 0 },
      { paw: cardPaw, in: S.send.a + 0.4, hit: HIT2, out: HIT2 + 1.3, at: sendCard.localToWorld(P(-0.72, -0.3, 0.06)), size: 1.25, edge: 'below', dx: 0.35, near: 0.6, dip: 0.08 },
      { paw: cardPaw, in: S.won.a + 1.3, hit: HIT3, out: HIT3 + 1.3, at: wonCard.localToWorld(P(-0.72, -0.3, 0.06)), size: 1.25, edge: 'nearest', near: 0.6, dip: 0.08 },
      { paw: cardPaw, in: S.report.a + 2.75, hit: S.report.a + 3.55, out: S.report.a + 4.5, at: signCard.localToWorld(P(-0.72, -0.3, 0.06)), size: 1.25, edge: 'below', dx: 0.6, near: 0.6, dip: 0.08 },
    ];
    ownerPaw.visible = cardPaw.visible = false;
    for (const a of presses) doPress(a, t);
    function doPress(a, t) {
      if (t < a.in || t > a.out) return;
      a.paw.visible = true;
      const elbow = elbowFor(a.at, edgeOf(a), a.near), D = elbow.clone().sub(a.at), len = D.length(); D.normalize();
      // in: slides in from the edge and slows to a hold a third of the way out (0.35), then strikes in the last 0.2 s,
      // so on the main press the label is covered only just before the press
      const k1 = tw(t, a.in, a.hit - 0.22, E.out), k2 = tw(t, a.hit - 0.2, a.hit - 0.04, E.in), kout = tw(t, a.lift ?? a.hit + 0.45, a.out, E.in);   // lift: the story cut's button press (pass 5) leaves sooner
      const off = lerp(1, 0.35, k1) * (1 - k2) + kout, press = bump(t, a.hit - 0.04, a.hit + 0.3);
      const pad = FBODY.paw[0] * 1.2 * a.size;   // the pad's half thickness along the forearm
      const at = a.at.clone().addScaledVector(D, pad - press * a.dip + off * len * 1.2);
      // fur r4 (note 5): a paw that rests (the story's button). Placed along the forearm by the pad's tip, a paw whose
      // forearm comes in shallow had its lower half inside the cap; here its pad (the ellipsoid as drawn, the press
      // squash included) has its lowest point on `at` plus `rest` (the felt's fibres), and slides in along the forearm
      if (a.rest !== undefined) {
        restQ.setFromUnitVectors(UP_Y, D); restU.set(0, 1, 0).applyQuaternion(restQ.clone().invert());
        const s = 1.2 * a.size, h = [PAW_HALF[0] * s, PAW_HALF[1] * s * (1 - press * 0.12), PAW_HALF[2] * s];
        const n = Math.hypot(h[0] * restU.x, h[1] * restU.y, h[2] * restU.z);
        restS.set((h[0] ** 2 * restU.x) / n, (h[1] ** 2 * restU.y) / n, (h[2] ** 2 * restU.z) / n).applyQuaternion(restQ);
        at.copy(a.at).add(restS); at.y += a.rest; at.addScaledVector(D, off * len * 1.2);
      }
      posePaw(a.paw, at, D, a.size, press, (len * 1.35) / (1.2 * a.size));
    }

    // --- C ---
    { const a = S.job.a; pop(trayBox, t, a, 0.3);
      jobFolders.forEach((f, i) => { const a0 = a + 0.3 + i * 0.24, k = seg(t, a0, a0 + 0.45); f.visible = k > 0; const h = f.userData.home;
        f.position.set(0, h.y + (1 - E.out(k)) * 2.2, h.z); f.scale.set(1, Math.max(0.0001, E.back(k)), 1); });
      templates.forEach((s, i) => { const a0 = a + 1.6 + i * 0.24, k = seg(t, a0, a0 + 0.6); s.visible = k > 0 && k < 1; const h = jobFolders[i].userData.home;
        s.position.set(-0.5 + i * 0.34, lerp(5.0, 1.0, E.in(k)), h.z + 0.14); s.rotation.set(0, 0, (1 - k) * (i % 2 ? 0.5 : -0.5)); s.scale.setScalar(k > 0.86 ? Math.max(0.0001, 1 - (k - 0.86) / 0.14) : 1); });
      const lk = seg(t, a + 3.1, a + 3.4); lock.visible = lk > 0; lock.position.set(0.45, 0.82, 0.86); lock.scale.setScalar(Math.max(0.0001, E.back(lk)) * 1.15);
      lock.userData.shackle.position.y = 0.19 + (1 - tw(t, a + 3.4, a + 3.55, E.in)) * 0.12; }

    // --- D ---
    { const a = S.night.a; const runK = t < a ? 0.42 : lerp(0.42, 1.0, seg(t, a + 0.1, a + 3.3)); statTex.set(Math.round(runK * 250) / 250);
      screen.userData.face.material.emissiveIntensity = 0.3 + night * 0.75;
      towers.forEach((g, ti) => g.userData.leds.forEach((l, i) => {
        const fill = ti === 0 ? clamp(runK * 5 - 2) : clamp(runK * 5 - 3);
        const chase = night && fill < 1 ? (Math.sin(t * 7 - i * 0.8 + ti) > 0.55 ? 0.6 : 0) : 0;
        l.material.emissiveIntensity = (i / 9 < fill ? 2.2 : chase) * (night ? 1 : 0.4);
      }));
      results.forEach((s, i) => {
        const a0 = a + 0.9 + i * 0.85, k = tw(t, a0, a0 + 0.65, E.io); s.visible = k > 0;
        s.position.copy(arc(P(35.2, 0.38, 0.1), P(36.3 + i * 1.2, 0.02 + i * 0.03, 1.7 + (i % 2) * 0.3), k, 0.6)); s.rotation.set(-HALF, 0, lerp(0, (i - 1) * 0.16, k)); s.scale.setScalar(lerp(0.75, 1, k));
        const sk = seg(t, a0 + 0.7, a0 + 0.98); s.userData.stamp.visible = sk > 0; s.userData.stamp.scale.setScalar(Math.max(0.0001, lerp(2.2, 1, E.out5(sk)))); s.userData.stamp.material.opacity = sk;
      });
      zs.forEach((z, i) => {
        const k = ((t * 0.55 + i / 3) % 1); z.visible = !!night;
        z.position.set(31.4 + k * 0.7 + Math.sin(k * 6) * 0.1, 1.4 + k * 1.6, 1.3); z.quaternion.copy(camera.quaternion);
        z.scale.setScalar(0.5 + k * 0.9); z.material.opacity = Math.sin(k * Math.PI) * 0.9;
      }); }

    // --- E: documents come in; each is eaten, filed and ticked off; the missing one is chased ---
    { const a = S.inbox.a; hover(waitCard, P(OE.x + 3.4, 2.3, OE.z - 0.2), t, a, -0.16);
      const LAND = P(OE.x + 1.9, 0.05, OE.z + 2.4);
      mails.forEach((m, i) => {
        const a0 = a + 0.3 + i * 1.15;
        if (t < a0 + 0.6) { const k = tw(t, a0, a0 + 0.6, E.out); m.visible = k > 0; m.position.copy(arc(P(OE.x + 10, 3.5, OE.z + 1.5), LAND, k, 0.8)); m.rotation.set(-HALF, 0.3 * (1 - k), 0, 'YXZ'); m.scale.setScalar(1); }
        else feed(m, t, a0 + 0.6, 0.62, 1, LAND, { s0: 1, s1: 0.38, len: 1.0 });   // 0.57 wide in the paws (sets r1)
        fly(recvDocs[i], P(OE.x + 0.4, 1.3, OE.z + 0.6), P(OE.x - 2.5, 1.4, OE.z - 0.65), t, a0 + 1.12, 0.5, 1.5, 0.9, 0.35, true);
      });
      const n = (t > a + 1.42 ? 1 : 0) + (t > a + 2.57 ? 1 : 0) + (t > a + 3.0 ? 1 : 0); waitTex.set(n / 3);
      waitCard.scale.multiplyScalar(1 + (bump(t, a + 1.42, a + 1.7) + bump(t, a + 2.57, a + 2.85) + bump(t, a + 3.0, a + 3.3)) * 0.05);
      recv.scale.set(1, 1 + (bump(t, a + 1.9, a + 2.15) + bump(t, a + 3.05, a + 3.3)) * 0.06, 1); }

    // --- F: a report from the firm's own template, eaten notes in, checked sections out ---
    { const a = S.report.a; repTex.set(tw(t, a + 0.6, a + 2.65, E.lin), tw(t, a + 3.6, a + 4.25, E.io));
      hover(signCard, P(OF.x + 3.7, 2.7, OF.z + 0.2), t, a + 2.65, -0.16); signCard.scale.multiplyScalar(1 - bump(t, a + 3.51, a + 3.75) * 0.05); signTex.set(t >= a + 3.6 ? 1 : 0);
      fly(tplFly, P(OF.x - 3.3, 1.3, OF.z - 1.3), P(OF.x + 0.4, 2.0, OF.z - 0.3), t, a + 0.1, 0.6, 1.4, 1, 0.9);
      notes.forEach((c, i) => feed(c, t, a + 0.6 + i * 0.68, 0.6, 2, c.userData.from, { len: 0.62, yaw0: c.userData.yaw, s1: 0.7 })); }

    // --- G: a calculation sheet fills and checks itself while a tape of numbers is eaten ---
    { const a = S.sheet.a; gridTex.set(tw(t, a + 0.4, a + 2.85, E.lin));
      // the tape lies on the desk in front of the cavy, is lifted to its mouth and eaten from the near end (sets r1:
      // through feed(), so it meets the Blender mouth like the cards; it had its own aim, 0.42 high)
      const c = POSE.sheet[0], fx = Math.cos(c.f), fz = -Math.sin(c.f);
      const from = P(c.p[0] + fx * (0.8 + TAPE / 2), 0.03, c.p[1] + fz * (0.8 + TAPE / 2));
      feed(tape, t, a + 0.3, 2.45, 0, from, { s0: 1, s1: 1, len: TAPE, yaw0: Math.atan2(-fx, -fz), lift: 0.1,
        consume: (kb) => { tapeTex.repeat.set(1, Math.max(0.001, 1 - kb)); tapeTex.offset.set(0, kb); } });
      if (t < S.sheet.a || t >= S.sheet.b) tape.visible = false; }

    // --- H: an invoice writes itself, is filed away, and joins the month's figures ---
    { const a = S.money.a; invTex.set(tw(t, a + 0.3, a + 1.6, E.lin));
      fly(invCopy, P(OH.x - 0.2, 2.0, OH.z - 0.3), P(OH.x - 3.3, 1.3, OH.z - 0.05), t, a + 1.65, 0.55, 1.3, 1, 0.5);
      invFolder.scale.set(1, 1 + bump(t, a + 2.2, a + 2.5) * 0.07, 1);
      hover(figCard, P(OH.x + 3.4, 2.3, OH.z + 0.2), t, a, -0.16); figTex.set(tw(t, a + 2.3, a + 2.9, E.out));
      receipts.forEach((c, i) => feed(c, t, a + 0.45 + i * 0.55, 0.55, 1, c.userData.from, { len: 0.7, yaw0: c.userData.yaw, s1: 0.75 })); }

    // --- the owner's day: the desk, home, outside, the in-tray, the end photo ---
    day.pose(t, shot, view, { camera, feed });
    // --- the story cut: the owner's desk, the helpers' props on it, its two presses ---
    if (story) {
      story.pose(t, shot, view, { camera, feed });
      for (const a of story.presses()) {
        const paw = a.paw === 'owner' ? ownerPaw : cardPaw;
        // a held paw (the call): placed, not pressing; dir runs from the paw toward the elbow
        if (a.hold) { paw.visible = true; posePaw(paw, a.at, a.dir, a.size, 0, a.fore); } else doPress({ ...a, paw }, t);
      }
    }

    // --- the cavies: place them, wobble while they eat, pick a face ---
    const nightAll = night;
    cavies.forEach((o, i) => {
      const s = base[i]; o.visible = !!s; if (!s) return;
      const pk = s.pop; const eating = nom[i] > 0;
      const wob = eating ? Math.sin(t * Math.PI * 2 * 6.5 + i) : 0;
      const sq = s.sq * (pk ? 1 + 0.14 * Math.sin(pk * Math.PI * 2) : 1);
      const night = nightAll || s.sleep ? 1 : 0;   // the story cut: one helper asleep while the others work
      const breathe = 1 + Math.sin(t * (night ? 1.6 : 3.2) + i * 1.7) * (night ? 0.035 : 0.015);
      o.position.set(s.x, s.y + s.hop + (pk ? Math.sin(pk * Math.PI) * (s.popH ?? 0.7) : 0), s.z);
      o.rotation.set(0, s.heading + (pk ? Math.sin(pk * Math.PI) * 0.35 : 0), (eating ? -0.05 + 0.035 * wob : 0) + (s.roll || 0));
      o.userData.b.scale.set((1 / Math.sqrt(sq)) * (1 + 0.03 * wob), sq * breathe * (night ? 0.92 : 1) * (1 - 0.03 * wob), 1 / Math.sqrt(sq));
      const blink = Math.sin(t * 1.3 + i * 2.1) > 0.985;
      const face = night ? 'sleep' : eating || pk || blink || (view === 'end:2' || view === 'photo-end:2') && t - shot.a - shot.mid > 1.6 ? 'happy' : 'open';
      o.userData.setFace(face);
      o.userData.state = { x: s.x, y: s.y, ground: s.ground || 0, roll: s.roll || 0, z: s.z, heading: s.heading, hop: s.hop, pop: pk, squash: sq, breathe, wobble: wob, eating, blink, face, night: !!night,
        bite: bite[i] ? Number((bite[i].w / 2 / o.userData.b.scale.z).toFixed(4)) : null };   // half the held card's width, body frame
    });
    placeFed();

    overlay.update(tFilm, dark, shot0, view);
    // the split: which half this is and where its middle strip goes in the frame (story.js SPLIT), for the fur's join
    poseInfo = { t: tFilm, shot: shot.name, view, ...(shot0.split ? { split: SPLIT.state(tFilm - shot0.a, half || 'left') } : {}) };
  }
  let poseInfo = null, lightNow = null;
  // The split (story cut, pass 4): each half is drawn as a plain full frame of its own view, and the middle SPLIT.w
  // pixels of it are laid into its half of the frame, on paper, with a thin gutter between (a full-frame picture's
  // middle strip is exactly what a camera of the same vertical field of view and the half's aspect sees). With
  // ?half=left or right the page draws only that half's view, full frame (shots.js HALF), and nothing is laid on.
  const splitCv = document.createElement('canvas'); splitCv.width = W; splitCv.height = H; splitCv.id = 'split';
  splitCv.style.cssText = 'position:absolute;inset:0;width:1920px;height:1080px;display:none;';
  canvas.after(splitCv); const sctx = splitCv.getContext('2d'); sctx.imageSmoothingQuality = 'high';
  function update(t) {
    const shot = shotAt(clamp(t, 0, DURATION - 0.001));
    if (!(STORY && shot.split && !HALF_SIDE)) { splitCv.style.display = 'none'; pose(t); composer.render(1 / FPS); return; }
    const lt = t - shot.a, L = SPLIT.layout(lt);
    sctx.fillStyle = SPLIT.paper; sctx.fillRect(0, 0, W, H);
    for (const side of ['right', 'left']) {   // the left last: its pose (and its overlay) is the one left standing
      pose(t, side); composer.render(1 / FPS);
      const p = L[side]; if (p.alpha <= 0) continue;
      sctx.globalAlpha = p.alpha;
      sctx.drawImage(canvas, ((W - SPLIT.w) / 2) * SS, 0, SPLIT.w * SS, H * SS, p.x, 0, SPLIT.w, H);
      sctx.globalAlpha = 1;
    }
    splitCv.style.display = 'block';
  }

  // ================= passes for the Blender cavies (blender/README in showcase/film/README.md) =================
  // the family for the passes and the state: one entry per role, each a list of its stand-ins (one per set)
  const family = { ...day.family, paw: [ownerPaw, cardPaw], ...(story ? { rep: [story.rep] } : {}) };
  // the story cut: the office desk lamp fades in all-night, and its intensity already carries the fade (scaled)
  // fur r4 (note 7): in done its light in Blender is a spot down through the shade's opening (its half angle 1.0), so
  // the owner passing beside the shade is not lit from a point a hand away (r3: a hot orange patch on his fur)
  const lamps = [...day.lamps.map((l) => (story && l.name === 'office desk lamp' ? { ...l, scaled: true, shade: () => (poseInfo && poseInfo.view === 'after-evening' ? 1.0 : 0) } : l)), ...(story ? story.lamps : []),
    { name: 'night desk lamp', set: 'desk', light: lampLight, on: () => (poseInfo && poseInfo.shot === 'night' ? 1 : 0) },
    { name: 'night monitor glow', set: 'desk', light: glow, on: () => (poseInfo && poseInfo.shot === 'night' ? 1 : 0) }];
  const getLight = () => ({ ...lightNow, lamps });
  const passes = makePasses({ renderer, scene, camera, composer, cavies, family, ground, sun, hemi, env: () => scene.environmentIntensity, getLight, camT, getCam: () => camRig, W, H, SS, FPS, pose, info: () => poseInfo });

  // fur r4: points spread evenly over the surfaces of the visible objects named clr-* (the lamp, the laptop, the chair,
  // the run screen; the home table, its pot and plates), in world space, for the Blender 3D check (family_film.py
  // --clearance): one point per 0.05 x 0.05 of area, at most 6000 an object; the same points every time (a fixed seed)
  const clear = () => {
    scene.updateMatrixWorld(true); const out = {}; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    scene.traverse((o) => {
      if (!o.name.startsWith('clr-') || !shown(o)) return;
      // fur r5: a piece tagged userData.part (the home chairs' cushion, seat, legs, back) is measured under its own
      // label, <object>:<part>; the rest of the object under the object's label
      const byLab = {};
      o.traverse((m) => {
        if (!m.isMesh || !shown(m) || !m.geometry?.attributes?.position) return;
        const tris = (byLab[o.name.slice(4) + (m.userData.part ? `:${m.userData.part}` : '')] ||= []);
        const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count;
        for (let i = 0; i + 2 < n; i += 3) {
          const [i0, i1, i2] = I ? [I.getX(i), I.getX(i + 1), I.getX(i + 2)] : [i, i + 1, i + 2];
          a.fromBufferAttribute(P, i0).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(P, i1).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(P, i2).applyMatrix4(m.matrixWorld);
          const area = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; if (area > 0) tris.push([a.clone(), b.clone(), c.clone(), area]);
        }
      });
      for (const [lab, tris] of Object.entries(byLab)) {
      const tot = tris.reduce((s, x) => s + x[3], 0), N = Math.min(6000, Math.ceil(tot / 0.0025)); let seed = 12345;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const cum = []; let s = 0; for (const x of tris) cum.push((s += x[3]));
      const pts = [];
      for (let k = 0; k < N; k++) {
        const r = rnd() * tot; let lo = 0, hi = cum.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < r) lo = mid + 1; else hi = mid; }
        const [A, B, Cc] = tris[lo]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
        const p = A.clone().addScaledVector(B.clone().sub(A), u).addScaledVector(Cc.clone().sub(A), v); pts.push(+p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4));
      }
      out[lab] = pts;
      }
    });
    return out;
  };
  // fur r5 (note B's check, story cut only): the run screen's text block on screen at the frame last drawn, four corners in
  // pixels of the 1920 x 1080 frame (y down)
  const screenBlock = () => story.runBlock().map((p) => { const q = p.clone().project(camera); return [+((q.x + 1) / 2 * 1920).toFixed(1), +((1 - q.y) / 2 * 1080).toFixed(1)]; });
  // fur r6 (Meow's note on r5): the whole-film check of things through things (pierce.js, check-pierce.mjs)
  const pierce = makePierce({ scene, camera, pose, cavies, family, SPLIT: story ? SPLIT : null });
  const film = { duration: DURATION, fps: FPS, render: update, ready: true, pass: passes.render, read: passes.read, state: passes.state, arm: ARM, clear, pierce, debug: { scene, camera, pose, cavies, family }, ...(story ? { screenBlock } : {}) };   // debug (fur r7): the scene for probes (out of the render)
  window.film = film;

  if (CAPTURE) { update(0); return; }
  // preview: play in real time, scrub with ?t=, pause with space, step with the arrow keys
  const fit = () => { const s = Math.min(innerWidth / W, innerHeight / H); stage.style.transform = `scale(${s})`; };
  addEventListener('resize', fit); fit();
  let tt = Number(params.get('t') || 0), t0 = performance.now() - tt * 1000, paused = params.has('pause');
  addEventListener('keydown', (e) => {
    if (e.code === 'Space') { paused = !paused; t0 = performance.now() - tt * 1000; }
    if (e.code === 'ArrowRight') { tt = Math.min(DURATION, tt + 0.5); t0 = performance.now() - tt * 1000; update(tt); }
    if (e.code === 'ArrowLeft') { tt = Math.max(0, tt - 0.5); t0 = performance.now() - tt * 1000; update(tt); }
  });
  const loop = () => { if (!paused) { tt = ((performance.now() - t0) / 1000) % DURATION; update(tt); } requestAnimationFrame(loop); };
  update(tt); loop();
}
boot();
