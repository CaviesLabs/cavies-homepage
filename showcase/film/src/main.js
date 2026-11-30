// "One press" - the Cavies automation film. A deterministic timeline: film.render(t) draws second t.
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
import { C, E, clamp, lerp, seg, tw, bump, rng, mat, shadowed, card, cavy, cursor, folder, mug, plant, lamp, box, rrPlane } from './kit.js';
import * as T from './tex.js';
import { buildOverlay } from './overlay.js';

export const DURATION = 57;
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
  const bg = new THREE.Color(C.ground); scene.background = bg;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.3;

  const camera = new THREE.PerspectiveCamera(22, W / H, 1, 400);
  const sun = new THREE.DirectionalLight('#fffaf3', 2.05);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#ffffff', '#dcdcd6', 0.9); scene.add(hemi);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), mat(C.ground, { roughness: 1 }));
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

  const button = new THREE.Group(); button.position.set(3.3, 0, 1.6); scene.add(button);
  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.04, 0.22, 64), mat(C.white)); bBase.position.y = 0.11; button.add(bBase);
  const bCap = new THREE.Group(); button.add(bCap);
  const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.8, 0.34, 64), mat(C.wine, { roughness: 0.45 })); capM.position.y = 0.17; bCap.add(capM);
  const capTop = new THREE.Mesh(new THREE.CircleGeometry(0.74, 64), mat('#ffffff', { map: T.buttonTex('New\nproposal', C.wine, '#ffffff'), roughness: 0.45 }));
  capTop.rotation.x = -Math.PI / 2; capTop.position.y = 0.343; capTop.userData.noCast = true; bCap.add(capTop);
  shadowed(button);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.0, 96), new THREE.MeshBasicMaterial({ color: C.limeDeep, transparent: true, opacity: 0, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(3.3, 0.02, 1.6); scene.add(ring);

  const pointer = cursor(); pointer.scale.setScalar(0.85); scene.add(pointer);

  // ================= station B: numbered, filed, logged, drafted, sent =================
  const leadFolder = folder(2.5, 1.8, { frontTex: T.folderLabelTex('P-0412', '14 Harbour Lane'), tabX: -0.62, d: 0.1 });
  leadFolder.position.set(7.4, 0, 0.2); leadFolder.rotation.y = 0.22; scene.add(leadFolder);
  const attach = [0, 1].map((i) => { const a = card(0.7, 0.98, { d: 0.02, r: 0.03, tex: T.docTex(i ? 'Brief' : 'Plans', 3 + i) }); scene.add(a); return a; });

  const board = new THREE.Group(); board.position.set(13.7, 0, -2.0); board.rotation.x = -0.08; scene.add(board);
  const panel = card(6.2, 3.6, { d: 0.14, r: 0.16, tex: T.boardTex() }); panel.position.y = 2.45; board.add(panel);
  for (const sx of [-2.4, 2.4]) { const leg = new THREE.Mesh(box(0.16, 0.9, 0.16, 0.05), mat(C.wine)); leg.position.set(sx, 0.4, 0.02); board.add(leg); }
  const colX = [-1.98, 0, 1.98], rowY = (r) => 2.45 + 0.52 - r * 0.74;
  for (const [c, r] of [[0, 0], [0, 1], [1, 0], [2, 0]]) { const p = card(1.72, 0.62, { d: 0.05, r: 0.08, tex: T.tileTex('', '') }); p.position.set(colX[c], rowY(r), 0.15); board.add(p); }
  const tile = card(1.72, 0.62, { d: 0.06, r: 0.08, tex: T.tileTex('P-0412', 'Harbour Lane', C.lime) }); board.add(tile);
  shadowed(board);

  const propTex = T.proposalTex();
  const proposal = new THREE.Group(); proposal.position.set(10.1, 0, 1.0); proposal.rotation.y = 0.1; proposal.userData.s = 1.4; scene.add(proposal);
  const propCard = card(1.62, 2.26, { d: 0.04, r: 0.05, tex: propTex }); propCard.position.set(0, 1.27, 0); propCard.rotation.x = -0.2; proposal.add(propCard);
  const propBase = new THREE.Mesh(box(1.9, 0.14, 0.7, 0.05), mat(C.wine)); propBase.position.set(0, 0.07, -0.1); proposal.add(propBase);
  shadowed(proposal);

  const sendTex = T.confirmTex('Send P-0412 to Dana?', 'Fee proposal · 14 Harbour Lane', 'Send', 'Sent');
  const sendCard = card(3.0, 1.44, { d: 0.05, r: 0.12, tex: sendTex }); scene.add(sendCard);
  const wonTex = T.confirmTex('Dana said yes.', 'Open the job for P-0412?', 'Won', 'Job J-0188');
  const wonCard = card(3.0, 1.44, { d: 0.05, r: 0.12, tex: wonTex }); scene.add(wonCard);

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
  const HALF = Math.PI / 2;
  const FIN = -0.62;
  const cavies = [
    { o: cavy(C.teal, C.lilac), keys: [[8.9, -10, 1.5], [10.1, -0.5, 1.6, -0.25], [10.55, -0.5, 1.6], [12.6, 5.9, 1.4, -0.5], [25.7, 5.9, 1.4], [28.3, 19.0, 0.9, -0.5], [33.9, 19.0, 0.9], [36.4, 30.9, 1.3, -0.5], [44.0, 30.9, 1.3], [46.6, 25.6, 5.2, FIN]], pops: [14.1, 25.3, 32.4, 47.9, 49.0] },
    { o: cavy(C.lilac, C.lav, { ear: '#e58fa5' }), keys: [[9.1, -11, 2.7], [13.3, 12.0, -0.8, -1.2], [25.8, 12.0, -0.8], [28.6, 23.9, 1.2, -1.5], [34.0, 23.9, 1.2], [36.6, 32.1, 2.0, -0.9], [44.1, 32.1, 2.0], [46.8, 27.1, 5.9, FIN]], pops: [14.0, 21.2, 25.4, 30.2, 32.5, 48.05, 49.15] },
    { o: cavy(C.ginger, C.cream), keys: [[9.3, -12, 0.5], [13.9, 13.5, 0.8, -2.3], [25.9, 13.5, 0.8], [28.9, 24.9, -0.3, -2.0], [34.1, 24.9, -0.3], [36.8, 32.3, 0.5, -0.2], [44.2, 32.3, 0.5], [47.0, 28.5, 5.0, FIN]], pops: [18.6, 25.5, 31.2, 32.6, 48.2, 49.3] },
  ];
  cavies.forEach((c) => scene.add(c.o));
  function cavyState(c, t) {
    const K = c.keys; let i = 0;
    while (i < K.length - 1 && t >= K[i + 1][0]) i++;
    const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
    let x = a[1], z = a[2], dist = 0, moving = false, heading = a[3] ?? 0;
    // distance travelled so far (for hop phase)
    for (let j = 0; j < i; j++) dist += Math.hypot(K[j + 1][1] - K[j][1], K[j + 1][2] - K[j][2]);
    if (t < K[0][0]) return { x, z, hop: 0, sq: 1, heading: 0, moving: false };
    const L = Math.hypot(b[1] - a[1], b[2] - a[2]);
    if (i < K.length - 1 && L > 0.01) {
      const k = E.io(seg(t, a[0], b[0]));
      x = lerp(a[1], b[1], k); z = lerp(a[2], b[2], k); dist += L * k; moving = k > 0.002 && k < 0.998;
      const travel = Math.atan2(-(b[2] - a[2]), b[1] - a[1]);
      const endFace = b[3] ?? travel;
      heading = lerp(travel, endFace, tw(t, b[0] - 0.35, b[0]));
      if (a[3] !== undefined) heading = lerp(a[3], heading, tw(t, a[0], a[0] + 0.3));
    } else { heading = a[3] ?? heading; }
    const ph = dist / 0.9;
    const hop = moving ? Math.abs(Math.sin(ph * Math.PI)) * 0.2 : 0;
    const sq = moving ? 1 + 0.1 * Math.cos(ph * Math.PI * 2) : 1;
    return { x, z, hop, sq, heading, moving };
  }

  // ================= camera =================
  const CAM = [
    [0, 0.7, 0.5, 0, 19, 0.34, 0.66], [4.6, 0.8, 0.9, 0.1, 16.5, 0.32, 0.62], [8.0, 1.5, 0.8, 0.5, 15.5, 0.3, 0.62], [9.7, 1.5, 0.8, 0.5, 15.5, 0.3, 0.62],
    [13.0, 11.3, 1.45, 0, 23.5, 0.22, 0.58], [19.0, 11.8, 1.5, 0.2, 22.5, 0.15, 0.58], [25.6, 12.4, 1.55, 0.2, 23, 0.1, 0.58],
    [28.3, 21.9, 1.0, 0.1, 17.5, 0.24, 0.62], [33.7, 22.1, 1.0, 0.1, 16.5, 0.18, 0.62],
    [36.6, 34.6, 1.25, 0.4, 23, 0.3, 0.56], [42.9, 34.9, 1.25, 0.4, 22, 0.22, 0.56],
    [47.6, 26.0, 0.6, -1.8, 41, 0.98, 0.4], [51, 25.6, 0.6, -1.8, 43.5, 1.04, 0.4],
  ];
  const camT = new THREE.Vector3();
  function setCamera(t) {
    let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++;
    const a = CAM[i], b = CAM[i + 1]; const k = E.smooth(seg(t, a[0], b[0]));
    const v = a.map((x, j) => lerp(x, b[j], k));
    camT.set(v[1], v[2], v[3]);
    const d = v[4], az = v[5], el = v[6];
    camera.position.set(camT.x + d * Math.sin(az) * Math.cos(el), camT.y + d * Math.sin(el), camT.z + d * Math.cos(az) * Math.cos(el));
    camera.lookAt(camT); camera.updateMatrixWorld();
    const S = Math.max(12, d * 0.5);
    const sc = sun.shadow.camera; sc.left = -S * 1.4; sc.right = S * 1.4; sc.top = S; sc.bottom = -S; sc.near = 1; sc.far = 220; sc.updateProjectionMatrix();
    const texel = (S * 2.8) / 4096; const sx = Math.round(camT.x / texel) * texel, sz = Math.round(camT.z / texel) * texel;
    sun.target.position.set(sx, 0, sz); sun.position.set(sx - 38, 80, sz + 46); sun.target.updateMatrixWorld();
    return d;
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
  const v3 = new THREE.Vector3(), q = new THREE.Quaternion(), qFlat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const hoverQ = (yaw = 0, pitch = 0) => q.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0)));
  const arc = (from, to, k, lift) => v3.set(lerp(from.x, to.x, k), lerp(from.y, to.y, k) + Math.sin(k * Math.PI) * lift, lerp(from.z, to.z, k));
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, a, dur = 0.45, s = 1) => { const k = seg(t, a, a + dur); o.visible = k > 0; o.scale.setScalar(Math.max(0.0001, E.back(k) * s)); return k; };

  function update(t) {
    const camD = setCamera(t);
    const night = tw(t, 33.6, 35.9) - tw(t, 42.9, 44.7);
    sun.intensity = lerp(2.05, 0.42, night); sun.color.set('#fffaf3').lerp(new THREE.Color('#8fa0ff'), night);
    hemi.intensity = lerp(0.8, 0.16, night); scene.environmentIntensity = lerp(0.3, 0.05, night);
    lampLight.intensity = night * 13; glow.intensity = night * 10; lampD.userData.bulb.material.emissiveIntensity = night * 4;
    bloom.intensity = night * 0.75;
    

    // --- cavies ---
    const cs = cavies.map((c) => {
      const s = cavyState(c, t); const o = c.o;
      let y = s.hop, sq = s.sq, spin = 0;
      for (const p of c.pops) { const k = seg(t, p, p + 0.5); if (k > 0 && k < 1) { y += Math.sin(k * Math.PI) * 0.75; sq *= 1 + 0.14 * Math.sin(k * Math.PI * 2); spin = Math.sin(k * Math.PI) * 0.5; } }
      const asleep = tw(t, 37.0, 37.6) - tw(t, 43.3, 43.8);
      const breathe = 1 + Math.sin(t * (asleep > 0.5 ? 1.6 : 3.2) + o.id) * (asleep > 0.5 ? 0.035 : 0.015);
      o.position.set(s.x, y, s.z); o.rotation.set(0, s.heading + spin, 0);
      o.userData.b.scale.set(1 / Math.sqrt(sq), sq * breathe * lerp(1, 0.9, asleep), 1 / Math.sqrt(sq));
      // blink now and then; eyes shut when asleep
      const bl = (Math.sin(t * 1.3 + o.id * 2.1) > 0.985) ? 0.15 : 1;
      o.userData.eyes.forEach((e) => e.scale.set(1, lerp(bl, 0.12, asleep), 1));
      o.visible = t >= c.keys[0][0];
      return s;
    });
    const c1 = cavies[0].o;

    // --- clutter tidies itself after the press ---
    clutter.forEach((c, i) => {
      const k = tw(t, 9.05 + i * 0.07, 9.85 + i * 0.07, E.io); const f = c.userData.from, to = c.userData.to;
      c.position.set(lerp(f.x, to.x, k), lerp(f.y, to.y, k) + Math.sin(k * Math.PI) * (0.5 + (i % 5) * 0.12), lerp(f.z, to.z, k));
      c.rotation.set(-Math.PI / 2, 0, lerp(f.yaw, to.yaw, k));
    });

    // --- the email ---
    const EA = P(-0.2, 2.0, 0.3);
    email.visible = t > 4.85 && t < 13.2;
    if (t < 10.1) {
      const k = tw(t, 4.9, 5.9, E.out5);
      email.position.set(EA.x - (1 - k) * 9, EA.y + (1 - k) * 2.5 + Math.sin(t * 1.6) * 0.06, EA.z);
      email.quaternion.copy(hoverQ(0.1 - (1 - k) * 0.9, -0.03)); email.scale.setScalar(lerp(0.7, 1, k) * (1 + bump(t, 5.9, 6.3) * 0.04));
    } else if (t < 12.6) {
      const k = tw(t, 10.1, 10.55, E.io);
      const back = v3.set(c1.position.x - 0.05, c1.position.y + 1.02, c1.position.z).clone();
      email.position.lerpVectors(EA, back, k); email.position.y += Math.sin(k * Math.PI) * 0.5;
      const qCarry = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.12, 0, 0.06));
      email.quaternion.copy(hoverQ(0.1, -0.03)).slerp(qCarry, k); email.scale.setScalar(lerp(1, 0.46, k));
    } else {
      const k = tw(t, 12.6, 13.2, E.io);
      const from = P(c1.position.x - 0.05, 1.02, c1.position.z), to = P(7.4, 1.4, 0.35);
      email.position.copy(arc(from, to, k, 1.6)); email.scale.setScalar(lerp(0.46, 0.2, k));
      email.quaternion.setFromEuler(new THREE.Euler(lerp(-Math.PI / 2 + 0.12, 0, k), 0.22 * k, 0));
    }
    attach.forEach((a, i) => {
      const a0 = 12.95 + i * 0.22, k = tw(t, a0, a0 + 0.6, E.io); a.visible = k > 0 && k < 1;
      a.position.copy(arc(P(6.1, 1.0, 1.5), P(7.4, 1.4, 0.35), k, 1.9 - i * 0.4)); a.rotation.set(lerp(-1.3, 0, k), 0.22, (i ? -1 : 1) * (1 - k) * 0.8); a.scale.setScalar(lerp(0.9, 0.35, k));
    });

    // --- the button, the press, the ripple ---
    pop(button, t, 6.5, 0.55);
    const press = bump(t, 8.68, 9.0);
    bCap.position.y = 0.2 - press * 0.15;
    { const k = seg(t, 8.8, 10.2); ring.visible = k > 0 && k < 1; ring.scale.setScalar(1 + E.out(k) * 9); ring.material.opacity = (1 - k) * 0.6; }

    // --- station B ---
    { const k = pop(leadFolder, t, 11.5, 0.5); leadFolder.scale.set(1, Math.max(0.0001, E.back(k)) * (1 + bump(t, 13.1, 13.35) * 0.06 + bump(t, 13.5, 13.75) * 0.05), 1);
      const l = leadFolder.userData.label; const lk = seg(t, 12.0, 12.4); l.visible = lk > 0; l.scale.setScalar(Math.max(0.0001, E.back(lk))); }
    { // our tile: New (row 2) -> Sent (row 1) -> Won (row 1)
      const kp = seg(t, 14.0, 14.45); tile.visible = kp > 0;
      const k1 = tw(t, 21.0, 21.7), k2 = tw(t, 25.15, 25.85);
      const x = lerp(lerp(colX[0], colX[1], k1), colX[2], k2), y = lerp(lerp(rowY(2), rowY(1), k1), rowY(1), k2);
      tile.position.set(x, y, 0.16 + (Math.sin(k1 * Math.PI) + Math.sin(k2 * Math.PI)) * 0.7);
      tile.scale.setScalar(Math.max(0.0001, E.back(kp)) * (1 + bump(t, 25.85, 26.3) * 0.12)); }
    { pop(proposal, t, 15.1, 0.5, 1.4); propTex.set(tw(t, 15.6, 18.5, E.lin)); propCard.rotation.z = Math.sin(t * 9) * 0.004 * (t > 15.6 && t < 18.5 ? 1 : 0); }
    { // send card
      const kin = seg(t, 19.2, 19.65), kout = seg(t, 22.3, 22.7); sendCard.visible = kin > 0 && kout < 1;
      sendCard.position.set(15.3, 1.7 + Math.sin(t * 1.7) * 0.05, 2.4); sendCard.quaternion.copy(hoverQ(-0.14, 0));
      sendCard.scale.setScalar(Math.max(0.0001, E.back(kin) * (1 - E.in(kout)) * (1 - bump(t, 20.86, 21.1) * 0.05))); sendTex.set(t >= 20.95 ? 1 : 0); }
    { // the proposal leaves as a paper plane
      const k = seg(t, 21.05, 23.2); paperPlane.visible = k > 0 && k < 1;
      const pos = (kk) => { const e = E.io(kk); return P(lerp(10.1, 23, e), 3.6 + Math.sin(e * Math.PI * 0.55) * 4.2 + Math.sin(e * 9) * 0.15, lerp(1.4, -3, e)); };
      const a = pos(k), b = pos(Math.min(1, k + 0.01)); paperPlane.position.copy(a);
      paperPlane.lookAt(b); paperPlane.rotateY(-Math.PI / 2); paperPlane.rotateX(Math.sin(k * 12) * 0.2);
      paperPlane.scale.setScalar(Math.max(0.0001, E.back(seg(k, 0, 0.12)) * 2.0)); }
    { // won card
      const kin = seg(t, 23.7, 24.15), kout = seg(t, 26.5, 26.9); wonCard.visible = kin > 0 && kout < 1;
      wonCard.position.set(15.3, 1.7 + Math.sin(t * 1.7) * 0.05, 2.4); wonCard.quaternion.copy(hoverQ(-0.14, 0));
      wonCard.scale.setScalar(Math.max(0.0001, E.back(kin) * (1 - E.in(kout)) * (1 - bump(t, 25.06, 25.3) * 0.05))); wonTex.set(t >= 25.15 ? 1 : 0); }

    // --- the pointer: three presses ---
    sendCard.updateMatrixWorld(true); wonCard.updateMatrixWorld(true);
    const sendBtn = sendCard.localToWorld(v3.set(-0.72, -0.3, 0.12)).clone();
    const wonBtn = wonCard.localToWorld(v3.set(-0.72, -0.3, 0.12)).clone();
    const acts = [
      { in: 7.5, hit: 8.7, out: 9.8, at: P(3.5, 0.58, 1.95), dip: P(0, -0.15, 0) },
      { in: 19.9, hit: 20.9, out: 21.9, at: sendBtn, dip: P(0, 0, 0) },
      { in: 24.4, hit: 25.1, out: 26.0, at: wonBtn, dip: P(0, 0, 0) },
    ];
    pointer.visible = false;
    for (const a of acts) {
      if (t < a.in || t > a.out) continue;
      pointer.visible = true;
      const kin = tw(t, a.in, a.hit - 0.12, E.io), kout = tw(t, a.hit + 0.5, a.out, E.in);
      const right = v3.set(1, 0, 0).applyQuaternion(camera.quaternion).clone(), up = v3.set(0, 1, 0).applyQuaternion(camera.quaternion).clone();
      const off = (1 - kin) + kout;
      pointer.position.copy(a.at).addScaledVector(right, off * 3.2).addScaledVector(up, -off * 2.0 + (1 - kin) * 0).addScaledVector(a.dip, bump(t, a.hit - 0.04, a.hit + 0.3));
      pointer.quaternion.copy(camera.quaternion);
      const s = 0.85 * (1 - bump(t, a.hit - 0.06, a.hit + 0.24) * 0.16) * clamp(Math.min(seg(t, a.in, a.in + 0.25), 1 - seg(t, a.out - 0.25, a.out)) * 1.2);
      pointer.scale.setScalar(Math.max(0.0001, s));
    }

    // --- station C ---
    { pop(trayBox, t, 27.5, 0.55);
      jobFolders.forEach((f, i) => { const a = 28.3 + i * 0.36, k = seg(t, a, a + 0.5); f.visible = k > 0; const h = f.userData.home;
        f.position.set(0, h.y + (1 - E.out(k)) * 2.2, h.z); f.scale.set(1, Math.max(0.0001, E.back(k)), 1); });
      templates.forEach((s, i) => { const a = 30.2 + i * 0.3, k = seg(t, a, a + 0.65); s.visible = k > 0 && k < 1; const h = jobFolders[i].userData.home;
        s.position.set(-0.5 + i * 0.34, lerp(5.0, 1.0, E.in(k)), h.z + 0.14); s.rotation.set(0, 0, (1 - k) * (i % 2 ? 0.5 : -0.5)); s.scale.setScalar(k > 0.86 ? Math.max(0.0001, 1 - (k - 0.86) / 0.14) : 1); });
      const lk = seg(t, 31.75, 32.15); lock.visible = lk > 0; lock.position.set(0.45, 0.82, 0.86); lock.scale.setScalar(Math.max(0.0001, E.back(lk)) * 1.15);
      shackle.position.y = 0.19 + (1 - tw(t, 32.1, 32.3, E.in)) * 0.12; }

    // --- station D ---
    const runK = lerp(0.42, 1.0, seg(t, 36.2, 41.6)); statTex.set(Math.round(runK * 250) / 250);
    screen.userData.face.material.emissiveIntensity = 0.3 + night * 0.75;
    towers.forEach((g, ti) => g.userData.leds.forEach((l, i) => {
      const fill = ti === 0 ? clamp(runK * 5 - 2) : clamp(runK * 5 - 3); const live = t > 34 && t < 44.5;
      const chase = live && fill < 1 ? (Math.sin(t * 7 - i * 0.8 + ti) > 0.55 ? 0.6 : 0) : 0;
      l.material.emissiveIntensity = (i / 9 < fill ? 2.2 : chase) * (live ? 1 : 0.4);
    }));
    results.forEach((s, i) => {
      const a = 38.2 + i * 1.3, k = tw(t, a, a + 0.9, E.io); s.visible = k > 0;
      const from = P(35.2, 0.38, 0.1), to = P(36.0 + i * 1.15, 0.02 + i * 0.03, 1.5 + (i % 2) * 0.3);
      s.position.copy(arc(from, to, k, 0.6)); s.rotation.set(-Math.PI / 2, 0, lerp(0, (i - 1) * 0.16, k)); s.scale.setScalar(lerp(0.75, 1, k));
      const sk = seg(t, a + 1.0, a + 1.35); s.userData.stamp.visible = sk > 0; s.userData.stamp.scale.setScalar(Math.max(0.0001, lerp(2.2, 1, E.out5(sk))));
      s.userData.stamp.material.opacity = sk;
    });
    zs.forEach((z, i) => {
      const live = t > 37.6 && t < 43.2; const k = ((t * 0.45 + i / 3) % 1); z.visible = live;
      z.position.set(c1.position.x + 0.5 + k * 0.7 + Math.sin(k * 6) * 0.1, 1.2 + k * 1.6, c1.position.z); z.quaternion.copy(camera.quaternion);
      z.scale.setScalar(0.5 + k * 0.9); z.material.opacity = Math.sin(k * Math.PI) * 0.9;
    });

    overlay.update(t, night);
    composer.render(1 / FPS);
  }

  const film = { duration: DURATION, fps: FPS, render: update, ready: true };
  window.film = film;

  if (CAPTURE) { update(0); return; }
  // preview: play in real time, scrub with ?t=, pause with space
  const fit = () => { const s = Math.min(innerWidth / W, innerHeight / H); stage.style.transform = `scale(${s})`; };
  addEventListener('resize', fit); fit();
  let t0 = performance.now() - Number(params.get('t') || 0) * 1000, paused = params.has('pause'), tt = Number(params.get('t') || 0);
  addEventListener('keydown', (e) => { if (e.code === 'Space') { paused = !paused; t0 = performance.now() - tt * 1000; } if (e.code === 'ArrowRight') { tt += 1; t0 = performance.now() - tt * 1000; update(tt); } if (e.code === 'ArrowLeft') { tt = Math.max(0, tt - 1); t0 = performance.now() - tt * 1000; update(tt); } });
  const loop = () => { if (!paused) { tt = ((performance.now() - t0) / 1000) % DURATION; update(tt); } requestAnimationFrame(loop); };
  update(tt); loop();
}
boot();
