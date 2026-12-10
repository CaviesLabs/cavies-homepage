// Passes for putting the Blender characters into the film (passes.mjs drives them, blender/ renders the characters).
//   film.pass(t, 'film')     the frame as the film draws it (the clay stand-ins in, so the animatic can be rendered)
//   film.pass(t, 'clean')    r9: the film's frame without the captions (the animatic's new shots, laid under assemble.py's overlay)
//   film.pass(t, 'plate')    the set without the characters' colour, with their shadows; captions hidden
//   film.pass(t, 'overlay')  the captions alone on a clear background (the canvas is hidden)
//   film.pass(t, 'depth')    camera-space depth of the set without characters, at the render's size (SS times 1920x1080)
//   film.pass(t, 'mask')     the characters alone as flat colour (1920x1080): cavies 0, 1, 2 red, green, blue; the owner
//                            yellow, the partner magenta, the child cyan, the puppy orange, the pressing paw violet (MASK)
//   film.pass(t, 'held')     the held vessels (mugs and bowls: userData.vessel) white where the plate shows them, the rest
//                            of the set black, the characters left out (1920x1080, read as the mask is)
//   film.read()              the last depth or mask pass as base64 (rows bottom up, as WebGL reads them)
//   film.state()             the camera, the light, and every cavy's and family member's place and state for the posed frame
// The characters are the helpers (cavies) and, since sets r1 (2 Dec 2026), the family's stand-ins (family.js): the
// owner, the partner, the child, the puppy and the owner's pressing paw. What they hold or wear apart from the
// scarf, the glasses and the bow is a three.js prop and stays in the plate and the depth.
// Depth: each pixel holds the view-space distance along the camera axis (three.js -viewZ, the same as
// Blender's Z pass) as the four bytes of a float32, little endian. Lossless. Pixels with no prop are NaN
// (bytes ff ff ff ff). Floors (the ground, and anything flagged userData.floor: the home floor and rug, the grass
// and the path) are left out on purpose: a floor can never be in front of a character.
import * as THREE from 'three';
import { BODY, PUP } from './family.js';

export const MASK = { cavy0: '#ff0000', cavy1: '#00ff00', cavy2: '#0000ff', owner: '#ffff00', partner: '#ff00ff', child: '#00ffff', pup: '#ff8000', paw: '#8000ff', rep: '#80ff80' };   // rep: the story cut's Cavies rep (round 3)

