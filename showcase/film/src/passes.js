// Passes for putting the Blender cavies into the film (passes.mjs drives them, blender/ renders the cavies).
//   film.pass(t, 'film')     the frame as the film draws it
//   film.pass(t, 'plate')    the set without the cavies' colour, with their shadows; captions hidden
//   film.pass(t, 'overlay')  the captions alone on a clear background (the canvas is hidden)
//   film.pass(t, 'depth')    camera-space depth of the set without cavies, at the render's size (SS times 1920x1080)
//   film.pass(t, 'mask')     the browser cavies alone as flat colour: red, green, blue for cavies 0, 1, 2 (1920x1080)
//   film.read()              the last depth or mask pass as base64 (rows bottom up, as WebGL reads them)
//   film.state()             the camera, the sun and every cavy's place and state for the posed frame
// Depth: each pixel holds the view-space distance along the camera axis (three.js -viewZ, the same as
// Blender's Z pass) as the four bytes of a float32, little endian. Lossless. Pixels with no prop are NaN
// (bytes ff ff ff ff). The floor is left out on purpose: it can never be in front of a cavy.
import * as THREE from 'three';

const DEPTH_VS = `varying float vZ;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`;
const DEPTH_FS = `varying float vZ;
layout(location = 0) out highp vec4 depthOut;
void main() {
  uint b = floatBitsToUint(vZ);
  depthOut = vec4(float(b & 255u), float((b >> 8u) & 255u), float((b >> 16u) & 255u), float(b >> 24u)) / 255.0;
}`;

export function makePasses({ renderer, scene, camera, composer, cavies, ground, sun, hemi, getCam, W, H, SS, FPS, pose, info }) {
  const css = document.createElement('style');
  css.textContent = `html.pass-overlay, html.pass-overlay body, html.pass-overlay #stage { background: transparent !important; }
    html.pass-overlay #gl { visibility: hidden; } html.pass-plate #overlay { opacity: 0 !important; }`;
  document.head.appendChild(css);
  const root = document.documentElement;
  const depthMat = new THREE.ShaderMaterial({ vertexShader: DEPTH_VS, fragmentShader: DEPTH_FS, glslVersion: THREE.GLSL3, side: THREE.DoubleSide });
  const maskMats = ['#ff0000', '#00ff00', '#0000ff'].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  const rtDepth = new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
  const rtMask = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
  let last = null;

  const cavyMeshes = cavies.map((c) => { const l = []; c.traverse((m) => { if (m.isMesh) l.push(m); }); return l; });
  const isCavy = new Set(cavyMeshes.flat());
  const isShell = (m) => m.userData.noCast && m.material && m.material.customProgramCacheKey && m.material.customProgramCacheKey() === 'cavy-pile';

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

  function render(t, mode = 'film') {
    root.classList.toggle('pass-overlay', mode === 'overlay');
    root.classList.toggle('pass-plate', mode === 'plate' || mode === 'depth' || mode === 'mask');
    pose(t);
    scene.updateMatrixWorld(true);
    if (mode === 'film') { composer.render(1 / FPS); return; }
    if (mode === 'overlay') return;
    if (mode === 'plate') {
      // the cavies still cast their shadows, but draw no colour and no depth (so no ambient occlusion either)
      const ch = [];
      for (const m of isCavy) {
        if (isShell(m)) { ch.push([m, 'visible', false]); continue; }
        for (const mt of matsOf(m)) ch.push([mt, 'colorWrite', false], [mt, 'depthWrite', false]);
      }
      withChanges(ch, () => composer.render(1 / FPS));
      return;
    }
    if (mode === 'depth') {
      const ch = [[scene, 'overrideMaterial', depthMat], [ground, 'visible', false]];
      for (const c of cavies) ch.push([c, 'visible', false]);
      scene.traverse((m) => {
        if (!m.isMesh || isCavy.has(m)) return;
        if (matsOf(m).some((mt) => mt.depthWrite === false || mt.colorWrite === false || (mt.transparent && mt.opacity < 0.5))) ch.push([m, 'visible', false]);
      });
      toTarget(rtDepth, ch);
      return;
    }
    if (mode === 'mask') {
      const ch = [];
      for (const o of scene.children) if (!cavies.includes(o) && !o.isLight) ch.push([o, 'visible', false]);
      cavyMeshes.forEach((list, i) => list.forEach((m) => { ch.push(isShell(m) ? [m, 'visible', false] : [m, 'material', maskMats[i]]); }));
      toTarget(rtMask, ch);
      return;
    }
    throw new Error('unknown pass ' + mode);
  }

  async function read() {
    if (!last) return null;
    const url = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(new Blob([last.buf])); });
    return { width: last.width, height: last.height, data: url.slice(url.indexOf(',') + 1) };
  }

  function state() {
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    const p = info();
    const hex = (c) => '#' + c.getHexString();
    return {
      t: p.t, frame: Math.round(p.t * FPS), shot: p.shot, view: p.view, width: W, height: H,
      camera: { matrixWorld: [...camera.matrixWorld.elements], fov: camera.fov, aspect: camera.aspect, near: camera.near, far: camera.far, rig: getCam() },
      sun: { position: sun.position.toArray(), target: sun.target.position.toArray(), color: hex(sun.color), intensity: sun.intensity },
      hemi: { sky: hex(hemi.color), ground: hex(hemi.groundColor), intensity: hemi.intensity },
      cavies: cavies.map((o, i) => ({
        index: i, visible: o.visible, matrixWorld: [...o.matrixWorld.elements], body: [...o.userData.b.matrix.elements],
        coat: o.userData.coat, ...(o.visible ? o.userData.state : {}),
      })),
    };
  }
  return { render, read, state };
}
