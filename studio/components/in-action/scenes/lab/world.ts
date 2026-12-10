// Scene "Draw a floor. Watch the fire run": its 3D. A scene module (see docs/in-action.md). Its own p runs
// from 0 (before its first step) to 6 (after its last); steps 1 to 5. The visitor's state is the fire they
// placed (FS1 or FS2).
//
// The world: the model lab's sample floor lies in the dark as a pane of light on its grid. The visitor
// places the fire on one of its two marked places, which fetches that fire's stored run. The eight checks
// light one by one on a pane, then the input file forms beside them. The run: the walls and desks rise in
// 3D; a slice at 2 m is coloured cell by cell by the stored FDS run's own visibility, frame by frame: clear
// where the air is clear, amber as it thickens, wine under the lab's own limit (10 m), with its clock and
// the key. The fire's place glows. The people are the lab's evacuation model, bright dots above the slice,
// walking out from when the lab's example has them start (detection plus pre-movement). The floor's words
// go: above the smoke stay the exits and the point that sets the time available, marked with the time its
// value crosses the limit. Out: the lab's line of time available against time needed, for the fire placed.
//
// The run plays as p goes through its step (the step is long and its flight short), so nothing here
// keeps a clock of its own.
import * as THREE from "three";
import { figures, type FireId } from "@/lib/in-action/lab";
import { FOG, glowMaterial } from "../../fx";
import { tw } from "../../kit";
import type { Shared, Shot, SoundCue, Subject, World } from "../../types";
import { AMBER, E, L as TONE, LIME, P, WINE, apply, ending, floor, glassPane, lerp, lightPane, mix, seg, type Pose } from "../common";
import sample from "./sample.json";
import {
  CHECKS_PX,
  CLOCK_PX,
  FILE_PX,
  FLOOR_M,
  FLOOR_PX,
  LABEL_H,
  OUT_PX,
  OUT_TALL_PX,
  RAMP,
  drawChecks,
  drawClock,
  drawFile,
  drawFloor,
  drawLabel,
  drawOut,
  floorData,
  labelWidth,
} from "./textures";

const STEPS = 5; // in, your step, checked, the run, out
const DURATION = [0, 2.6, 2.6, 3.8, 9.5, 2.8, 2.4];
const FLIGHT: [number, number][] = [
  [0, 1],
  [0, 0.8],
  [0, 0.6],
  [0, 0.5],
  [0, 0.22],
  [0, 0.6],
  [0, 0.9],
];
export const PLACE = 2;
/** The run plays over this part of its step: FDS time 0 to RUN_T. */
const RUN_P: [number, number] = [3.28, 3.97];
const RUN_T = 240;

export type LabApi = {
  /** The visitor places the fire: its run is fetched. */
  place: (id: FireId) => void;
};

// ---------- sizes, in the world ----------
const S = 0.25; // a metre of the model
const FW = FLOOR_M.w * S;
const FH = FLOOR_M.h * S;
const toX = (x: number) => (x - FLOOR_M.w / 2) * S;
const toZ = (y: number) => (FLOOR_M.h / 2 - y) * S;
const CW = 1.7;
const CH = CW * (CHECKS_PX.h / CHECKS_PX.w);
const LW = CW; // the input file: as wide as the checks
const LH = LW * (FILE_PX.h / FILE_PX.w);
const KW = 1.5;
const KH = KW * (CLOCK_PX.h / CLOCK_PX.w);
const OW = 4.4;
const OH = OW * (OUT_PX.h / OUT_PX.w);
const OTW = 2.4;
/** The run's clock lying beside the floor: its scale (wide, tall) and its gap to the floor. */
const CLOCK_S = [1.2, 2.2];
const CLOCK_GAP = 0.3;
/** On a phone, the part of the floor in view (its centre x and its width): In and Your step, the run. */
const EAST_TALL = [toX(16.4), 16 * S];
const RUN_TALL = [toX(15), 18 * S];
const OTH = OTW * (OUT_TALL_PX.h / OUT_TALL_PX.w);

const on = (p: Pose, w: number, h: number, rect: Shot["rect"], o: Partial<Shot> = {}): Shot => ({
  at: [p.x, p.y, p.z],
  yaw: p.ry,
  pitch: 0.05,
  fit: [w * p.s, h * p.s],
  rect,
  ap: 0.04,
  dim: 1,
  ...o,
});