const DEPTH_VS = `varying float vZ;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`;
const DEPTH_FS = `varying float vZ;
layout(location = 0) out highp vec4 depthOut;
void main() {
  uint b = floatBitsToUint(vZ);
  depthOut = vec4(float(b & 255u), float((b >> 8u) & 255u), float((b >> 16u) & 255u), float(b >> 24u)) / 255.0;
}`;
const r4 = (x) => Math.round(x * 1e4) / 1e4;
const arr = (v) => v.toArray().map(r4);
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export function makePasses({ renderer, scene, camera, composer, cavies, family = {}, ground, sun, hemi, env, getLight, getCam, W, H, SS, FPS, pose, info }) {
  const css = document.createElement('style');
  css.textContent = `html.pass-overlay, html.pass-overlay body, html.pass-overlay #stage { background: transparent !important; }
    html.pass-overlay #gl { visibility: hidden; } html.pass-plate #overlay { opacity: 0 !important; }`;
  document.head.appendChild(css);
  const root = document.documentElement;
  const depthMat = new THREE.ShaderMaterial({ vertexShader: DEPTH_VS, fragmentShader: DEPTH_FS, glslVersion: THREE.GLSL3, side: THREE.DoubleSide });
  // the mask is read back unencoded, so the colour is set as linear: the bytes read are the hex's bytes (0x80 stays 128)
  const maskMat = (c) => { const n = parseInt(c.slice(1), 16); return new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, THREE.LinearSRGBColorSpace), side: THREE.DoubleSide }); };
  const cavyMasks = [MASK.cavy0, MASK.cavy1, MASK.cavy2].map(maskMat);
  const famMasks = Object.fromEntries(Object.keys(family).map((r) => [r, maskMat(MASK[r])]));
  const heldWhite = maskMat('#ffffff'), heldBlack = maskMat('#000000');
  const inVessel = (m) => { for (let p = m; p; p = p.parent) if (p.userData.vessel) return true; return false; };
  const rtDepth = new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
  const rtMask = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
  let last = null;

  const meshesOf = (o) => { const l = []; o.traverse((m) => { if (m.isMesh) l.push(m); }); return l; };
  const cavyMeshes = cavies.map(meshesOf);
  const famObjs = Object.entries(family).flatMap(([role, list]) => list.map((o) => ({ role, o })));
  const famMeshes = famObjs.map(({ role, o }) => ({ role, list: meshesOf(o) }));
  const isCavy = new Set(cavyMeshes.flat()), isFam = new Set(famMeshes.flatMap((f) => f.list));
  const isShell = (m) => m.userData.noCast && m.material && m.material.customProgramCacheKey && m.material.customProgramCacheKey() === 'cavy-pile';
  const isFloor = (m) => m === ground || m.userData.floor;

  // Run fn with some objects changed, then put everything back.
  function withChanges(changes, fn) {
    const saved = changes.map(([o, k, v]) => { const old = o[k]; o[k] = v; return [o, k, old]; });
    try { return fn(); } finally { for (const [o, k, old] of saved.reverse()) o[k] = old; }
  }
  function toTarget(rt, extra) {
    const prev = { bg: scene.background, auto: renderer.shadowMap.autoUpdate, clear: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha() };
    scene.background = null; renderer.shadowMap.autoUpdate = false;
    try {
      withChanges(extra, () => {
        renderer.setRenderTarget(rt); renderer.setClearColor(rt === rtDepth ? 0xffffff : 0x000000, 1); renderer.clear(); renderer.render(scene, camera);
      });
      const buf = new Uint8Array(rt.width * rt.height * 4);
      renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, buf);
      last = { buf, width: rt.width, height: rt.height };
    } finally {
      renderer.setRenderTarget(null); scene.background = prev.bg; renderer.shadowMap.autoUpdate = prev.auto; renderer.setClearColor(prev.clear, prev.alpha);
    }
  }
  const matsOf = (m) => (Array.isArray(m.material) ? m.material : [m.material]);

  // sprites (the steam over the home pot, story cut) draw no depth and are no prop: the scene's override material drew
  // them as solid squares in the depth pass, and the fur was cut in squares behind them (the split, 5 Dec 2026)
  const spritesOff = () => { const ch = []; scene.traverse((m) => { if (m.isSprite) ch.push([m, 'visible', false]); }); return ch; };
  function render(t, mode = 'film') {
    root.classList.toggle('pass-overlay', mode === 'overlay');
    root.classList.toggle('pass-plate', mode === 'plate' || mode === 'depth' || mode === 'mask' || mode === 'held' || mode === 'clean');
    pose(t);
    scene.updateMatrixWorld(true);
    if (mode === 'film' || mode === 'clean') { composer.render(1 / FPS); return; }
    if (mode === 'overlay') return;
    if (mode === 'plate') {
      // the characters still cast their shadows, but draw no colour and no depth (so no ambient occlusion either)
      const ch = [];
      for (const m of [...isCavy, ...isFam]) {
        if (isShell(m)) { ch.push([m, 'visible', false]); continue; }
        for (const mt of matsOf(m)) ch.push([mt, 'colorWrite', false], [mt, 'depthWrite', false]);
      }
      withChanges(ch, () => composer.render(1 / FPS));
      return;
    }
    if (mode === 'depth') {
      const ch = [[scene, 'overrideMaterial', depthMat]];
      for (const c of cavies) ch.push([c, 'visible', false]);
      for (const { o } of famObjs) ch.push([o, 'visible', false]);
      scene.traverse((m) => {
        if (!m.isMesh || isCavy.has(m) || isFam.has(m)) return;
        if (isFloor(m) || matsOf(m).some((mt) => mt.depthWrite === false || mt.colorWrite === false || (mt.transparent && mt.opacity < 0.5))) ch.push([m, 'visible', false]);
      });
      toTarget(rtDepth, [...ch, ...spritesOff()]);
      return;
    }
    if (mode === 'mask') {
      const ch = [];
      scene.traverse((m) => { if (m.isMesh && !isCavy.has(m) && !isFam.has(m)) ch.push([m, 'visible', false]); });
      cavyMeshes.forEach((list, i) => list.forEach((m) => { ch.push(isShell(m) ? [m, 'visible', false] : [m, 'material', cavyMasks[i]]); }));
      famMeshes.forEach(({ role, list }) => list.forEach((m) => ch.push([m, 'material', famMasks[role]])));
      toTarget(rtMask, [...ch, ...spritesOff()]);
      return;
    }
    if (mode === 'held') {
      const ch = [];
      scene.traverse((m) => {
        if (!m.isMesh) return;
        if (isCavy.has(m) || isFam.has(m) || isFloor(m)) ch.push([m, 'visible', false]);
        else if (matsOf(m).some((mt) => mt.depthWrite === false || mt.colorWrite === false || (mt.transparent && mt.opacity < 0.5))) ch.push([m, 'visible', false]);
        else ch.push([m, 'material', inVessel(m) ? heldWhite : heldBlack]);
      });
      toTarget(rtMask, [...ch, ...spritesOff()]);
      return;
    }
    throw new Error('unknown pass ' + mode);
  }

  async function read() {
    if (!last) return null;
    const url = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(new Blob([last.buf])); });
    return { width: last.width, height: last.height, data: url.slice(url.indexOf(',') + 1) };
  }

  // ---- the family's state (README.md, "The family's state") ----
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  function figureState(role, o) {
    const u = o.userData, p = u.pose, heading = o.rotation.y;
    const place = o.getWorldPosition(new THREE.Vector3());
    let look = null;
    if (p.look) {
      const eye = u.body.localToWorld(v.set(BODY.eye[0], BODY.eye[1], 0)).clone(), d = p.look.clone().sub(eye);
      look = { at: arr(p.look), yaw: r4(wrap(Math.atan2(-d.z, d.x) - heading)), pitch: r4(Math.atan2(d.y, Math.hypot(d.x, d.z))) };
    }
    return {
      role, visible: true, scale: u.sc, place: arr(place), heading: r4(heading), lean: r4(p.lean), leanSide: r4(p.leanSide || 0), hop: r4(p.hop), squash: r4(p.squash), seated: p.seated,
      matrixWorld: o.matrixWorld.elements.map(r4), body: u.body.matrixWorld.elements.map(r4),
      look, face: p.face, blink: p.blink, ears: r4(p.ears || 0), ...(p.faceCam ? { faceCam: r4(p.faceCam) } : {}), ...(p.faceAway ? { faceAway: 1 } : {}), ...(p.feet ? { feet: p.feet } : {}),
      hands: u.arms.map((a, i) => ({ side: i ? 'right' : 'left', at: arr(a.world), body: arr(a.at), holds: p.holds[i] || null, wave: r4((p.waves && p.waves[i]) || 0) })),
    };
  }
  const rigState = (r) => ({ pitch: r4(r.pitch), legs: Object.fromEntries(Object.entries(r.legs).map(([k, x]) => [k, r4(x)])), spread: Object.fromEntries(Object.entries(r.spread).map(([k, x]) => [k, r4(x)])),
    head: r.head.map(r4), ears: r.ears.map(r4), tail: r.tail.map(r4), lift: r.lift === null ? null : r4(r.lift), stretch: r4(r.stretch), mouth: r.mouth, eyes: r.eyes });
  function pupState(o) {
    const u = o.userData, p = u.pose;
    return {
      role: 'pup', visible: true, scale: PUP, place: arr(o.getWorldPosition(v)), heading: r4(o.rotation.y),
      matrixWorld: o.matrixWorld.elements.map(r4), body: u.rig.matrixWorld.elements.map(r4),
      sit: r4(p.sit), run: r4(p.run), runPhase: p.runPhase === null ? null : r4(p.runPhase), wag: r4(p.wag), wagPhase: r4(p.wagPhase),
      look: p.look.map(r4), holds: p.holds || null, mouth: arr(u.mouthW), ball: arr(u.ballW),
      // sets r2: the pose as family_lib's Puppy().pose() takes it (degrees; lift null: resting on the floor); look and the
      // tail's wag are already in head and tail
      pose: p.preset, rig: rigState(p.rig),
    };
  }
  function pawState(o) {
    const p = o.userData.pose; const at = o.getWorldPosition(new THREE.Vector3());
    return {
      role: 'paw', visible: true, hand: 'right', size: r4(p.size), at: arr(at), dir: arr(p.dir), press: r4(p.press), fore: r4(p.fore),
      elbow: arr(at.clone().addScaledVector(p.dir, p.fore * 1.2 * p.size)), matrixWorld: o.matrixWorld.elements.map(r4),
    };
  }
  function familyState() {
    const out = {};
    for (const [role, list] of Object.entries(family)) {
      const o = list.find((x) => shown(x) && x.userData.pose);
      out[role] = !o ? { role, visible: false } : role === 'pup' ? pupState(o) : role === 'paw' ? pawState(o) : figureState(role, o);
    }
    return out;
  }
  // render group 3: the props the family hold that are on screen (day.js userData.prop: kind, holder, size), each with
  // its world matrix. family_film.py keeps the fur clear of a held drawing with them.
  function propState() {
    const out = [];
    scene.traverse((o) => {
      const p = o.userData.prop; if (!p || !shown(o)) return;
      out.push({ kind: p.kind, holder: p.holder, size: p.size, matrixWorld: o.matrixWorld.elements.map(r4) });
    });
    return out;
  }
  function lightState() {
    const L = getLight(); const hex = (c) => '#' + c.getHexString();
    const d = new THREE.Vector3(...L.dir).normalize();
    return {
      set: L.set, night: r4(L.night),
      sun: { dir: arr(d), color: hex(sun.color), intensity: r4(sun.intensity) },
      ambient: { sky: hex(hemi.color), ground: hex(hemi.groundColor), intensity: r4(hemi.intensity), environment: r4(env()) },
      // a lamp marked `scaled` already has its on amount in its intensity (the office desk lamp of the story cut, which
      // fades); a spot (the story cut's window light) also gives where it points, its half angle and its penumbra
      lamps: L.lamps.map((l) => ({ name: l.name, set: l.set, on: r4(l.on()), at: arr(l.light.getWorldPosition(v)), color: hex(l.light.color), intensity: r4(l.light.intensity), distance: l.light.distance, decay: l.light.decay,
        ...(l.scaled ? { scaled: true } : {}), ...(l.shade && l.shade() ? { shade: l.shade() } : {}),
        ...(l.light.isSpotLight ? { spot: { target: arr(l.light.target.getWorldPosition(new THREE.Vector3())), angle: r4(l.light.angle), penumbra: r4(l.light.penumbra), ...(l.fill ? { fill: l.fill } : {}) } } : {}) })),
    };
  }

  function state() {
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    const p = info();
    const hex = (c) => '#' + c.getHexString();
    return {
      t: p.t, frame: Math.round(p.t * FPS), shot: p.shot, view: p.view, width: W, height: H, ...(p.split ? { split: p.split } : {}),
      camera: { matrixWorld: [...camera.matrixWorld.elements], fov: camera.fov, aspect: camera.aspect, near: camera.near, far: camera.far, rig: getCam() },
      sun: { position: sun.position.toArray(), target: sun.target.position.toArray(), color: hex(sun.color), intensity: sun.intensity },
      hemi: { sky: hex(hemi.color), ground: hex(hemi.groundColor), intensity: hemi.intensity },
      light: lightState(),
      cavies: cavies.map((o, i) => ({
        index: i, visible: o.visible, matrixWorld: [...o.matrixWorld.elements], body: [...o.userData.b.matrix.elements],
        coat: o.userData.coat, ...(o.visible ? o.userData.state : {}),
      })),
      family: familyState(),
      props: propState(),
    };
  }
  return { render, read, state };
}
