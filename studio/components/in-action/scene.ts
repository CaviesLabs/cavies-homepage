// The /in-action scene: "A marked-up drawing becomes a report".
// Everything is a function of one number, p, from 0 (the opening card) to 6 (the end card).
// Moving from k - 1 to k plays step k; going back plays it in reverse. The visitor's
// approvals are the only other state. See docs/in-action.md for how a scene is built.
import * as THREE from "three";
import { openings } from "@/lib/in-action";
import { C, E, canvasTex, clamp, lerp, mat, paper, seg, tw, type CanvasTexture } from "./kit";
import {
  CARD_PX,
  EXPORT_PX,
  PAGE_PX,
  PLATE_PX,
  RECORD_PX,
  REGISTER_PX,
  SHEET_PX,
  drawCard,
  drawCover,
  drawExport,
  drawMarkups,
  drawPlate,
  drawRecord,
  drawRegister,
  drawSheet,
  drawTablePage,
  exportRowCount,
  markupRects,
  openingRects,
  recordLines,
  type CardState,
} from "./textures";

export const STOPS = 7; // opening, in, read, check, approve, out, end
/** Seconds to play each step forward (index = the step entered). */
const DURATION = [0, 3.2, 2.6, 3.4, 1.6, 4.2, 1.4];

export type Rect = { x: number; y: number; w: number; h: number };
export type SceneHandle = {
  go: (target: number) => void;
  position: () => number;
  setApprovals: (a: boolean[]) => void;
  setPointer: (x: number, y: number) => void;
  frame: (dt: number, time: number) => void;
  cardRect: (i: number, out: Rect) => boolean;
  resize: () => void;
  dispose: () => void;
};

type Pose = { x: number; y: number; z: number; rz: number; s: number };
const P = (x: number, y: number, z = 0, rz = 0, s = 1): Pose => ({ x, y, z, rz, s });
const mix = (a: Pose, b: Pose, k: number): Pose => ({
  x: lerp(a.x, b.x, k),
  y: lerp(a.y, b.y, k),
  z: lerp(a.z, b.z, k),
  rz: lerp(a.rz, b.rz, k),
  s: lerp(a.s, b.s, k),
});
const lift = (a: Pose, dy: number, dz: number, drz = 0.18): Pose => ({
  ...a,
  y: a.y + dy,
  z: a.z + dz,
  rz: a.rz + drz,
});
const apply = (o: THREE.Object3D, p: Pose) => {
  o.position.set(p.x, p.y, p.z);
  o.rotation.set(0, 0, p.rz);
  o.scale.setScalar(p.s);
};

// Sizes in scene units.
const SW = 4;
const SH = SW / (SHEET_PX.w / SHEET_PX.h);
const CW = 1.5;
const CH = CW / (CARD_PX.w / CARD_PX.h);
const XW = 2.4;
const XH = XW / (EXPORT_PX.w / EXPORT_PX.h);
const PW = 1.6;
const PH = PW / (PAGE_PX.w / PAGE_PX.h);
const RW = 2.2;
const RH = RW / (REGISTER_PX.w / REGISTER_PX.h);
const DW = 1.5;
const DH = DW / (RECORD_PX.w / RECORD_PX.h);
const LW = 2.4;
const LH = LW / (PLATE_PX.w / PLATE_PX.h);

type Shot = { cx: number; cy: number; w: number; h: number; fz: number; ap: number; dim: number };

