// Character check: the three cavies from four sides, large, through the film's own lighting and effects.
//   PAGE=char.html bash sheet.sh 0
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer, RenderPass, EffectPass, ToneMappingEffect, ToneMappingMode, SMAAEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { C, mat } from './kit.js';
import { makeCavies } from './cavy.js';

const W = 1920, H = 1080, SS = 2;
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
canvas.style.cssText = 'width:1920px;height:1080px';
const scene = new THREE.Scene(); scene.background = new THREE.Color(C.ground);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3;
const sun = new THREE.DirectionalLight('#fffaf3', 2.05); sun.position.set(-8, 16, 10); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 5; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7 });
scene.add(sun, new THREE.HemisphereLight('#ffffff', '#dcdcd6', 0.8));
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat(C.ground, { roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const Q = new URLSearchParams(location.search);
const camera = new THREE.PerspectiveCamera(22, W / H, 1, 200);
const el = Number(Q.get('el') || 0.42);
if (Q.has('zoom')) {
  // close up, as near as the film ever gets: front on with open eyes, three-quarter with happy eyes
  const cast = makeCavies();
  [[0, -1.75, -Math.PI / 2, 'open'], [1, 0, -1.0, 'happy'], [2, 1.75, -Math.PI / 2 - 0.5, 'open']].forEach(([i, x, a, face]) => { const c = cast[i]; c.position.set(x, 0, 0); c.rotation.y = a; c.userData.setFace(face); scene.add(c); });
  camera.position.set(0, 0.55 + 8.2 * Math.sin(0.3), 8.2 * Math.cos(0.3)); camera.lookAt(0, 0.55, 0);
} else {
  const rows = [[-Math.PI / 2, 'open'], [-0.75, 'open'], [-0.1, 'happy'], [-2.5, 'happy']];
  rows.forEach(([a, face], row) => makeCavies().forEach((c, i) => {
    c.position.set((i - 1) * 2.0 + (row % 2 ? 6.4 : 0) - 3.2, 0, row < 2 ? -1.3 : 1.5); c.rotation.y = a; c.userData.setFace(face); scene.add(c);
  }));
  camera.position.set(0, 0.4 + 21 * Math.sin(el), 21 * Math.cos(el)); camera.lookAt(0, 0.4, 0);
}
const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
composer.setSize(W, H, false);
composer.addPass(new RenderPass(scene, camera));
const ao = new N8AOPostPass(scene, camera, W * SS, H * SS);
ao.configuration.aoRadius = 0.9; ao.configuration.distanceFalloff = 1.0; ao.configuration.intensity = 2.2; ao.configuration.color = new THREE.Color('#3b2028');
composer.addPass(ao);
composer.addPass(new EffectPass(camera, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL })));
composer.addPass(new EffectPass(camera, new SMAAEffect()));
window.film = { ready: true, duration: 1, fps: 30, render: () => composer.render(1 / 30) };
window.film.render();
