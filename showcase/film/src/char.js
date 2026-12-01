// Character check: the three cavies from four sides, large.
//   node render.mjs --page char.html --stills 0
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { C, mat } from './kit.js';
import { makeCavies } from './cavy.js';

const W = 1920, H = 1080;
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(2); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping;
canvas.style.cssText = 'width:1920px;height:1080px';
const scene = new THREE.Scene(); scene.background = new THREE.Color(C.ground);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3;
const sun = new THREE.DirectionalLight('#fffaf3', 2.05); sun.position.set(-8, 16, 10); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 5; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7 });
scene.add(sun, new THREE.HemisphereLight('#ffffff', '#dcdcd6', 0.8));
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat(C.ground, { roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const angles = [-Math.PI / 2, -0.75, -0.1, -2.5];
angles.forEach((a, row) => makeCavies().forEach((c, i) => { c.position.set((i - 1) * 2.0 + (row % 2 ? 6.4 : 0) - 3.2, 0, row < 2 ? -1.3 : 1.5); c.rotation.y = a; scene.add(c); }));
const camera = new THREE.PerspectiveCamera(22, W / H, 1, 200);
const el = Number(new URLSearchParams(location.search).get('el') || 0.42);
camera.position.set(0, 0.4 + 21 * Math.sin(el), 21 * Math.cos(el)); camera.lookAt(0, 0.4, 0);
window.film = { ready: true, duration: 1, fps: 30, render: () => renderer.render(scene, camera) };
window.film.render();