/** Where everything sits, for a wide stage and for a tall one. */
function layout(tall: boolean) {
  if (!tall)
    return {
      sheet: [P(-0.9, 0.4, 0, 0.1), P(-1.35, 0.05, 0, 0.02), P(-0.25, 0.9, -0.3, 0.015), P(-6.5, 2.6, -0.3, 0.12)],
      exp: [P(6.8, -0.3, 0, -0.1), P(2.5, -0.1, 0.02, -0.03), P(4.3, 1.3, 0.02, -0.08), P(6.5, 2.2, 0, -0.1)],
      row: (i: number) => P(-2.55 + i * 1.7, -0.5, 1.0),
      plate: P(0, 1.3, 0.8, -0.01),
      cover: P(-3.15, 0.3, 0.25, 0.06),
      table: P(-2.05, -0.12, 0.32, -0.025),
      register: P(0.45, 0.2, 0.28, 0.02, 1),
      record: P(2.65, -0.05, 0.3, -0.03),
      aside: P(4.15, -0.75, 0.3, 0.08, 0.62),
      shots: [
        { cx: -1.0, cy: 0.3, w: 9.5, h: 5.2, fz: 2.4, ap: 0.05, dim: 0.5 },
        { cx: 0.55, cy: -0.05, w: 8.3, h: 3.3, fz: 0.02, ap: 0.024, dim: 1 },
        { cx: 0, cy: -0.4, w: 7.1, h: 2.6, fz: 1.0, ap: 0.06, dim: 1 },
        { cx: 0, cy: -0.45, w: 6.95, h: 2.6, fz: 1.0, ap: 0.06, dim: 1 },
        { cx: 0, cy: -0.12, w: 6.95, h: 3.45, fz: 1.0, ap: 0.06, dim: 1 },
        { cx: 0.4, cy: -0.05, w: 9.1, h: 2.9, fz: 0.3, ap: 0.04, dim: 1 },
        { cx: 0.55, cy: -0.1, w: 11, h: 6, fz: 2.6, ap: 0.05, dim: 0.42 },
      ] as Shot[],
    };
  return {
    sheet: [P(0.2, 1.4, 0, 0.12), P(0, 1.3, 0, 0.01), P(0, 2.5, -0.3, 0.012), P(0.4, 6.5, -0.3, 0.1)],
    exp: [P(0, -5.5, 0, -0.08), P(0, -1.55, 0.02, -0.015), P(2.7, 3.6, 0.02, -0.1), P(3.6, 5.2, 0, -0.1)],
    row: (i: number) => P(i % 2 ? 0.84 : -0.84, i < 2 ? 1.22 : -1.42, 1.0, 0, 0.95),
    plate: P(0, 2.85, 0.8, -0.01, 0.95),
    cover: P(-0.35, 1.45, 0.25, 0.04, 0.95),
    table: P(0.32, 1.25, 0.32, -0.025, 0.95),
    register: P(-0.5, -1.1, 0.28, 0.02, 0.86),
    record: P(0.95, -1.4, 0.32, -0.03, 0.78),
    aside: P(-1.05, -2.75, 0.3, 0.08, 0.5),
    shots: [
      { cx: 0.1, cy: 1.0, w: 5.8, h: 8.5, fz: 2.4, ap: 0.05, dim: 0.5 },
      { cx: 0, cy: -0.1, w: 4.35, h: 6.2, fz: 0.02, ap: 0.024, dim: 1 },
      { cx: 0, cy: -0.1, w: 3.75, h: 5.0, fz: 1.0, ap: 0.06, dim: 1 },
      { cx: 0, cy: -0.1, w: 3.72, h: 5.0, fz: 1.0, ap: 0.06, dim: 1 },
      { cx: 0, cy: 0.25, w: 3.72, h: 5.9, fz: 1.0, ap: 0.06, dim: 1 },
      { cx: 0.05, cy: -0.4, w: 4.2, h: 6.0, fz: 0.3, ap: 0.04, dim: 1 },
      { cx: 0.05, cy: -0.4, w: 6.2, h: 10, fz: 2.6, ap: 0.05, dim: 0.42 },
    ] as Shot[],
  };
}

