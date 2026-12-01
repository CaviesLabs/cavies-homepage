// "One press" - the Cavies automation film. A deterministic timeline: film.render(t) draws second t.
// Cut like a launch film: short shots, hard cuts, a slow push inside each shot, type cards between them.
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
import { C, E, clamp, lerp, seg, tw, bump, rng, mat, shadowed, card, cursor, folder, mug, plant, lamp, box } from './kit.js';
import { makeCavies } from './cavy.js';
import * as T from './tex.js';
import { buildOverlay } from './overlay.js';
import { SHOTS, DURATION, shotAt } from './shots.js';

export const FPS = 30;
const W = 1920, H = 1080;
const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture');
const SS = Number(params.get('ss') || (CAPTURE ? 2 : 1));

async function boot() {
  await Promise.all([
    document.fonts.load('400 40px "DM Serif Display"'), document.fonts.load('italic 400 40px "DM Serif Display"'),
    document.fonts.load('500 40px "Manrope Variable"'), document.fonts.load('800 40px "Manrope Variable"'),
  ]);
  await document.fonts.ready;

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

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), mat(C.ground, { roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // ================= station A: the desk before =================
  const R = rng(11);
  const clutter = [];
  const docNames = ['Invoice', 'Quote', 'Minutes', 'Drawing list', 'Letter', 'Report', 'Fee sheet', 'To do'];
  const noteCols = [C.lime, C.lilac, C.teal, C.pink];
  for (let i = 0; i < 30; i++) {
    const isNote = i % 4 === 3;
    const c = isNote ? card(0.62, 0.62, { d: 0.02, r: 0.03, tex: T.noteTex(noteCols[Math.floor(i / 4) % 4]) }) : card(1.0, 1.4, { d: 0.02, r: 0.03, tex: T.docTex(docNames[i % 8], i + 1) });
    const a = R() * Math.PI * 2, rad = Math.sqrt(R());
    c.userData.from = { x: 0.5 + Math.cos(a) * rad * 3.1, z: -0.7 + Math.sin(a) * rad * 1.6, yaw: (R() - 0.5) * 2.4, y: 0.012 + i * 0.022 };
    c.userData.to = isNote ? { x: -1.1 + (i % 3) * 0.1, z: -1.0, yaw: 0.05, y: 0.012 + Math.floor(i / 4) * 0.022 } : { x: -2.5, z: -1.2, yaw: (i % 2 ? 0.03 : -0.03), y: 0.012 + i * 0.022 };
    c.rotation.x = -Math.PI / 2; scene.add(c); clutter.push(c);
  }
  const mugA = mug(); mugA.position.set(-3.9, 0, -1.6); mugA.rotation.y = 0.6; scene.add(mugA);

  const email = card(3.0, 2.0, { d: 0.05, r: 0.12, tex: T.emailTex() }); scene.add(email);

  const BTN = new THREE.Vector3(3.3, 0, 1.6);
  const button = new THREE.Group(); button.position.copy(BTN); scene.add(button);
  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.04, 0.22, 64), mat(C.white)); bBase.position.y = 0.11; button.add(bBase);
  const bCap = new THREE.Group(); button.add(bCap);
  const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.8, 0.34, 64), mat(C.wine, { roughness: 0.45 })); capM.position.y = 0.17; bCap.add(capM);
  const capTop = new THREE.Mesh(new THREE.CircleGeometry(0.74, 64), mat('#ffffff', { map: T.buttonTex('New\nproposal', C.wine, '#ffffff'), roughness: 0.45 }));
  capTop.rotation.x = -Math.PI / 2; capTop.position.y = 0.343; capTop.userData.noCast = true; bCap.add(capTop);
  shadowed(button);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.0, 96), new THREE.MeshBasicMaterial({ color: C.limeDeep, transparent: true, opacity: 0, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(BTN.x, 0.02, BTN.z); scene.add(ring);

  const pointer = cursor(); scene.add(pointer);

  // ================= station B: numbered, filed, logged, drafted, sent =================
  const FOLDER = new THREE.Vector3(7.4, 0, 0.2);
  const leadFolder = folder(2.5, 1.8, { frontTex: T.folderLabelTex('P-0412', '14 Harbour Lane'), tabX: -0.62, d: 0.1 });
  leadFolder.position.copy(FOLDER); leadFolder.rotation.y = 0.22; scene.add(leadFolder);
  const attach = [0, 1].map((i) => { const a = card(0.7, 0.98, { d: 0.02, r: 0.03, tex: T.docTex(i ? 'Brief' : 'Plans', 3 + i) }); scene.add(a); return a; });

  const board = new THREE.Group(); board.position.set(13.7, 0, -2.0); board.rotation.x = -0.08; scene.add(board);
  const panel = card(6.2, 3.6, { d: 0.14, r: 0.16, tex: T.boardTex() }); panel.position.y = 2.45; board.add(panel);
  for (const sx of [-2.4, 2.4]) { const leg = new THREE.Mesh(box(0.16, 0.9, 0.16, 0.05), mat(C.wine)); leg.position.set(sx, 0.4, 0.02); board.add(leg); }
  const colX = [-1.98, 0, 1.98], rowY = (r) => 2.45 + 0.52 - r * 0.74;
  for (const [c, r] of [[0, 0], [0, 1], [1, 0], [2, 0]]) { const p = card(1.72, 0.62, { d: 0.05, r: 0.08, tex: T.tileTex('', '') }); p.position.set(colX[c], rowY(r), 0.15); board.add(p); }
  const tile = card(1.72, 0.62, { d: 0.06, r: 0.08, tex: T.tileTex('P-0412', 'Harbour Lane', C.lime) }); board.add(tile);
  shadowed(board);

  const propTex = T.proposalTex();
  const proposal = new THREE.Group(); proposal.position.set(10.1, 0, 1.0); proposal.rotation.y = 0.1; scene.add(proposal);
  const propCard = card(1.62, 2.26, { d: 0.04, r: 0.05, tex: propTex }); propCard.position.set(0, 1.27, 0); propCard.rotation.x = -0.2; proposal.add(propCard);
  const propBase = new THREE.Mesh(box(1.9, 0.14, 0.7, 0.05), mat(C.wine)); propBase.position.set(0, 0.07, -0.1); proposal.add(propBase);
  shadowed(proposal);

  const sendTex = T.confirmTex('Send P-0412 to Dana?', 'Fee proposal · 14 Harbour Lane', 'Send', 'Sent');
  const sendCard = card(3.0, 1.44, { d: 0.05, r: 0.12, tex: sendTex }); scene.add(sendCard);

  const planeG = new THREE.BufferGeometry();
  planeG.setAttribute('position', new THREE.Float32BufferAttribute([0.6, 0, 0, -0.5, 0.06, 0.42, -0.5, 0.02, 0, 0.6, 0, 0, -0.5, 0.02, 0, -0.5, 0.06, -0.42, 0.6, 0, 0, -0.5, 0.02, 0, -0.5, -0.2, 0], 3));
  planeG.computeVertexNormals();
  const paperPlane = new THREE.Mesh(planeG, mat(C.white, { side: THREE.DoubleSide })); paperPlane.castShadow = true; scene.add(paperPlane);

  // ================= station C: the job sets itself up =================
  const tray = new THREE.Group(); tray.position.set(21.6, 0, 0); tray.rotation.y = 0.2; scene.add(tray);
  const wm = mat(C.white, { roughness: 0.7 });
  const trayParts = [[2.9, 0.12, 2.3, 0, 0.06, 0], [2.9, 0.6, 0.12, 0, 0.3, 1.09], [2.9, 0.6, 0.12, 0, 0.3, -1.09], [0.12, 0.6, 2.3, 1.39, 0.3, 0], [0.12, 0.6, 2.3, -1.39, 0.3, 0]];
  const trayBox = new THREE.Group(); tray.add(trayBox);
  for (const [w, h, d, x, y, z] of trayParts) { const m = new THREE.Mesh(box(w, h, d, 0.05), wm); m.position.set(x, y, z); trayBox.add(m); }
  const plate = card(2.2, 0.38, { d: 0.02, r: 0.06, tex: T.plateTex('J-0188 · 14 Harbour Lane') });
  plate.position.set(0, 0.31, 1.16); trayBox.add(plate);
  const names = ['Drawings', 'Reports', 'Calcs', 'Letters', 'Fees'];
  const jobFolders = names.map((n, i) => {
    const fees = i === 4;
    const f = folder(2.4, 1.3, { color: fees ? '#8a4a5a' : [C.manila, '#f3e3b8', C.manila, '#f3e3b8'][i], tabX: -0.86 + i * 0.43, tabW: 0.66, tabTex: T.tabTex(n, fees ? C.wine : C.white, fees ? '#ffffff' : C.ink) });
    f.userData.home = { z: -0.78 + i * 0.36, y: 0.12 + (4 - i) * 0.13 };
    tray.add(f); return f;
  });
  const templates = ['Report', 'Calcs', 'Letter', 'Drawing list'].map((n, i) => { const s = card(0.86, 1.2, { d: 0.02, r: 0.03, tex: T.docTex(n, i + 2) }); tray.add(s); return s; });
  const lock = new THREE.Group(); tray.add(lock);
  const lockBody = new THREE.Mesh(box(0.46, 0.38, 0.16, 0.07), mat(C.lime, { roughness: 0.4 })); lock.add(lockBody);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 14, 28, Math.PI), mat('#f2f0ea', { roughness: 0.3, metalness: 0.6 })); lock.add(shackle);
  const keyhole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 20), mat(C.ink)); keyhole.rotation.x = Math.PI / 2; keyhole.position.z = 0.085; lock.add(keyhole);
  shadowed(tray);
  const plantC = plant(); plantC.position.set(25.0, 0, -1.7); scene.add(plantC);

  // ================= station D: the night shift =================
  const lampD = lamp(); lampD.position.set(29.6, 0, -1.3); lampD.rotation.y = -0.5; scene.add(lampD);
  const lampLight = new THREE.PointLight('#ffcf8a', 0, 16, 1.7); lampLight.position.set(30.7, 2.6, -0.6); scene.add(lampLight);
  const glow = new THREE.PointLight(C.lime, 0, 12, 1.8); glow.position.set(37.4, 1.8, 2.2); scene.add(glow);
  const towers = [33.2, 35.2].map((x) => {
    const g = new THREE.Group(); g.position.set(x, 0, -1.0); scene.add(g);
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
  const monitor = new THREE.Group(); monitor.position.set(37.9, 0, -0.6); monitor.rotation.y = -0.38; scene.add(monitor);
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
    scene.add(s); return s;
  });
  const zT = T.zTex();
  const zs = [0, 1, 2].map(() => { const z = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: zT, transparent: true, depthWrite: false })); scene.add(z); return z; });

  // ================= the cavies =================
  // Where each of the three is in each shot. p: stands there. p0 -> p1: scoots there (t1 ends the move). f: faces.
  const HALF = Math.PI / 2, FIN = -0.62;
  const POSE = {
    run: [{ p0: [-0.2, 3.3], p1: [6.4, 2.6] }, { p0: [-2.4, 4.3], p1: [4.2, 3.6] }, { p0: [-3.6, 2.9], p1: [3.0, 2.4] }],
    folder: [{ p0: [4.4, 1.9], p1: [5.6, 1.5], t1: 10.45, f: -0.45 }, null, null],
    board: [null, { p: [16.3, -0.7], f: -2.0 }, null],
    draft: [null, null, { p: [11.9, 1.5], f: -2.5 }],
    send: [null, { p: [17.3, 1.3], f: -2.5 }, { p: [17.6, 2.9], f: -2.7 }],
    job: [{ p: [19.4, 0.7], f: -0.5 }, { p: [24.3, 0.5], f: -1.9 }, { p: [24.0, -1.1], f: -2.1 }],
    night: [{ p: [30.9, 1.3], f: -0.5 }, { p: [32.1, 2.0], f: -0.9 }, { p: [32.3, 0.5], f: -0.2 }],
    wide: [{ p: [25.6, 5.2], f: FIN }, { p: [27.1, 5.9], f: FIN }, { p: [28.5, 5.0], f: FIN }],
    end: [{ p: [68.4, 0], f: -HALF + 0.25 }, { p: [70.3, 0.5], f: -HALF }, { p: [72.2, 0], f: -HALF - 0.25 }],
  };
  const POPS = [[23.25, 28.7, 29.9, 31.7, 33.5, 34.9], [12.4, 17.4, 23.35, 28.82, 30.02, 31.85, 33.65, 35.05], [15.95, 17.52, 23.45, 28.94, 30.14, 32.0, 33.8, 35.2]];
  const cavies = makeCavies(); cavies.forEach((c) => scene.add(c));
  function cavyState(i, t, shot) {
    const sp = POSE[shot.name] && POSE[shot.name][i];
    if (!sp) return null;
    if (sp.p) return { x: sp.p[0], z: sp.p[1], heading: sp.f, hop: 0, sq: 1 };
    const t1 = sp.t1 ?? shot.b, k = sp.t1 ? E.out(seg(t, shot.a, t1)) : seg(t, shot.a, t1);
    const dx = sp.p1[0] - sp.p0[0], dz = sp.p1[1] - sp.p0[1], L = Math.hypot(dx, dz);
    const moving = k < 0.995, ph = (L * k) / 0.95 + i * 0.37;
    const travel = Math.atan2(-dz, dx);
    return { x: sp.p0[0] + dx * k, z: sp.p0[1] + dz * k, heading: sp.f === undefined ? travel : lerp(travel, sp.f, tw(t, t1 - 0.25, t1 + 0.1)), hop: moving ? Math.abs(Math.sin(ph * Math.PI)) * 0.22 : 0, sq: moving ? 1 + 0.1 * Math.cos(ph * Math.PI * 2) : 1 };
  }

  // ================= camera: one slow push per shot =================
  const CAM = {
    pile: [[0.6, 0.9, 0.1, 14.6, 0.32, 0.62], [0.7, 0.9, 0.1, 13.5, 0.3, 0.62]],
    press: [[3.0, 0.5, 1.5, 9.6, 0.28, 0.6], [3.1, 0.5, 1.5, 8.8, 0.26, 0.6]],
    run: [[-1.4, 0.5, 3.0, 15.5, 0.16, 0.44], [5.2, 0.5, 2.6, 15.5, 0.16, 0.44]],
    folder: [[6.7, 0.7, 0.6, 11.4, 0.26, 0.5], [6.8, 0.7, 0.6, 10.6, 0.24, 0.5]],
    board: [[13.6, 1.9, -1.6, 14.4, 0.14, 0.44], [13.7, 1.9, -1.6, 13.6, 0.12, 0.44]],
    draft: [[9.4, 1.55, 1.0, 12.4, 0.2, 0.38], [9.4, 1.55, 1.0, 11.6, 0.18, 0.38]],
    send: [[14.4, 0.9, 2.2, 11.6, 0.03, 0.4], [14.5, 0.9, 2.2, 10.9, 0.0, 0.4]],
    job: [[21.9, 1.0, 0.1, 13.6, 0.24, 0.6], [22.0, 1.0, 0.1, 12.7, 0.2, 0.6]],
    night: [[34.7, 1.25, 0.4, 21.5, 0.3, 0.56], [34.9, 1.25, 0.4, 20.0, 0.25, 0.56]],
    wide: [[26.0, 0.6, -1.8, 40, 0.98, 0.4], [25.7, 0.6, -1.8, 42.5, 1.03, 0.4]],
    end: [[70.3, 2.5, 0, 15.5, 0, 0.3], [70.3, 2.5, 0, 14.6, 0, 0.3]],
  };
  const camT = new THREE.Vector3();
  function setCamera(t, shot) {
    const c = CAM[shot.cam || shot.name]; const k = seg(t, shot.a, shot.b);
    const v = c[0].map((x, j) => lerp(x, c[1][j], k));
    camT.set(v[0], v[1], v[2]);
    const d = v[3], az = v[4], el = v[5];
    camera.position.set(camT.x + d * Math.sin(az) * Math.cos(el), camT.y + d * Math.sin(el), camT.z + d * Math.cos(az) * Math.cos(el));
    camera.lookAt(camT); camera.updateMatrixWorld();
    const S = Math.max(12, d * 0.5);
    const sc = sun.shadow.camera; sc.left = -S * 1.4; sc.right = S * 1.4; sc.top = S; sc.bottom = -S; sc.near = 1; sc.far = 220; sc.updateProjectionMatrix();
    const texel = (S * 2.8) / 4096; const sx = Math.round(camT.x / texel) * texel, sz = Math.round(camT.z / texel) * texel;
    sun.target.position.set(sx, 0, sz); sun.position.set(sx - 38, 80, sz + 46); sun.target.updateMatrixWorld();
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
  const hoverQ = (yaw = 0, pitch = 0) => q.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0)));
  const arc = (from, to, k, lift) => v3.set(lerp(from.x, to.x, k), lerp(from.y, to.y, k) + Math.sin(k * Math.PI) * lift, lerp(from.z, to.z, k));
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, a, dur = 0.35, s = 1) => { const k = seg(t, a, a + dur); o.visible = k > 0; o.scale.setScalar(Math.max(0.0001, E.back(k) * s)); return k; };
  const nightCol = new THREE.Color('#8fa0ff'), dayCol = new THREE.Color('#fffaf3');
  const S = SHOTS;

  function update(t) {
    t = clamp(t, 0, DURATION - 0.001);
    const shot = shotAt(t);
    setCamera(t, shot);
    const night = shot.name === 'night' ? 1 : 0;
    sun.intensity = lerp(2.05, 0.42, night); sun.color.copy(dayCol).lerp(nightCol, night);
    hemi.intensity = lerp(0.8, 0.16, night); scene.environmentIntensity = lerp(0.3, 0.05, night);
    lampLight.intensity = night * 13; glow.intensity = night * 10; lampD.userData.bulb.material.emissiveIntensity = night * 4;
    bloom.intensity = night * 0.75;

    // --- cavies ---
    cavies.forEach((o, i) => {
      const s = cavyState(i, t, shot);
      o.visible = !!s; if (!s) return;
      let y = s.hop, sq = s.sq, spin = 0;
      for (const p of POPS[i]) { const k = seg(t, p, p + 0.46); if (k > 0 && k < 1) { y += Math.sin(k * Math.PI) * 0.7; sq *= 1 + 0.14 * Math.sin(k * Math.PI * 2); spin = Math.sin(k * Math.PI) * 0.35; } }
      const breathe = 1 + Math.sin(t * (night ? 1.6 : 3.2) + i * 1.7) * (night ? 0.035 : 0.015);
      o.position.set(s.x, y, s.z); o.rotation.set(0, s.heading + spin, 0);
      o.userData.b.scale.set(1 / Math.sqrt(sq), sq * breathe * (night ? 0.92 : 1), 1 / Math.sqrt(sq));
      const bl = Math.sin(t * 1.3 + i * 2.1) > 0.985 ? 0.15 : 1;
      o.userData.eyes.forEach((e) => e.scale.set(0.8, 1.08 * (night ? 0.12 : bl), 0.9));
    });
    const c1 = cavies[0];

    // --- clutter tidies itself once the cavies are in ---
    clutter.forEach((c, i) => {
      const a = S.run.a + 0.05 + i * 0.04, k = tw(t, a, a + 0.7, E.io); const f = c.userData.from, to = c.userData.to;
      c.position.set(lerp(f.x, to.x, k), lerp(f.y, to.y, k) + Math.sin(k * Math.PI) * (0.5 + (i % 5) * 0.12), lerp(f.z, to.z, k));
      c.rotation.set(-Math.PI / 2, 0, lerp(f.yaw, to.yaw, k));
    });

    // --- the email: lands, rides a cavy, goes into the folder ---
    const EA = P(-0.2, 2.0, 0.3), IN = S.pile.a + 0.35, DROP = S.folder.a + 0.5;
    email.visible = t > IN && t < DROP + 0.5;
    const qCarry = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.12, 0, 0.06));
    if (t < S.run.a) {
      const k = tw(t, IN, IN + 0.75, E.out5);
      email.position.set(EA.x - (1 - k) * 9, EA.y + (1 - k) * 2.5 + Math.sin(t * 1.6) * 0.06, EA.z);
      email.quaternion.copy(hoverQ(0.1 - (1 - k) * 0.9, -0.03)); email.scale.setScalar(lerp(0.7, 1, k) * (1 + bump(t, IN + 0.75, IN + 1.1) * 0.05));
    } else if (t < DROP) {
      email.position.set(c1.position.x - 0.05, c1.position.y + 1.1, c1.position.z); email.quaternion.copy(qCarry); email.scale.setScalar(0.46);
    } else {
      const k = tw(t, DROP, DROP + 0.5, E.io);
      email.position.copy(arc(P(c1.position.x - 0.05, 1.1, c1.position.z), P(FOLDER.x, 1.4, FOLDER.z + 0.15), k, 1.5)); email.scale.setScalar(lerp(0.46, 0.2, k));
      email.quaternion.setFromEuler(new THREE.Euler(lerp(-Math.PI / 2 + 0.12, 0, k), 0.22 * k, 0));
    }
    attach.forEach((a, i) => {
      const a0 = DROP + 0.35 + i * 0.2, k = tw(t, a0, a0 + 0.5, E.io); a.visible = k > 0 && k < 1;
      a.position.copy(arc(P(c1.position.x, 1.0, c1.position.z), P(FOLDER.x, 1.4, FOLDER.z + 0.15), k, 1.8 - i * 0.4)); a.rotation.set(lerp(-1.3, 0, k), 0.22, (i ? -1 : 1) * (1 - k) * 0.8); a.scale.setScalar(lerp(0.9, 0.35, k));
    });

    // --- the button, the press, the ripple ---
    const HIT1 = S.press.a + 0.7;
    bCap.position.y = 0.2 - bump(t, HIT1 - 0.02, HIT1 + 0.3) * 0.15;
    { const k = seg(t, HIT1 + 0.05, HIT1 + 1.0); ring.visible = k > 0 && k < 1; ring.scale.setScalar(1 + E.out(k) * 5); ring.material.opacity = (1 - k) * 0.6; }

    // --- station B ---
    { const a = S.folder.a; const k = pop(leadFolder, t, a, 0.35);
      leadFolder.scale.set(1, Math.max(0.0001, E.back(k)) * (1 + bump(t, DROP + 0.45, DROP + 0.7) * 0.06 + bump(t, DROP + 0.8, DROP + 1.05) * 0.05), 1);
      const l = leadFolder.userData.label; const lk = seg(t, a + 0.3, a + 0.6); l.visible = lk > 0; l.scale.setScalar(Math.max(0.0001, E.back(lk))); }
    const LOG = S.board.a + 0.4, HIT2 = S.send.a + 0.8;
    { const kp = seg(t, LOG, LOG + 0.35); tile.visible = kp > 0;
      const k1 = tw(t, HIT2 + 0.05, HIT2 + 0.6), k2 = tw(t, S.cardC.a, S.cardC.a + 0.5);
      const x = lerp(lerp(colX[0], colX[1], k1), colX[2], k2), y = lerp(lerp(rowY(2), rowY(1), k1), rowY(1), k2);
      tile.position.set(x, y, 0.16 + (Math.sin(k1 * Math.PI) + Math.sin(k2 * Math.PI)) * 0.7);
      tile.scale.setScalar(Math.max(0.0001, E.back(kp))); }
    { const a = S.draft.a; pop(proposal, t, a, 0.3, 1.4); propTex.set(Math.round(tw(t, a + 0.25, a + 2.4, E.lin) * 200) / 200); }
    { const a = S.send.a; const kin = seg(t, a, a + 0.3); sendCard.visible = kin > 0 && t < S.send.b;
      sendCard.position.set(15.3, 1.7 + Math.sin(t * 1.7) * 0.05, 2.4); sendCard.quaternion.copy(hoverQ(-0.14, 0));
      sendCard.scale.setScalar(Math.max(0.0001, E.back(kin) * (1 - bump(t, HIT2 - 0.04, HIT2 + 0.2) * 0.05))); sendTex.set(t >= HIT2 + 0.05 ? 1 : 0); }
    { // the proposal leaves as a paper plane
      const k = seg(t, HIT2 + 0.15, S.send.b); paperPlane.visible = k > 0 && k < 1;
      const pos = (kk) => { const e = E.io(kk); return P(lerp(11.6, 20.5, e), 2.2 + Math.sin(e * Math.PI * 0.55) * 3.4 + Math.sin(e * 9) * 0.12, lerp(2.6, 0.5, e)); };
      const a = pos(k), b = pos(Math.min(1, k + 0.01)); paperPlane.position.copy(a);
      paperPlane.lookAt(b); paperPlane.rotateY(-Math.PI / 2); paperPlane.rotateX(Math.sin(k * 12) * 0.2);
      paperPlane.scale.setScalar(Math.max(0.0001, E.back(seg(k, 0, 0.12)) * 1.6)); }

    // --- the pointer: two presses ---
    sendCard.updateMatrixWorld(true);
    const acts = [
      { in: S.press.a + 0.1, hit: HIT1, out: S.press.b, at: P(BTN.x + 0.2, 0.58, BTN.z + 0.35), dip: P(0, -0.15, 0) },
      { in: S.send.a + 0.2, hit: HIT2, out: HIT2 + 1.1, at: sendCard.localToWorld(P(-0.72, -0.3, 0.12)), dip: P(0, 0, 0) },
    ];
    pointer.visible = false;
    for (const a of acts) {
      if (t < a.in || t > a.out) continue;
      pointer.visible = true;
      const kin = tw(t, a.in, a.hit - 0.1, E.io), kout = tw(t, a.hit + 0.45, a.out, E.in);
      const right = P(1, 0, 0).applyQuaternion(camera.quaternion), up = P(0, 1, 0).applyQuaternion(camera.quaternion);
      const off = (1 - kin) + kout; const toCam = P(0, 0, 1).applyQuaternion(camera.quaternion);
      pointer.position.copy(a.at).addScaledVector(toCam, 0.7).addScaledVector(right, off * 2.4).addScaledVector(up, -off * 1.5).addScaledVector(a.dip, bump(t, a.hit - 0.04, a.hit + 0.3));
      pointer.quaternion.copy(camera.quaternion);
      const s = 0.05 * camera.position.distanceTo(a.at) * (1 - bump(t, a.hit - 0.06, a.hit + 0.24) * 0.16) * clamp(Math.min(seg(t, a.in, a.in + 0.2), 1 - seg(t, a.out - 0.2, a.out)) * 1.2);
      pointer.scale.setScalar(Math.max(0.0001, s));
    }

    // --- station C ---
    { const a = S.job.a; pop(trayBox, t, a, 0.3);
      jobFolders.forEach((f, i) => { const a0 = a + 0.25 + i * 0.2, k = seg(t, a0, a0 + 0.42); f.visible = k > 0; const h = f.userData.home;
        f.position.set(0, h.y + (1 - E.out(k)) * 2.2, h.z); f.scale.set(1, Math.max(0.0001, E.back(k)), 1); });
      templates.forEach((s, i) => { const a0 = a + 1.3 + i * 0.2, k = seg(t, a0, a0 + 0.55); s.visible = k > 0 && k < 1; const h = jobFolders[i].userData.home;
        s.position.set(-0.5 + i * 0.34, lerp(5.0, 1.0, E.in(k)), h.z + 0.14); s.rotation.set(0, 0, (1 - k) * (i % 2 ? 0.5 : -0.5)); s.scale.setScalar(k > 0.86 ? Math.max(0.0001, 1 - (k - 0.86) / 0.14) : 1); });
      const lk = seg(t, a + 2.3, a + 2.6); lock.visible = lk > 0; lock.position.set(0.45, 0.82, 0.86); lock.scale.setScalar(Math.max(0.0001, E.back(lk)) * 1.15);
      shackle.position.y = 0.19 + (1 - tw(t, a + 2.6, a + 2.75, E.in)) * 0.12; }

    // --- station D ---
    { const a = S.night.a; const runK = t < a ? 0.42 : lerp(0.42, 1.0, seg(t, a + 0.1, a + 2.7)); statTex.set(Math.round(runK * 250) / 250);
      screen.userData.face.material.emissiveIntensity = 0.3 + night * 0.75;
      towers.forEach((g, ti) => g.userData.leds.forEach((l, i) => {
        const fill = ti === 0 ? clamp(runK * 5 - 2) : clamp(runK * 5 - 3);
        const chase = night && fill < 1 ? (Math.sin(t * 7 - i * 0.8 + ti) > 0.55 ? 0.6 : 0) : 0;
        l.material.emissiveIntensity = (i / 9 < fill ? 2.2 : chase) * (night ? 1 : 0.4);
      }));
      results.forEach((s, i) => {
        const a0 = a + 0.7 + i * 0.7, k = tw(t, a0, a0 + 0.6, E.io); s.visible = k > 0;
        const from = P(35.2, 0.38, 0.1), to = P(36.3 + i * 1.2, 0.02 + i * 0.03, 1.7 + (i % 2) * 0.3);
        s.position.copy(arc(from, to, k, 0.6)); s.rotation.set(-Math.PI / 2, 0, lerp(0, (i - 1) * 0.16, k)); s.scale.setScalar(lerp(0.75, 1, k));
        const sk = seg(t, a0 + 0.65, a0 + 0.9); s.userData.stamp.visible = sk > 0; s.userData.stamp.scale.setScalar(Math.max(0.0001, lerp(2.2, 1, E.out5(sk))));
        s.userData.stamp.material.opacity = sk;
      });
      zs.forEach((z, i) => {
        const k = ((t * 0.55 + i / 3) % 1); z.visible = !!night;
        z.position.set(c1.position.x + 0.5 + k * 0.7 + Math.sin(k * 6) * 0.1, 1.3 + k * 1.6, c1.position.z); z.quaternion.copy(camera.quaternion);
        z.scale.setScalar(0.5 + k * 0.9); z.material.opacity = Math.sin(k * Math.PI) * 0.9;
      }); }

    overlay.update(t, night, shot);
    composer.render(1 / FPS);
  }

  const film = { duration: DURATION, fps: FPS, render: update, ready: true };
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