function layout(tall: boolean) {
  if (!tall) {
    const checks = P(-1.0, 1.55, -0.2, 0.06);
    const file = P(1.0, 1.55, -0.2, -0.06);
    // the run's clock and its key: lying flat left of the floor, level with its far side, read from above
    const clock = P(-FW / 2 - CLOCK_GAP - (KW * CLOCK_S[0]) / 2, 0.02, -FH / 2 + (KH * CLOCK_S[0]) / 2, 0, CLOCK_S[0], -Math.PI / 2);
    const out = P(0, 1.55, 1.1, 0);
    return {
      checks,
      file,
      clock,
      out,
      shots: [
        { at: [0, 0.3, 0], yaw: 0.3, pitch: 0.4, fit: [9, 5], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
        // In and Your step: the floor straight down, still and in the middle (engine.ts, `flat`)
        { at: [0, 0, 0], yaw: 0, pitch: Math.PI / 2, fit: [FW, FH], rect: [0, 0, 1, 1], ap: 0.015, dim: 1, flat: true },
        { at: [0, 0, 0], yaw: 0, pitch: Math.PI / 2, fit: [FW, FH], rect: [0, 0, 1, 1], ap: 0.015, dim: 1, flat: true },
        // Checked: the checks and the file, side by side
        { at: [0, 1.55, -0.2], yaw: 0, pitch: 0.05, fit: [CW * 2 + 0.4, Math.max(CH, LH)], rect: [0.44, 0.05, 0.98, 0.86], ap: 0.05, dim: 1, arc: 0.4 },
        // The run: the floor straight down, the walls rising toward the camera, the clock beside it (room
        // kept for the clock on both sides, so the floor stays in the middle); the lens nearly flat
        { at: [0, 0, 0], yaw: 0, pitch: Math.PI / 2, fit: [FW + 2 * (CLOCK_GAP + KW * CLOCK_S[0]), FH], rect: [0, 0, 1, 1], ap: 0.005, dim: 1, flat: true },
        on(out, OW, OH, [0.1, 0.15, 0.95, 0.67], { ap: 0.05, arc: 0.4 }),
        { at: [0, 0.8, 0.3], yaw: -0.2, pitch: 0.35, fit: [10, 5.5], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
      ] as Shot[],
    };
  }
  const checks = P(0, 2.6, -0.2, 0);
  const file = P(0, 2.6 - (CH + LH) / 2 - 0.12, -0.2, 0);
  // the clock and its key lying flat beyond the floor's far side: on the screen, above the room
  const clock = P(RUN_TALL[0], 0.02, -FH / 2 - CLOCK_GAP - (KH * CLOCK_S[1]) / 2, 0, CLOCK_S[1], -Math.PI / 2);
  const out = P(0, 1.55, 1.1, 0);
  return {
    checks,
    file,
    clock,
    out,
    shots: [
      { at: [0, 0.3, 0], yaw: 0.25, pitch: 0.4, fit: [5, 9], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
      // In and Your step: the floor's east part, with both fire places and the east exit, straight down
      { at: [EAST_TALL[0], 0, 0], yaw: 0, pitch: Math.PI / 2, fit: [EAST_TALL[1], FH], rect: [0, 0, 1, 1], ap: 0.012, dim: 1, flat: true },
      { at: [EAST_TALL[0], 0, 0], yaw: 0, pitch: Math.PI / 2, fit: [EAST_TALL[1], FH], rect: [0, 0, 1, 1], ap: 0.012, dim: 1, flat: true },
      { at: [0, 2.6 - (LH + 0.12) / 2, -0.2], yaw: 0, pitch: 0.05, fit: [CW, CH + LH + 0.12], rect: [0.04, 0.12, 0.96, 0.66], ap: 0.05, dim: 1, arc: 0.4 },
      // the run: the floor's east part straight down, the clock above it; centred on the floor's part
      {
        at: [RUN_TALL[0], 0, -(CLOCK_GAP + KH * CLOCK_S[1]) / 2],
        yaw: 0,
        pitch: Math.PI / 2,
        fit: [RUN_TALL[1], FH + CLOCK_GAP + KH * CLOCK_S[1]],
        rect: [0, 0, 1, 1],
        ap: 0.005,
        dim: 1,
        flat: true,
      },
      on(out, OTW, OTH, [0.03, 0.12, 0.97, 0.64], { ap: 0.05, arc: 0.4 }),
      { at: [0, 0.8, 0.3], yaw: -0.2, pitch: 0.35, fit: [6, 10], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
    ] as Shot[],
  };
}
type Layout = ReturnType<typeof layout>;

/** The walls with the doors cut out of them, as boxes: [x0, y0, x1, y1] in the model's metres. */
function wallPieces(): number[][] {
  const out: number[][] = [];
  for (const w of floorData.walls) {
    let pieces = [w.rect.slice()];
    for (const d of floorData.doors) {
      const next: number[][] = [];
      for (const r of pieces) {
        const ix0 = Math.max(r[0], d.rect[0]);
        const iy0 = Math.max(r[1], d.rect[1]);
        const ix1 = Math.min(r[2], d.rect[2]);
        const iy1 = Math.min(r[3], d.rect[3]);
        if (ix1 - ix0 < 1e-6 || iy1 - iy0 < 1e-6) {
          next.push(r);
          continue;
        }
        // split along the wall's long side
        if (r[2] - r[0] >= r[3] - r[1]) {
          if (ix0 - r[0] > 1e-6) next.push([r[0], r[1], ix0, r[3]]);
          if (r[2] - ix1 > 1e-6) next.push([ix1, r[1], r[2], r[3]]);
        } else {
          if (iy0 - r[1] > 1e-6) next.push([r[0], r[1], r[2], iy0]);
          if (r[3] - iy1 > 1e-6) next.push([r[0], iy1, r[2], r[3]]);
        }
      }
      pieces = next;
    }
    out.push(...pieces);
  }
  return out;
}

export function createWorld(s: Shared): World<LabApi> {
  const ground = floor(s);
  const tex = s.tex;
  let L: Layout = layout(s.view.tall);
  let picked: FireId | null = null;
  let placedAt = -10;

  // ---------- the floor: a pane of light lying on the ground ----------
  // what each canvas below was built showing: the scene's first frame draws none of them again
  let floorKey = "false|null|false";
  const floorTex = tex(FLOOR_PX.w, FLOOR_PX.h, drawFloor(false, null));
  const floorPane = glassPane(s, floorTex, FW, FH, 0.02);
  apply(floorPane.g, P(0, 0.012, 0, 0, 1, -Math.PI / 2));

  // ---------- the checks, the file, the clock, the Out line ----------
  let checksShown = 0;
  const checksTex = tex(CHECKS_PX.w, CHECKS_PX.h, drawChecks(0));
  const checks = glassPane(s, checksTex, CW, CH, 0.05);
  let fileFor: FireId | null = "FS1";
  const fileTex = tex(FILE_PX.w, FILE_PX.h, drawFile("FS1"));
  const file = glassPane(s, fileTex, LW, LH, 0.05);
  let clockKey = "";
  const clockTex = tex(CLOCK_PX.w, CLOCK_PX.h, drawClock("FS1", 0, 0, 70, { max: sample.smoke.scale.max, limit: figures.FS1.asetAt.limit }));
  const clock = glassPane(s, clockTex, KW, KH, 0.05);
  let outFor = "FS1";
  const outTex = tex(OUT_PX.w, OUT_PX.h, drawOut("FS1", figures.FS1, false));
  const outPane = glassPane(s, outTex, OW, OH, 0.05);
  const outTallTex = tex(OUT_TALL_PX.w, OUT_TALL_PX.h, drawOut("FS1", figures.FS1, true));
  const outTall = glassPane(s, outTallTex, OTW, OTH, 0.05);

  // ---------- the room in 3D: walls and desks that rise ----------
  const room = new THREE.Group();
  s.root.add(room);
  const wallMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.04, 0.04), transparent: true, opacity: 0.9 });
  const edgeMat = new THREE.LineBasicMaterial({ color: new THREE.Color(0.95, 0.85, 0.7), transparent: true, opacity: 0.5 });
  const edgeGeos: THREE.BufferGeometry[] = [];
  const deskMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.09, 0.07, 0.06), transparent: true, opacity: 0.9 });
  const boxOf = (r: number[], h: number, m: THREE.Material) => {
    const g = new THREE.BoxGeometry((r[2] - r[0]) * S, h * S, (r[3] - r[1]) * S);
    g.translate(0, (h * S) / 2, 0);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(toX((r[0] + r[2]) / 2), 0, toZ((r[1] + r[3]) / 2));
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeMat);
    edgeGeos.push(edges.geometry);
    mesh.add(edges);
    room.add(mesh);
    return mesh;
  };
  for (const r of wallPieces()) boxOf(r, floorData.ceiling, wallMat);
  for (const b of floorData.blocks) boxOf(b.rect, b.height, deskMat);

  // ---------- the smoke: the run's visibility at 2 m, a slice coloured cell by cell ----------
  // The texture holds the stored code (0 to 254 for 0 to 30 m) in red; a solid cell (inside a wall) has
  // no alpha. The shader colours it: nothing at 30 m, amber as it falls, wine under the lab's limit, and a
  // thin wine line where it crosses the limit.
  const sm = sample.smoke;
  const cells = sm.rows * sm.cols;
  const smokeData = new Uint8Array(cells * 4);
  const smokeTex = new THREE.DataTexture(smokeData, sm.cols, sm.rows, THREE.RGBAFormat);
  smokeTex.magFilter = THREE.LinearFilter;
  smokeTex.minFilter = THREE.LinearFilter;
  smokeTex.needsUpdate = true;
  const smokeMat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vDist;
      void main() {
        vUv = uv;
        vec4 mv = viewMatrix * modelMatrix * vec4(position, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform sampler2D vis;
      uniform float vmax;
      uniform float limit;
      uniform float opacity;
      uniform vec3 amber;
      uniform vec3 wine;
      uniform vec3 fogColor;
      uniform float fogDensity;
      varying vec2 vUv;
      varying float vDist;
      void main() {
        vec4 c = texture2D(vis, vUv);
        if (c.a < 0.5) discard;
        float v = c.r * 255.0 / 254.0 * vmax;
        vec3 col;
        float a;
        if (v >= limit) {
          // clear to amber: the floor, its walls and desks read through it
          float k = 1.0 - smoothstep(limit, vmax * 0.9, v);
          col = amber * (0.55 + 0.45 * k);
          a = 0.5 * pow(k, 1.3);
        } else {
          // under the limit: wine, deeper as visibility falls to 0
          float k = 1.0 - v / limit;
          col = wine * (0.5 + 0.2 * k);
          a = 0.4 + 0.24 * k;
        }
        // the limit itself, a thin line
        float edge = 1.0 - smoothstep(0.0, fwidth(v) * 1.4 + 0.05, abs(v - limit));
        col = mix(col, wine * 1.5, edge * 0.8);
        a = max(a, edge * 0.85);
        float fog = 1.0 - exp(-fogDensity * fogDensity * vDist * vDist);
        gl_FragColor = vec4(col * (1.0 - fog), a * opacity);
      }`,
    uniforms: {
      vis: { value: smokeTex },
      vmax: { value: sm.scale.max },
      limit: { value: figures.FS1.asetAt.limit },
      opacity: { value: 0 },
      amber: { value: new THREE.Color(RAMP.amber) },
      wine: { value: new THREE.Color(RAMP.wine) },
      fogColor: FOG.color,
      fogDensity: FOG.density,
    },
    transparent: true,
    depthWrite: false,
  });
  const smoke = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), smokeMat);
  smoke.rotation.x = -Math.PI / 2;
  smoke.position.y = sm.z * S;
  smoke.renderOrder = 6;
  room.add(smoke);

  // ---------- the fire's place glows, where the run's fire is (no flames: the run has none to show) ----------
  const fireGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial("#ff7a2e"));
  fireGlow.rotation.x = -Math.PI / 2;
  fireGlow.renderOrder = 7;
  s.root.add(fireGlow);

  // ---------- the people: bright dots above the slice ----------
  const N = (sample.out as Record<string, { people: { count: number } }>).FS1.people.count;
  const ppl = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  ppl.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  // a round dot with a dark ring, so it stands out on amber and on wine alike
  const dotCanvas = document.createElement("canvas");
  dotCanvas.width = dotCanvas.height = 64;
  const dc = dotCanvas.getContext("2d")!;
  dc.fillStyle = "rgba(6,5,7,0.9)";
  dc.beginPath();
  dc.arc(32, 32, 30, 0, 7);
  dc.fill();
  dc.fillStyle = "#f6ffd8";
  dc.beginPath();
  dc.arc(32, 32, 20, 0, 7);
  dc.fill();
  const dotTex = new THREE.CanvasTexture(dotCanvas);
  dotTex.colorSpace = THREE.SRGBColorSpace;
  const dotSize = () => (s.view.tall ? 10 : 13);
  const pplMat = new THREE.PointsMaterial({ map: dotTex, size: dotSize(), sizeAttenuation: false, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
  const people = new THREE.Points(ppl, pplMat);
  people.renderOrder = 8;
  room.add(people);

  // ---------- words above the smoke: the exits, and the point that sets the time available ----------
  // Each is a plate of its own that faces the camera, held above its place on the floor; nothing else of
  // the floor's words shows in the run.
  const PX = 0.0027; // a canvas px in the world: 50 px words read at about 14 px on a laptop
  type Label = { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; w: number; at: THREE.Vector3; side: number; up: number; pulled: boolean };
  const label = (text: string, tone: string, at: THREE.Vector3, side: number, up = 1): Label => {
    const w = labelWidth(text);
    const t = tex(w, LABEL_H, drawLabel(text, tone));
    const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * PX, LABEL_H * PX), mat);
    mesh.renderOrder = 9;
    mesh.visible = false;
    s.root.add(mesh);
    return { mesh, mat, w, at, side, up, pulled: false };
  };
  const above = sm.z * S + 0.12;
  const exitLabels = floorData.doors
    .filter((d) => d.exit)
    .map((d) => {
      const cx = (d.rect[0] + d.rect[2]) / 2;
      const cy = (d.rect[1] + d.rect[3]) / 2;
      // over its door (the point that sets the time available sits to the side of it, its label ending there);
      // a closed door's longer label hangs under it, ending there, clear of that point's label and the frame
      const at = new THREE.Vector3(toX(cx), above, toZ(cy));
      return { id: d.label, open: label("EXIT", TONE.lime, at, 0), closed: label("EXIT CLOSED", TONE.wine, at, -1, -1) };
    });
  const pointLabels = Object.fromEntries(
    (["FS1", "FS2"] as FireId[]).map((id) => {
      const f = figures[id];
      const g = floorData.points.find((q) => q.id === f.asetAt.point)!;
      const at = new THREE.Vector3(toX(g.x), above, toZ(g.y));
      return [id, { at, short: label(g.id, TONE.amber, at, -1), long: label(`${g.id}: ${f.asetAt.quantity} limit at ${f.aset} s`, TONE.wine, at, -1) }];
    }),
  ) as Record<FireId, { at: THREE.Vector3; short: Label; long: Label }>;
  const allLabels = [...exitLabels.flatMap((e) => [e.open, e.closed]), ...Object.values(pointLabels).flatMap((p) => [p.short, p.long])];
  // the point itself, on the slice: a ring that turns wine when its value crosses the limit
  const ringMat = glowMaterial("#ffc57e", 0.62);
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 8;
  s.root.add(ring);
  const camRight = new THREE.Vector3();
  const edgeA = new THREE.Vector3();
  const edgeB = new THREE.Vector3();
  const edgeD = new THREE.Vector3();
  const EDGE = 14;
  const camUp = new THREE.Vector3();
  /** Hold a label at its place, facing the camera: side -1 ends at the place, +1 starts at it, 0 is centred;
   *  up 1 sits above it, -1 below. */
  const showLabel = (l: Label, k: number) => {
    l.pulled = false;
    l.mesh.visible = k > 0.01;
    l.mat.opacity = k;
    if (!l.mesh.visible) return;
    l.mesh.quaternion.copy(s.camera.quaternion);
    // larger on a phone, so its words stay 12 px or more
    const k2 = s.view.tall ? 1.7 : 1;
    l.mesh.scale.setScalar(k2);
    const w = l.w * PX * k2;
    const h = LABEL_H * PX * k2;
    l.mesh.position
      .copy(l.at)
      .addScaledVector(camRight, l.side * (w / 2 + 0.08))
      .addScaledVector(camUp, l.up * (h / 2 + 0.05));
    // whole in the frame, EDGE px or more clear of its sides (on a phone the run's view ends at the east
    // wall, so the east exit's label, centred on its door, ran past the edge)
    const c = edgeA.copy(l.mesh.position);
    s.root.localToWorld(c);
    const dist = edgeB.copy(c).sub(s.camera.position).dot(edgeD.set(0, 0, -1).applyQuaternion(s.camera.quaternion));
    if (dist > 0) {
      const perPx = (2 * dist * Math.tan(THREE.MathUtils.degToRad(s.camera.fov) / 2)) / s.view.height;
      c.project(s.camera);
      const cx = ((c.x + 1) / 2) * s.view.width;
      const half = w / 2 / perPx;
      const shift = Math.max(0, EDGE + half - cx) - Math.max(0, cx + half - (s.view.width - EDGE));
      if (shift) l.mesh.position.addScaledVector(camRight, shift * perPx);
      l.pulled = shift !== 0;
    }
  };
  /** A plate on the screen: its box in CSS px (y down) and a CSS px in the world at its distance. */
  const plateBox = (l: Label) => {
    const c = edgeA.copy(l.mesh.position);
    s.root.localToWorld(c);
    const dist = edgeB.copy(c).sub(s.camera.position).dot(edgeD.set(0, 0, -1).applyQuaternion(s.camera.quaternion));
    if (dist <= 0) return null;
    const perPx = (2 * dist * Math.tan(THREE.MathUtils.degToRad(s.camera.fov) / 2)) / s.view.height;
    c.project(s.camera);
    const cx = ((c.x + 1) / 2) * s.view.width;
    const cy = ((1 - c.y) / 2) * s.view.height;
    const k2 = l.mesh.scale.x;
    const hw = (l.w * PX * k2) / 2 / perPx;
    const hh = (LABEL_H * PX * k2) / 2 / perPx;
    return { x0: cx - hw, y0: cy - hh, x1: cx + hw, y1: cy + hh, perPx };
  };
  /** A plate pulled in from the frame's side may meet another (on a phone the east EXIT met the corner of
   *  "P2: visibility limit at 84 s"): it moves up or down the screen until the two are GAP px or more apart. */
  const GAP = 8;
  const unclash = () => {
    const shown = allLabels.filter((l) => l.mesh.visible);
    for (const a of shown) {
      if (!a.pulled) continue;
      for (const b of shown) {
        if (b === a) continue;
        const A = plateBox(a);
        const B = plateBox(b);
        if (!A || !B) continue;
        if (A.x0 >= B.x1 + GAP || A.x1 <= B.x0 - GAP || A.y0 >= B.y1 + GAP || A.y1 <= B.y0 - GAP) continue;
        // away from the other: up the screen if it sits level with it or above
        const upward = A.y0 + A.y1 <= B.y0 + B.y1;
        const px = upward ? A.y1 - (B.y0 - GAP) : B.y1 + GAP - A.y0;
        a.mesh.position.addScaledVector(camUp, (upward ? 1 : -1) * px * A.perPx);
      }
    }
  };

  // ---------- the run's data: fetched for the fire placed ----------
  type Run = { smoke: Uint8Array; people: Uint16Array; frames: number; times: number[] };
  const runs: Partial<Record<FireId, Run>> = {};
  const fetching = new Set<FireId>();
  const fetchRun = (id: FireId) => {
    if (runs[id] || fetching.has(id)) return;
    fetching.add(id);
    fetch(`/in-action/lab-${id}.bin`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((buf) => {
        const meta = (sample.out as Record<string, { smoke: { times: number[]; bytes: number }; people: { frames: number } }>)[id];
        const all = new Uint8Array(buf);
        runs[id] = {
          smoke: all.subarray(0, meta.smoke.bytes),
          people: new Uint16Array(buf.slice(meta.smoke.bytes)),
          frames: meta.people.frames,
          times: meta.smoke.times,
        };
      })
      .catch(() => {})
      .finally(() => fetching.delete(id));
  };

  let smokeAt = -1;
  const showSmoke = (run: Run, t: number) => {
    if (Math.abs(t - smokeAt) < 0.25) return;
    smokeAt = t;
    const times = run.times;
    let i = 0;
    while (i < times.length - 2 && times[i + 1] <= t) i++;
    const k = Math.max(0, Math.min(1, (t - times[i]) / (times[i + 1] - times[i] || 1)));
    const a = run.smoke.subarray(i * cells, (i + 1) * cells);
    const b = run.smoke.subarray((i + 1) * cells, (i + 2) * cells);
    for (let r = 0; r < sm.rows; r++) {
      // the file's rows run north first; the texture's from the south
      const tr = sm.rows - 1 - r;
      for (let c = 0; c < sm.cols; c++) {
        const ca = a[r * sm.cols + c];
        const cb = b[r * sm.cols + c];
        const o = (tr * sm.cols + c) * 4;
        if (ca === sm.solid || cb === sm.solid) {
          // inside a wall: clear, and no alpha (the shader draws nothing there)
          smokeData[o] = sm.codes;
          smokeData[o + 3] = 0;
          continue;
        }
        // the stored code itself, 0 to 254 for 0 to 30 m of visibility: the shader colours it
        smokeData[o] = Math.round(ca + (cb - ca) * k);
        smokeData[o + 3] = 255;
      }
    }
    smokeTex.needsUpdate = true;
  };

  let peopleOut = 0;
  let peopleShown = 0;
  // Only the people still in the building are drawn: the ones in the run are packed at the front of the
  // buffer and the draw range ends after them. (Until 9 Dec a person who had left was moved 10 m down, and
  // with no depth test that dot still showed, under the step ticks on a phone.)
  const showPeople = (run: Run, t: number, start: number) => {
    const f = (t - start) / 0.5;
    const i = Math.max(0, Math.min(run.frames - 1, Math.floor(f)));
    const j = Math.min(run.frames - 1, i + 1);
    const k = Math.max(0, Math.min(1, f - i));
    let out = 0;
    let w = 0;
    for (let q = 0; q < N; q++) {
      const ax = run.people[(i * N + q) * 2];
      const ay = run.people[(i * N + q) * 2 + 1];
      const bx = run.people[(j * N + q) * 2];
      const by = run.people[(j * N + q) * 2 + 1];
      if (ax === 65535 || (f >= run.frames - 1 && bx === 65535)) {
        out++;
        continue;
      }
      const x = bx === 65535 ? ax : ax + (bx - ax) * k;
      const y = by === 65535 ? ay : ay + (by - ay) * k;
      pos[w * 3] = toX(x / 100);
      // above the slice, so a dot is never under the smoke's colour
      pos[w * 3 + 1] = (sm.z + 0.12) * S;
      pos[w * 3 + 2] = toZ(y / 100);
      w++;
    }
    peopleOut = out;
    peopleShown = w;
    ppl.setDrawRange(0, w);
    ppl.attributes.position.needsUpdate = true;
  };
  // No dot on a word: a person whose dot would fall on a label's plate is not drawn while it is there.
  const ndc = new THREE.Vector3();
  const plates: number[][] = [];
  const clearPlates = () => {
    plates.length = 0;
    const r = (pplMat.size / 2 + 2) * 2;
    for (const l of allLabels) {
      if (!l.mesh.visible) continue;
      const k2 = l.mesh.scale.x;
      const hw = (l.w * PX * k2) / 2;
      const hh = (LABEL_H * PX * k2) / 2;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        ndc.copy(l.mesh.position).addScaledVector(camRight, sx * hw).addScaledVector(camUp, sy * hh);
        s.root.localToWorld(ndc).project(s.camera);
        x0 = Math.min(x0, ndc.x); x1 = Math.max(x1, ndc.x); y0 = Math.min(y0, ndc.y); y1 = Math.max(y1, ndc.y);
      }
      // grown by a dot's size, in NDC
      plates.push([x0 - r / s.view.width, y0 - r / s.view.height, x1 + r / s.view.width, y1 + r / s.view.height]);
    }
    if (!plates.length || !peopleShown) return;
    room.updateMatrixWorld();
    let w = 0;
    for (let q = 0; q < peopleShown; q++) {
      ndc.set(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]);
      room.localToWorld(ndc).project(s.camera);
      if (plates.some((b) => ndc.x > b[0] && ndc.x < b[2] && ndc.y > b[1] && ndc.y < b[3])) continue;
      if (w !== q) {
        pos[w * 3] = pos[q * 3];
        pos[w * 3 + 1] = pos[q * 3 + 1];
        pos[w * 3 + 2] = pos[q * 3 + 2];
      }
      w++;
    }
    if (w !== peopleShown) {
      peopleShown = w;
      ppl.setDrawRange(0, w);
      ppl.attributes.position.needsUpdate = true;
    }
  };

  const place = (p: number) => {
    const now = s.view.now;
    const end = ending(p, STEPS);
    ground.place(lerp(0.5, 0.9, tw(p, 0, 0.8)) * lerp(1, 0.5, 1 - end));
    const fireId: FireId = picked ?? "FS1";
    const fig = figures[fireId];

    // ---------- the floor ----------
    const marks = p > 1.3;
    // from the run on, the floor carries no words: the smoke lies over it
    const bare = p > 3.1;
    const key = `${marks}|${picked}|${bare}`;
    if (key !== floorKey) {
      floorKey = key;
      floorTex.redraw(drawFloor(marks, picked, bare));
    }
    const floorFace = p < 2.3 ? 1 : p < 3.2 ? 0.2 : p < 4.3 ? 0.55 : 0.12;
    const kPlaced = Math.exp(-(now - placedAt) * 2.5);
    // while the checks and the file are up, the floor steps back, rim and all, so it sits behind no words
    const floorBack = 1 - 0.75 * tw(p, 2.3, 2.6) * (1 - tw(p, 3.05, 3.3));
    lightPane(floorPane, { fade: end, gain: floorFace * end, opacity: seg(p, 0.05, 0.4) * floorBack, rim: picked ? LIME : AMBER, rimK: (0.3 + kPlaced * 0.8) * floorBack, now, seed: 1 });

    // ---------- Checked: the eight checks, then the file ----------
    const kChecks = tw(p, 2.05, 2.4);
    apply(checks.g, mix({ ...L.checks, y: L.checks.y - 0.6, z: L.checks.z - 0.8, s: 0.85 }, L.checks, kChecks));
    const shown = p < 2.3 ? 0 : Math.min(sample.checks.length, Math.floor((p - 2.3) / 0.05) + 1);
    if (shown !== checksShown) {
      checksShown = shown;
      checksTex.redraw(drawChecks(shown));
    }
    lightPane(checks, { fade: end, gain: (p < 3.2 ? 1 : 0.1) * end, opacity: seg(kChecks, 0, 0.3) * (1 - tw(p, 3.15, 3.4)), rim: shown >= sample.checks.length ? LIME : AMBER, rimK: 0.5, now, seed: 2 });
    if (fileFor !== fireId) {
      fileFor = fireId;
      fileTex.redraw(drawFile(fireId));
    }
    const kFile = tw(p, 2.7, 2.95);
    apply(file.g, mix({ ...L.file, y: L.file.y - 0.6, z: L.file.z - 0.8, s: 0.85 }, L.file, kFile));
    lightPane(file, { fade: end, gain: (p < 3.2 ? 1 : 0.1) * end, opacity: seg(kFile, 0, 0.3) * (1 - tw(p, 3.15, 3.4)), rimK: 0.5, now, seed: 3 });

    // ---------- The run: the room rises, the smoke and the people play ----------
    const kRoom = tw(p, 3.05, 3.3, E.out);
    room.visible = kRoom > 0.001;
    room.scale.set(1, Math.max(0.001, kRoom), 1);
    const roomFace = p < 4.3 ? 1 : 0.25;
    wallMat.opacity = 0.9 * kRoom;
    deskMat.opacity = 0.9 * kRoom;
    edgeMat.opacity = 0.5 * kRoom * roomFace * end;
    const startWalk = fig.detection + fig.alarm + fig.premovement;
    // the run plays to a moment while the people are still walking, past the time available: it rests there
    const tEnd = Math.min(RUN_T, startWalk + fig.travel * 0.55);
    const t = tEnd * seg(p, RUN_P[0], RUN_P[1]);
    const run = picked ? runs[picked] : undefined;
    if (run && p > RUN_P[0] - 0.05) {
      showSmoke(run, t);
      showPeople(run, t, startWalk);
    }
    const kRun = run ? kRoom * roomFace * end : 0;
    smokeMat.uniforms.opacity.value = kRun;
    smokeMat.uniforms.limit.value = fig.asetAt.limit;
    pplMat.opacity = kRun;
    // the fire's place: a glow on the slice where the run's fire is, growing over the run's first minute
    const fr = floorData.fires.find((x) => x.id === fireId)!;
    fireGlow.position.set(toX((fr.rect[0] + fr.rect[2]) / 2), sm.z * S + 0.02, toZ((fr.rect[1] + fr.rect[3]) / 2));
    fireGlow.scale.setScalar(1.4);
    (fireGlow.material as THREE.ShaderMaterial).uniforms.intensity.value = kRun * (0.35 + 0.65 * Math.min(1, t / 60)) * 1.4;
    fireGlow.visible = kRun > 0.01;
    // the words above the smoke, and the point that sets the time available
    const kWords = run ? tw(p, 3.25, 3.4) * (1 - tw(p, 4.1, 4.3)) * end : 0;
    camRight.setFromMatrixColumn(s.camera.matrixWorld, 0);
    camUp.setFromMatrixColumn(s.camera.matrixWorld, 1);
    const crossed = t >= fig.aset;
    for (const l of allLabels) l.mesh.visible = false;
    for (const e of exitLabels) {
      const shut = (fig.closed as string[]).includes(e.id);
      showLabel(shut ? e.closed : e.open, kWords);
    }
    const pl = pointLabels[fireId];
    showLabel(crossed ? pl.long : pl.short, kWords);
    unclash();
    if (run && p > RUN_P[0] - 0.05 && kRun > 0.01) {
      s.camera.updateMatrixWorld();
      clearPlates();
    }
    ring.position.set(pl.at.x, sm.z * S + 0.03, pl.at.z);
    ring.visible = kWords > 0.01;
    ringMat.uniforms.intensity.value = kWords * (crossed ? 1.6 : 0.9);
    (ringMat.uniforms.color.value as THREE.Color).set(crossed ? RAMP.wine : "#ffc57e");
    const kClock = tw(p, 3.2, 3.35) * (1 - tw(p, 4.1, 4.4));
    apply(clock.g, L.clock);
    const ck = `${fireId}|${Math.floor(t)}|${peopleOut}`;
    if (ck !== clockKey && kClock > 0) {
      clockKey = ck;
      clockTex.redraw(drawClock(fireId, t, peopleOut, N, { max: sm.scale.max, limit: fig.asetAt.limit }));
    }
    lightPane(clock, { fade: end, gain: end, opacity: kClock, rim: t >= fig.aset ? WINE : AMBER, rimK: 0.5, now, seed: 4 });

    // ---------- Out: time available against time needed ----------
    const of = `${fireId}`;
    if (of !== outFor) {
      outFor = of;
      outTex.redraw(drawOut(fireId, fig, false));
      outTallTex.redraw(drawOut(fireId, fig, true));
    }
    const kOut = tw(p, 4.2, 4.75);
    const tall = s.view.tall;
    for (const [pane, show] of [
      [outPane, !tall],
      [outTall, tall],
    ] as const) {
      apply(pane.g, mix({ ...L.out, y: L.out.y - 0.5, z: L.out.z - 0.9, s: 0.85 }, L.out, kOut));
      lightPane(pane, { fade: end, gain: end, opacity: show ? seg(kOut, 0, 0.3) : 0, rim: WINE, rimK: 0.6, now, seed: 5 });
    }
  };

  // The sounds: a pass for each of the eight checks as it shows (checksShown above); an ask at Out, where
  // the time needed is past the time available.
  const sounds: SoundCue[] = sample.checks.map((c, i): SoundCue => ({ at: 2.3 + 0.05 * i, name: c.status === "pass" ? "pass" : "ask" }));
  sounds.push({ at: 4.25, name: "ask" });

  return {
    steps: STEPS,
    duration: DURATION,
    sounds,
    flight: FLIGHT,
    shots: (tall) => (tall === s.view.tall ? L.shots : layout(tall).shots),
    resize: () => {
      L = layout(s.view.tall);
      pplMat.size = dotSize();
    },
    place,
    // the drawing in focus: the floor at In, Your step and the run (on a phone, the part in view)
    subject: (stop): Subject | null => {
      if (stop !== 1 && stop !== PLACE && stop !== 4) return null;
      if (!s.view.tall) return { o: floorPane.g, x: 0, y: 0, w: FW, h: FH };
      const [x, w] = stop === 4 ? RUN_TALL : EAST_TALL;
      return { o: floorPane.g, x, y: 0, w, h: FH };
    },
    dispose: () => {
      // the stage frees meshes and points; the edges and the smoke's data are this scene's own
      smokeTex.dispose();
      dotTex.dispose();
      dotCanvas.width = dotCanvas.height = 0;
      edgeMat.dispose();
      edgeGeos.forEach((g) => g.dispose());
    },
    api: {
      place: (id) => {
        if (picked !== id) {
          picked = id;
          placedAt = s.view.now;
          smokeAt = -1;
        }
        fetchRun(id);
      },
    },
  };
}