const POST_VS = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Shallow focus (a gather blur sized by each pixel's distance from the focus plane),
// a vignette, the end-card dim, the output transfer and a little grain.
const POST_FS = /* glsl */ `
precision highp float;
#include <packing>
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 resolution;
uniform float cameraNear;
uniform float cameraFar;
uniform float focus;
uniform float aperture;
uniform float maxBlur;
uniform float dim;
uniform float time;
uniform float grain;
varying vec2 vUv;
float viewZ(vec2 uv) {
  return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, cameraNear, cameraFar);
}
float cocAt(float z) { return clamp(abs(z - focus) / z * aperture, 0.0, maxBlur); }
void main() {
  float coc = cocAt(viewZ(vUv));
  vec3 col = texture2D(tColor, vUv).rgb;
  if (coc * resolution.y > 0.75) {
    vec2 aspect = vec2(resolution.y / resolution.x, 1.0);
    vec3 acc = col;
    float wsum = 1.0;
    for (int i = 0; i < 14; i++) {
      float fi = float(i);
      float r = sqrt((fi + 0.5) / 14.0);
      float a = fi * 2.39996;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * r * coc * aspect;
      float sc = cocAt(viewZ(uv));
      // a sharp neighbour does not bleed into the blur behind it
      float w = smoothstep(0.0, coc, sc + coc * 0.15);
      acc += texture2D(tColor, uv).rgb * w;
      wsum += w;
    }
    col = acc / wsum;
  }
  vec2 q = vUv - 0.5;
  q.x *= resolution.x / resolution.y;
  col *= mix(1.0, 0.52, smoothstep(0.35, 1.15, length(q)));
  col *= dim;
  vec4 outC = linearToOutputTexel(vec4(col, 1.0));
  vec2 g = gl_FragCoord.xy + fract(time * 7.13) * vec2(193.7, 71.3);
  float n = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  outC.rgb += n * grain;
  gl_FragColor = vec4(outC.rgb, 1.0);
}`;

export function createScene(host: HTMLElement, onLost: () => void): SceneHandle {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  const lost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", lost);

  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const maxDpr = Math.min(window.devicePixelRatio || 1, 2);
  let dpr = maxDpr;

  const scene = new THREE.Scene();
  const bg = new THREE.Color("#1a1214");
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 10, 30);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 80);

  // The desk: everything sits on a plane tilted back from the viewer.
  const desk = new THREE.Group();
  desk.rotation.x = -0.42;
  scene.add(desk);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat("#2c1f23", { roughness: 1 }));
  ground.position.z = -0.03;
  ground.receiveShadow = true;
  desk.add(ground);

  // Warm key light that follows the shot, and a cool dim fill.
  const key = new THREE.SpotLight("#ffd9ad", 3.1, 0, 0.62, 0.85, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 30;
  scene.add(key, key.target);
  const fill = new THREE.HemisphereLight("#e6d6da", "#1a1214", 0.55);
  scene.add(fill);

  const tex = (w: number, h: number, d: Parameters<typeof canvasTex>[2]) => canvasTex(w, h, d, aniso);

  // The sheet and its markups.
  const sheetTex = tex(SHEET_PX.w, SHEET_PX.h, drawSheet);
  const marksTex = tex(SHEET_PX.w, SHEET_PX.h, drawMarkups);
  const sheet = paper(SW, SH, sheetTex, { d: 0.015, r: 0.03 });
  desk.add(sheet.group);
  const markups = markupRects.map((r) => {
    const g = new THREE.PlaneGeometry((r.w / SHEET_PX.w) * SW, (r.h / SHEET_PX.h) * SH);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (r.x + uv.getX(i) * r.w) / SHEET_PX.w,
        1 - (r.y + (1 - uv.getY(i)) * r.h) / SHEET_PX.h,
      );
    const m = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ map: marksTex, transparent: true, depthWrite: false, roughness: 0.9 }),
    );
    m.position.set(
      ((r.x + r.w / 2) / SHEET_PX.w - 0.5) * SW,
      (0.5 - (r.y + r.h / 2) / SHEET_PX.h) * SH,
      0.02,
    );
    m.renderOrder = 2;
    sheet.group.add(m);
    return m;
  });

  // The export.
  let expRows = -1;
  const expTex = tex(EXPORT_PX.w, EXPORT_PX.h, drawExport(0));
  const exp = paper(XW, XH, expTex, { d: 0.015, r: 0.03 });
  desk.add(exp.group);

  // The four cards.
  const cardStates: CardState[] = openings.map(() => ({ checks: 0, approved: false, review: false }));
  const drawnStates = openings.map(() => "");
  const cardTex = openings.map((_, i) =>
    tex(CARD_PX.w, CARD_PX.h, drawCard(i, sheetTex.canvas, marksTex.canvas, cardStates[i])),
  );
  const cards = openings.map((_, i) => {
    const c = paper(CW, CH, cardTex[i], { d: 0.03, r: 0.06 });
    desk.add(c.group);
    return c;
  });
  const approved = openings.map(() => false);
  const pop = openings.map(() => 0);

  // The reviewer's plate.
  const plate = paper(LW, LH, tex(PLATE_PX.w, PLATE_PX.h, drawPlate), { d: 0.04, r: 0.05, color: C.ink });
  desk.add(plate.group);

  // What comes out.
  const cover = paper(PW, PH, tex(PAGE_PX.w, PAGE_PX.h, drawCover));
  let tableRows = -1;
  const tableTex = tex(PAGE_PX.w, PAGE_PX.h, drawTablePage(0, sheetTex.canvas, marksTex.canvas));
  const table = paper(PW, PH, tableTex);
  let registerRows = -1;
  const registerTex = tex(REGISTER_PX.w, REGISTER_PX.h, drawRegister(0));
  const register = paper(RW, RH, registerTex);
  let recordN = -1;
  const recordTex = tex(RECORD_PX.w, RECORD_PX.h, drawRecord(0));
  const record = paper(DW, DH, recordTex);
  desk.add(cover.group, table.group, register.group, record.group);

  const textures: CanvasTexture[] = [sheetTex, marksTex, expTex, ...cardTex, tableTex, registerTex, recordTex];

  // Post: render to a target with depth, then one full-screen pass.
  const halfFloat =
    renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
    samples: maxDpr >= 2 ? 2 : 4,
    depthTexture: new THREE.DepthTexture(1, 1),
  });
  const post = new THREE.ShaderMaterial({
    vertexShader: POST_VS,
    fragmentShader: POST_FS,
    uniforms: {
      tColor: { value: target.texture },
      tDepth: { value: target.depthTexture },
      resolution: { value: new THREE.Vector2(1, 1) },
      cameraNear: { value: camera.near },
      cameraFar: { value: camera.far },
      focus: { value: 10 },
      aperture: { value: 0.03 },
      maxBlur: { value: 0.016 },
      dim: { value: 1 },
      time: { value: 0 },
      grain: { value: 0.035 },
    },
    depthTest: false,
    depthWrite: false,
  });
  const postScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
  quad.frustumCulled = false;
  postScene.add(quad);
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let width = 1;
  let height = 1;
  let tall = false;
  let L = layout(false);
  let p = 0;
  let goal = 0;
  let lastP = -1;
  let shadowDirty = true;
  const pointer = new THREE.Vector2();
  const pointerSmooth = new THREE.Vector2();

  const resize = () => {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    target.setSize(w, h);
    post.uniforms.resolution.value.set(w, h);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    tall = width / height < 0.9;
    L = layout(tall);
    shadowDirty = true;
  };
  resize();

  // ---------- helpers ----------
  const sheetLocal = (px: number, py: number) => ({
    x: (px / SHEET_PX.w - 0.5) * SW,
    y: (0.5 - py / SHEET_PX.h) * SH,
  });
  const onSheet = (s: Pose, lx: number, ly: number, z: number): Pose => {
    const c = Math.cos(s.rz);
    const n = Math.sin(s.rz);
    return P(s.x + lx * c - ly * n, s.y + lx * n + ly * c, s.z + z, s.rz);
  };
  const chain = (poses: Pose[], ks: number[]) => {
    let out = poses[0];
    ks.forEach((k, i) => (out = mix(out, poses[i + 1], k)));
    return out;
  };
  const show = (o: THREE.Object3D, k: number, from: Pose, to: Pose) => {
    o.visible = k > 0.001;
    if (o.visible) apply(o, mix(from, to, E.out(k)));
  };

  const deskNormal = new THREE.Vector3();
  const v = new THREE.Vector3();
  const look = new THREE.Vector3();
  const focusPoint = new THREE.Vector3();

  const shotAt = (q: number): Shot => {
    const a = Math.floor(clamp(q, 0, STOPS - 1));
    const b = Math.min(STOPS - 1, a + 1);
    const k = E.io(q - a);
    const A = L.shots[a];
    const B = L.shots[b];
    return {
      cx: lerp(A.cx, B.cx, k),
      cy: lerp(A.cy, B.cy, k),
      w: lerp(A.w, B.w, k),
      h: lerp(A.h, B.h, k),
      fz: lerp(A.fz, B.fz, k),
      ap: lerp(A.ap, B.ap, k),
      dim: lerp(A.dim, B.dim, k),
    };
  };

  const placeCamera = (time: number) => {
    const s = shotAt(p);
    // Fit the shot's rectangle inside the stage, leaving room for the line and the controls.
    const fov = THREE.MathUtils.degToRad(camera.fov);
    // room for the line above and the controls (and a message) below, in pixels
    const busy = p > 3.4 && p < 5.6 ? 60 : 0;
    const padTop = tall ? 130 : 150;
    const padBottom = (tall ? 140 : 130) + busy;
    const usable = clamp((height - padTop - padBottom) / height, 0.4, 0.9);
    const visH = Math.max(s.h / usable, s.w / camera.aspect / 0.94);
    const rise = ((padBottom - padTop) / 2 / height) * visH;
    const dist = visH / (2 * Math.tan(fov / 2)) / 0.96;
    pointerSmooth.lerp(pointer, 0.06);
    const yaw = Math.sin(time * 0.11) * 0.05 + pointerSmooth.x * 0.07;
    const pitch = 0.3 + Math.sin(time * 0.083 + 1.3) * 0.025 - pointerSmooth.y * 0.05;
    look.set(s.cx, s.cy - rise, 0);
    desk.localToWorld(look);
    // a view down the desk's normal, pitched further back and swung a little
    deskNormal.set(0, 0, 1).applyQuaternion(desk.quaternion);
    v.copy(deskNormal)
      .applyAxisAngle(new THREE.Vector3(1, 0, 0), -pitch)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    camera.position.copy(look).addScaledVector(v, dist);
    camera.lookAt(look);
    camera.near = Math.max(0.3, dist * 0.35);
    camera.far = dist * 3.2;
    camera.updateProjectionMatrix();
    const fog = scene.fog as THREE.Fog;
    fog.near = dist * 1.05;
    fog.far = dist * 2.6;
    focusPoint.set(s.cx, s.cy, s.fz);
    desk.localToWorld(focusPoint);
    const toFocus = focusPoint.sub(camera.position);
    camera.getWorldDirection(v);
    post.uniforms.focus.value = toFocus.dot(v);
    post.uniforms.cameraNear.value = camera.near;
    post.uniforms.cameraFar.value = camera.far;
    post.uniforms.aperture.value = s.ap * (tall ? 0.85 : 1);
    post.uniforms.dim.value = s.dim;
    // the key light hangs above and to the left of the shot
    key.target.position.copy(look);
    v.set(-0.35 * dist, 0.6 * dist, 0.55 * dist).applyQuaternion(desk.quaternion);
    key.position.copy(look).add(v);
    key.intensity = 3.1 * (0.6 + 0.4 * s.dim);
    key.shadow.camera.far = dist * 2.5;
  };

  const place = (dt: number) => {
    const sheetPose = chain(L.sheet, [tw(p, 0, 0.45), tw(p, 1, 1.5), tw(p, 4, 4.4)]);
    apply(sheet.group, sheetPose);
    markups.forEach((m, i) => {
      const k = seg(p, 0.35 + i * 0.12, 0.55 + i * 0.12);
      m.visible = k > 0.001;
      m.scale.setScalar(lerp(1.08, 1, E.out(k)));
      (m.material as THREE.MeshStandardMaterial).opacity = k;
    });
    exp.group.visible = p < 4.9;
    apply(exp.group, chain(L.exp, [tw(p, 0.25, 0.7), tw(p, 1, 1.45), tw(p, 4, 4.4)]));
    const rows = Math.floor(seg(p, 0.55, 0.98) * exportRowCount + 1e-4);
    if (rows !== expRows) {
      expRows = rows;
      expTex.redraw(drawExport(rows));
    }

    // cards
    const tablePose = L.table;
    let tableFilled = 0;
    openings.forEach((o, i) => {
      const card = cards[i].group;
      const r = openingRects[i];
      const at = sheetLocal(r.x + r.w / 2, r.y + r.h / 2);
      const start = onSheet(sheetPose, at.x, at.y, 0.04);
      start.s = ((r.w / SHEET_PX.w) * SW * 1.25) / CW;
      const kLift = tw(p, 1.1 + i * 0.12, 1.62 + i * 0.12);
      const row = L.row(i);
      let pose = mix(start, row, kLift);
      pose.z += Math.sin(kLift * Math.PI) * 0.55;
      card.visible = kLift > 0.001;
      // checks
      const checks = Math.floor(seg(p, 2.03 + i * 0.18, 2.33 + i * 0.18) * 4 + 1e-4);
      cardStates[i].checks = checks;
      cardStates[i].review = p >= 3.1;
      const stopped = o.height === null;
      if (stopped) {
        const k = tw(p, 2.85, 3.0);
        pose = { ...pose, z: pose.z - 0.32 * k, y: pose.y - 0.1 * k, rz: pose.rz - 0.035 * k };
        const kA = tw(p, 4.05, 4.5);
        pose = mix(pose, L.aside, kA);
      } else {
        // the visitor's approval: the card steps forward
        const want = approved[i] && p > 3.2 ? 1 : 0;
        pop[i] += (want - pop[i]) * Math.min(1, dt * 9);
        if (Math.abs(want - pop[i]) > 0.002) shadowDirty = true;
        pose = { ...pose, z: pose.z + 0.16 * pop[i], s: pose.s * (1 + 0.03 * pop[i]) };
        // out: each approved card flies into its row of the report
        const kOut = tw(p, 4.05 + i * 0.13, 4.45 + i * 0.13);
        if (kOut > 0) {
          const ly = (0.5 - (335 + 200 * i) / PAGE_PX.h) * PH * tablePose.s;
          const lx = (195 / PAGE_PX.w - 0.5) * PW * tablePose.s;
          const slot = onSheet(tablePose, lx, ly, 0.03);
          slot.s = ((270 / PAGE_PX.w) * PW * tablePose.s) / CW;
          pose = mix(pose, slot, kOut);
          pose.z += Math.sin(kOut * Math.PI) * 0.4;
          if (kOut >= 0.999) {
            card.visible = false;
            tableFilled++;
          }
        }
        cardStates[i].approved = approved[i] && p > 3.2;
      }
      apply(card, pose);
      const key = `${cardStates[i].checks}${cardStates[i].approved}${cardStates[i].review}`;
      if (key !== drawnStates[i]) {
        drawnStates[i] = key;
        cardTex[i].redraw(drawCard(i, sheetTex.canvas, marksTex.canvas, cardStates[i]));
      }
    });

    // the reviewer's plate
    const kIn = tw(p, 3.0, 3.6);
    const kOut = tw(p, 4.0, 4.3, E.io);
    plate.group.visible = kIn > 0.001 && kOut < 0.999;
    if (plate.group.visible) apply(plate.group, mix(mix(lift(L.plate, 1.6, 1.2), L.plate, E.out(kIn)), lift(L.plate, 2.6, 0.4), kOut));

    // out
    show(cover.group, tw(p, 4.0, 4.35), lift(L.cover, 3.2, 1.2), L.cover);
    show(table.group, tw(p, 4.08, 4.42), lift(L.table, 3.2, 1.3, -0.2), L.table);
    show(register.group, tw(p, 4.3, 4.65), lift(L.register, -3.2, 1.2, -0.15), L.register);
    show(record.group, tw(p, 4.42, 4.78), lift(L.record, 3.2, 1.2), L.record);
    if (tableFilled !== tableRows) {
      tableRows = tableFilled;
      tableTex.redraw(drawTablePage(tableFilled, sheetTex.canvas, marksTex.canvas));
    }
    const reg = Math.floor(seg(p, 4.55, 4.85) * 3 + 1e-4);
    if (reg !== registerRows) {
      registerRows = reg;
      registerTex.redraw(drawRegister(reg));
    }
    const lines = Math.floor(seg(p, 4.6, 5.0) * recordLines.length + 1e-4);
    if (lines !== recordN) {
      recordN = lines;
      recordTex.redraw(drawRecord(lines));
    }
  };

  // ---------- the frame ----------
  let slowFrames = 0;
  let frames = 0;
  const frame = (dt: number, time: number) => {
    if (p !== goal) {
      if (goal > p) {
        const entering = Math.min(STOPS - 1, Math.floor(p + 1e-6) + 1);
        const rush = goal - p > 1.001 ? 3 : 1;
        p = Math.min(goal, p + (dt / DURATION[entering]) * rush);
      } else {
        const leaving = Math.max(1, Math.ceil(p - 1e-6));
        p = Math.max(goal, p - (dt / DURATION[leaving]) * 3);
      }
    }
    if (p !== lastP) shadowDirty = true;
    lastP = p;
    place(dt);
    placeCamera(time);
    if (shadowDirty) {
      renderer.shadowMap.needsUpdate = true;
      shadowDirty = false;
    }
    post.uniforms.time.value = time;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
    // Keep the frame rate: step the resolution down when frames run long.
    frames++;
    if (dt > 1 / 42) slowFrames++;
    if (frames >= 90) {
      if (slowFrames > 45 && dpr > 1) {
        dpr = Math.max(1, dpr - 0.25);
        resize();
      }
      frames = 0;
      slowFrames = 0;
    }
  };

  const corner = new THREE.Vector3();
  const cardRect = (i: number, out: Rect) => {
    const g = cards[i].group;
    if (!g.visible) return false;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      corner.set((sx * CW) / 2, (sy * CH) / 2, 0.03);
      g.localToWorld(corner);
      corner.project(camera);
      const x = (corner.x * 0.5 + 0.5) * width;
      const y = (-corner.y * 0.5 + 0.5) * height;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    out.x = x0;
    out.y = y0;
    out.w = x1 - x0;
    out.h = y1 - y0;
    return true;
  };

  const dispose = () => {
    canvas.removeEventListener("webglcontextlost", lost);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
      }
    });
    textures.forEach((t) => t.dispose());
    target.dispose();
    target.depthTexture?.dispose();
    post.dispose();
    quad.geometry.dispose();
    renderer.dispose();
    canvas.remove();
  };

  return {
    go: (t) => {
      goal = clamp(Math.round(t), 0, STOPS - 1);
    },
    position: () => p,
    setApprovals: (a) => {
      a.forEach((x, i) => (approved[i] = x));
      shadowDirty = true;
    },
    setPointer: (x, y) => pointer.set(clamp(x, -1, 1), clamp(y, -1, 1)),
    frame,
    cardRect,
    resize,
    dispose,
  };
}
