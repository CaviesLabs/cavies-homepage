// The /in-action scene: "A marked-up drawing becomes a report", as one camera flight.
// Everything is a function of one number, p, from 0 (the opening card) to 6 (the end card).
// Moving from k - 1 to k plays step k; going back plays it in reverse. The visitor's approvals,
// the pane forward and the paper brought close are the only other state. See docs/in-action.md.
//
// The world: a large drawing lies in the dark on the ground. In, the camera skims low over it to one
// markup. Read, it rises as each opening lifts off the sheet as a pane of light, tied to its place by
// a thread. Check, a sheet of light runs through the panes and lights their lamps; the fourth fails
// and sinks back. Your step, the camera closes on one pane at a time. Out, the approved panes fly down
// their threads into a column of light where the pages form.
import * as THREE from "three";
import { openings } from "@/lib/in-action";
import { E, canvasTex, clamp, lerp, rrPlane, seg, tw, type CanvasTexture } from "./kit";
import {
  EXPORT_PX,
  PAGE_PX,
  PANE_PX,
  RECORD_PX,
  REGISTER_PX,
  SHEET_PX,
  drawCover,
  drawExport,
  drawMarkups,
  drawMarkupsLight,
  drawPane,
  drawRecord,
  drawRegister,
  drawSheet,
  drawSheetLight,
  drawTablePage,
  exportRowCount,
  lampAt,
  markupRects,
  openingRects,
  recordLines,
  type CardState,
} from "./textures";
import { FOG, columnMaterial, dust, glassMaterial, glowMaterial, glowPaperMaterial, sheetMaterial, sweepMaterial, threadMesh } from "./fx";
import { createLens } from "./post";

export const STOPS = 7; // opening, in, read, check, approve, out, end
/** Seconds to play each step forward (index = the step entered). */
const DURATION = [0, 2.5, 2.8, 2.8, 1.8, 3.6, 2.2];
/** The camera's flight inside each step, as a share of the step: it travels, then the step plays out. */
const FLIGHT: [number, number][] = [
  [0, 1],
  [0, 0.8],
  [0, 0.55],
  [0.5, 0.92],
  [0, 0.82],
  [0.12, 0.62],
  [0, 0.92],
];

/** A rectangle on the screen in CSS pixels, and its depth (smaller is nearer). */
export type Rect = { x: number; y: number; w: number; h: number; z?: number };
/** The papers made at Out, in the order their buttons take. */
export const PAPERS = 4;
export type SceneHandle = {
  go: (target: number) => void;
  position: () => number;
  /** The pane that has arrived at the front (it follows setFront a moment later). */
  forward: () => number;
  setApprovals: (a: boolean[]) => void;
  /** The pane that is forward at the visitor's step. */
  setFront: (i: number) => void;
  /** The paper brought close at Out, or -1. */
  setClose: (j: number) => void;
  /** The stopped pane was pressed: it shudders. */
  refuse: (i: number) => void;
  setPointer: (x: number, y: number) => void;
  frame: (dt: number, time: number) => void;
  cardRect: (i: number, out: Rect) => boolean;
  paperRect: (j: number, out: Rect) => boolean;
  resize: () => void;
  dispose: () => void;
};

// ---------- poses ----------
type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number };
const P = (x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0): Pose => ({ x, y, z, rx, ry, rz, s });
const mix = (a: Pose, b: Pose, k: number): Pose => ({
  x: lerp(a.x, b.x, k),
  y: lerp(a.y, b.y, k),
  z: lerp(a.z, b.z, k),
  rx: lerp(a.rx, b.rx, k),
  ry: lerp(a.ry, b.ry, k),
  rz: lerp(a.rz, b.rz, k),
  s: lerp(a.s, b.s, k),
});
const apply = (o: THREE.Object3D, p: Pose) => {
  o.position.set(p.x, p.y, p.z);
  o.rotation.set(p.rx, p.ry, p.rz, "YXZ");
  o.scale.setScalar(p.s);
};

// ---------- sizes, in metres of the scene ----------
const SW = 12;
const SH = SW * (SHEET_PX.h / SHEET_PX.w);
const SX = 1.1; // the sheet sits a little right, so the facade is under the middle
const PW = 1.6;
const PH = PW * (PANE_PX.h / PANE_PX.w);
const GW = 1.84; // a page of the report
const GH = GW * (PAGE_PX.h / PAGE_PX.w);
const RW = 2.1;
const RH = RW * (REGISTER_PX.h / REGISTER_PX.w);
const DW = 1.5;
const DH = DW * (RECORD_PX.h / RECORD_PX.w);
const XW = 4.4;
const XH = XW * (EXPORT_PX.h / EXPORT_PX.w);
/** A point of the drawing, from sheet pixels to the ground. */
const onSheet = (px: number, py: number) =>
  new THREE.Vector3((px / SHEET_PX.w - 0.5) * SW + SX, 0, (py / SHEET_PX.h - 0.5) * SH);
const openingAt = openingRects.map((r) => onSheet(r.x + r.w / 2, r.y + r.h / 2));
const markAt = markupRects.map((r) => onSheet(r.x + r.w / 2, r.y + r.h / 2));
const COLUMN = new THREE.Vector3(0.9, 0, -2.9);

/** A shot: the subject's centre, the camera's direction to it, the subject's size and where on the
 * screen it goes (fractions of the stage: left, top, right, bottom), the focus and the dim. */
type Shot = {
  at: [number, number, number];
  yaw: number;
  pitch: number;
  fit: [number, number];
  rect: [number, number, number, number];
  ap: number;
  dim: number;
  /** A point the flight into this shot passes near (a swoop), and how high the path arcs. */
  via?: [number, number, number];
  arc?: number;
};

/** The panes hang in a line going away from the camera: line(0) is the nearest. At Read EL-001 is
 * nearest; at Check EL-004 comes out of the line to the front (flag) and the others fall back; at the
 * visitor's step the pane forward is in front and the line moves up one place at each approval.
 * On the laptop each rest puts its subject up and to the right, clear of the words bottom left; on
 * the phone, above the words. */
function layout(tall: boolean) {
  const o1 = markAt[0];
  if (!tall) {
    const N = new THREE.Vector3(0.7, 2.35, 1.4);
    const D = new THREE.Vector3(-1.75, 0.4, -2.1);
    const line = (k: number) => P(N.x + D.x * k, N.y + D.y * k, N.z + D.z * k, 0.16 + 0.05 * k);
    const flag = P(N.x + 0.35, N.y + 0.04, N.z + 1.35, 0.12);
    const front = P(N.x, N.y, N.z + 0.3, 0.12);
    const cover = P(COLUMN.x + 0.15, 2.95, COLUMN.z + 1.3, 0.03, 1.0);
    const table = P(COLUMN.x + 2.25, 2.95, COLUMN.z + 1.15, -0.1, 1.0);
    return {
      N,
      D,
      line,
      flag,
      /** where the passed panes fall back to while EL-004 is flagged */
      back: new THREE.Vector3(-1.0, 0.15, -0.7),
      front,
      wait: (k: number) => line(k + 1),
      done: (k: number) => P(N.x + 2.4 + 0.6 * k, N.y + 0.1, N.z - 1.1 - 0.9 * k, -0.8, 0.95),
      hang: P(COLUMN.x - 4.4, 3.5, COLUMN.z - 4.2, 0.45, 0.85),
      cover,
      table,
      register: P(COLUMN.x - 2.7, 3.85, COLUMN.z - 1.9, 0.32, 0.85),
      record: P(COLUMN.x - 1.2, 3.7, COLUMN.z - 3.4, 0.16, 0.8),
      shots: [
        { at: [0.2, 0, 0.2], yaw: 0.25, pitch: 1.05, fit: [13, 7.5], rect: [0, 0, 1, 1], ap: 0.018, dim: 0.6 },
        { at: [o1.x + 0.1, 0, o1.z - 0.05], yaw: 0.42, pitch: 0.46, fit: [3.4, 1.6], rect: [0.36, 0.08, 0.96, 0.62], ap: 0.075, dim: 1, via: [4.5, 0.75, 2.2] },
        { at: [N.x, N.y, N.z], yaw: 0.12, pitch: 0.06, fit: [PW, PH], rect: [0.6, 0.07, 0.9, 0.79], ap: 0.06, dim: 1, arc: 0.6 },
        { at: [flag.x, flag.y, flag.z], yaw: 0.12, pitch: 0.06, fit: [PW, PH], rect: [0.6, 0.07, 0.9, 0.79], ap: 0.065, dim: 1 },
        { at: [front.x, front.y, front.z], yaw: 0.12, pitch: 0.05, fit: [PW, PH], rect: [0.58, 0.05, 0.92, 0.83], ap: 0.065, dim: 1 },
        { at: [(cover.x + table.x) / 2, 2.95, (cover.z + table.z) / 2], yaw: -0.04, pitch: 0.06, fit: [4.15, 2.7], rect: [0.42, 0.06, 0.96, 0.7], ap: 0.04, dim: 1, arc: 0.8 },
        { at: [COLUMN.x, 2.2, COLUMN.z + 0.5], yaw: -0.35, pitch: 0.42, fit: [15, 8], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.55, arc: 1.2 },
      ] as Shot[],
    };
  }
  const N = new THREE.Vector3(0, 2.4, 1.4);
  const D = new THREE.Vector3(-1.85, 0.6, -2.0);
  const line = (k: number) => P(N.x + D.x * k, N.y + D.y * k, N.z + D.z * k, 0.1 + 0.04 * k);
  const flag = P(N.x + 0.1, N.y, N.z + 1.3, 0.05);
  const front = P(N.x, N.y, N.z + 0.3, 0.04);
  const cover = P(COLUMN.x - 0.4, 2.35, COLUMN.z + 1.25, 0.08, 1.0);
  const table = P(COLUMN.x + 0.8, 3.3, COLUMN.z + 0.85, -0.12, 1.0);
  return {
    N,
    D,
    line,
    flag,
    back: new THREE.Vector3(-1.6, 0.3, -0.8),
    front,
    wait: (k: number) => line(k + 1),
    done: (k: number) => P(N.x + 1.7 + 0.3 * k, N.y + 0.2, N.z - 1.2 - 0.9 * k, -0.8, 0.95),
    hang: P(COLUMN.x - 2.2, 4.7, COLUMN.z - 4.5, 0.3, 0.8),
    cover,
    table,
    register: P(COLUMN.x - 1.6, 4.9, COLUMN.z - 1.9, 0.25, 0.75),
    record: P(COLUMN.x - 0.2, 5.0, COLUMN.z - 3.6, 0.1, 0.7),
    shots: [
      { at: [-0.4, 0, -0.2], yaw: 0.2, pitch: 1.1, fit: [6.5, 11], rect: [0, 0, 1, 1], ap: 0.018, dim: 0.6 },
      { at: [o1.x + 0.02, 0, o1.z - 0.22], yaw: 0.35, pitch: 0.5, fit: [1.95, 1.0], rect: [0.03, 0.1, 0.97, 0.58], ap: 0.06, dim: 1, via: [3.2, 0.8, 2.6] },
      { at: [N.x, N.y, N.z], yaw: 0.08, pitch: 0.08, fit: [PW, PH], rect: [0.1, 0.09, 0.9, 0.61], ap: 0.06, dim: 1, arc: 0.6 },
      { at: [flag.x, flag.y, flag.z], yaw: 0.08, pitch: 0.08, fit: [PW, PH], rect: [0.1, 0.09, 0.9, 0.61], ap: 0.065, dim: 1 },
      { at: [front.x, front.y, front.z], yaw: 0.06, pitch: 0.05, fit: [PW, PH], rect: [0.1, 0.08, 0.9, 0.59], ap: 0.065, dim: 1 },
      { at: [(cover.x + table.x) / 2, (cover.y + table.y) / 2, (cover.z + table.z) / 2], yaw: -0.05, pitch: 0.06, fit: [3.05, 3.6], rect: [0.03, 0.17, 0.97, 0.71], ap: 0.035, dim: 1, arc: 0.8 },
      { at: [COLUMN.x, 2.6, COLUMN.z + 0.4], yaw: -0.3, pitch: 0.4, fit: [8, 12], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.55, arc: 1.2 },
    ] as Shot[],
  };
}
type Layout = ReturnType<typeof layout>;

export function createScene(host: HTMLElement, onLost: () => void): SceneHandle {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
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
  scene.background = new THREE.Color("#060507");
  scene.fog = new THREE.FogExp2(FOG.color.value, FOG.density.value);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  scene.add(camera);
  const lens = createLens(renderer, maxDpr >= 2 ? 2 : 4);

  const tex = (w: number, h: number, d: Parameters<typeof canvasTex>[2]) => canvasTex(w, h, d, aniso);
  const textures: CanvasTexture[] = [];
  const keep = <T extends CanvasTexture>(t: T) => (textures.push(t), t);

  // The ground and the drawing on it.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.006, 0.005, 0.006) }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  scene.add(ground);

  // Paper versions of the drawing and its markups, for the crops on the panes and in the report.
  const paperSheet = document.createElement("canvas");
  paperSheet.width = SHEET_PX.w;
  paperSheet.height = SHEET_PX.h;
  drawSheet(paperSheet.getContext("2d")!, SHEET_PX.w, SHEET_PX.h);
  const paperMarks = document.createElement("canvas");
  paperMarks.width = SHEET_PX.w;
  paperMarks.height = SHEET_PX.h;
  drawMarkups(paperMarks.getContext("2d")!, SHEET_PX.w, SHEET_PX.h);

  const linesTex = keep(tex(SHEET_PX.w, SHEET_PX.h, drawSheetLight));
  const sheetMat = sheetMaterial(linesTex);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), sheetMat);
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.x = SX;
  scene.add(sheet);

  // The markups, in light, one quad per opening, so each can light on its own.
  const marksTex = keep(tex(SHEET_PX.w, SHEET_PX.h, drawMarkupsLight));
  const markups = markupRects.map((r) => {
    const g = new THREE.PlaneGeometry((r.w / SHEET_PX.w) * SW, (r.h / SHEET_PX.h) * SH);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (r.x + uv.getX(i) * r.w) / SHEET_PX.w, 1 - (r.y + (1 - uv.getY(i)) * r.h) / SHEET_PX.h);
    const m = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({ map: marksTex, transparent: true, depthWrite: false, color: new THREE.Color(0, 0, 0) }),
    );
    const c = onSheet(r.x + r.w / 2, r.y + r.h / 2);
    m.position.set(c.x, 0.004, c.z);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 2;
    scene.add(m);
    return m;
  });
  const markGlow = markupRects.map(() => 0);
  // a pool of light under the markup the camera looks at
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial("#ffb978"));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.006;
  pool.renderOrder = 3;
  scene.add(pool);

  // The export, lying off to the side in the dark, in light on glass: far, dim and soft.
  let expRows = -1;
  const expTex = keep(tex(EXPORT_PX.w, EXPORT_PX.h, drawExport(0)));
  const expMat = glassMaterial(expTex, XW, XH);
  expMat.uniforms.gain.value = 0.5;
  expMat.uniforms.rimK.value = 0.25;
  const exp = new THREE.Mesh(rrPlane(XW, XH, 0.05), expMat);
  exp.rotation.set(-Math.PI / 2, 0, -0.08);
  exp.position.set(SX + SW / 2 + 2.9, 0.01, 0.4);
  scene.add(exp);

  // ---------- the panes ----------
  const cardStates: CardState[] = openings.map(() => ({ checks: 0, approved: false, review: false }));
  const drawnStates = openings.map(() => "");
  // the panes' crops are the drawing in the same light as the sheet in the scene
  const paneTex = openings.map((_, i) =>
    keep(tex(PANE_PX.w, PANE_PX.h, drawPane(i, linesTex.canvas, marksTex.canvas, cardStates[i]))),
  );
  const LIME = new THREE.Color(0.75, 1.0, 0.32);
  const WINE = new THREE.Color(1.0, 0.25, 0.38);
  const AMBER = new THREE.Color(1.0, 0.7, 0.42);
  const GLASS = new THREE.Color(0.016, 0.013, 0.016);
  const WINE_GLASS = new THREE.Color(0.05, 0.008, 0.016);
  const WINE_THREAD = new THREE.Color(1.0, 0.22, 0.34);
  const lineDir = new THREE.Vector3();
  // where the pane forward will be: its press waits there while the pane is still coming
  const slot = new THREE.Object3D();
  scene.add(slot);
  const panes = openings.map((_, i) => {
    const g = new THREE.Group();
    const mat = glassMaterial(paneTex[i], PW, PH);
    const face = new THREE.Mesh(rrPlane(PW, PH, 0.07), mat);
    // after the drawing, the haze and the column, so the glass shows them faintly through it
    face.renderOrder = 4.5;
    g.add(face);
    // the four lamps glow on their own, over the ones drawn on the face
    const lamps = [0, 1, 2, 3].map((k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), glowMaterial(LIME));
      const at = lampAt(k);
      m.position.set((at.x / PANE_PX.w - 0.5) * PW, (0.5 - at.y / PANE_PX.h) * PH, 0.01);
      m.renderOrder = 6;
      g.add(m);
      return m;
    });
    // the seal: a ring of lime light that ripples out when the visitor approves
    const ripple = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial(LIME, 0.5));
    ripple.position.z = 0.02;
    ripple.renderOrder = 7;
    ripple.visible = false;
    g.add(ripple);
    scene.add(g);
    return { g, mat, lamps, ripple };
  });
  const threads = openings.map(() => {
    const t = threadMesh();
    scene.add(t.mesh);
    return t;
  });

  // The visitor's state, and the same state as shown (it follows a moment later, so a seal is seen
  // landing before its pane swings away).
  const approved = openings.map(() => false);
  const shownApproved = openings.map(() => false);
  let front = 0;
  let shownFront = 0;
  let changedAt = -1;
  const sealAt = openings.map(() => -10);
  const refusedAt = openings.map(() => -10);
  const queued: (Pose | null)[] = openings.map(() => null);
  const queuedGain = openings.map(() => 1);
  let now = 0;

  // The sheet of light that runs the checks.
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sweepMaterial());
  sweep.renderOrder = 8;
  scene.add(sweep);

  // ---------- what comes out ----------
  const column = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 11, 48, 1, true), columnMaterial());
  column.position.set(COLUMN.x, 5.5, COLUMN.z);
  column.renderOrder = 4;
  const columnCore = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 11, 24, 1, true), columnMaterial());
  columnCore.position.copy(column.position);
  columnCore.renderOrder = 4;
  const columnFoot = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), glowMaterial("#ffc58a"));
  columnFoot.rotation.x = -Math.PI / 2;
  columnFoot.position.set(COLUMN.x, 0.012, COLUMN.z);
  columnFoot.renderOrder = 3;
  scene.add(column, columnCore, columnFoot);
  const columnU = column.material.uniforms;
  const coreU = columnCore.material.uniforms;

  let tableRows = -1;
  const tableTex = keep(tex(PAGE_PX.w, PAGE_PX.h, drawTablePage(0, paperSheet, paperMarks)));
  let registerRows = -1;
  const registerTex = keep(tex(REGISTER_PX.w, REGISTER_PX.h, drawRegister(0)));
  let recordN = -1;
  const recordTex = keep(tex(RECORD_PX.w, RECORD_PX.h, drawRecord(0)));
  const coverTex = keep(tex(PAGE_PX.w, PAGE_PX.h, drawCover));
  const page = (t: THREE.Texture, w: number, h: number) => {
    const mat = glowPaperMaterial(t, w, h);
    const m = new THREE.Mesh(rrPlane(w, h, 0.03), mat);
    const g = new THREE.Group();
    g.add(m);
    scene.add(g);
    return { g, mat, w, h };
  };
  const papers = [
    page(coverTex, GW, GH),
    page(tableTex, GW, GH),
    page(registerTex, RW, RH),
    page(recordTex, DW, DH),
  ];
  let closeWant = -1;
  const closeK = papers.map(() => 0);
  const CLOSE_D = 3.2;
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshBasicMaterial({ color: "#050405", transparent: true, opacity: 0, depthWrite: false, fog: false }),
  );
  veil.position.z = -(CLOSE_D + 0.5);
  veil.renderOrder = 9;
  veil.visible = false;
  camera.add(veil);

  // A warm haze behind whatever the camera looks at, and dust in the air.
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial("#b8764a"));
  haze.renderOrder = 1;
  scene.add(haze);
  const motes = dust(coarse ? 420 : 800);
  scene.add(motes.points);

  // ---------- size ----------
  let width = 1;
  let height = 1;
  let tall = false;
  let L: Layout = layout(false);
  let p = 0;
  let goal = 0;
  const pointer = new THREE.Vector2();
  const pointerSmooth = new THREE.Vector2();

  const resize = () => {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    lens.setSize(Math.round(width * dpr), Math.round(height * dpr));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    tall = width / height < 0.9;
    L = layout(tall);
    queued.fill(null);
  };
  resize();

  // ---------- the camera ----------
  const tanH = () => Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const dir = new THREE.Vector3();
  const right = new THREE.Vector3();
  const upV = new THREE.Vector3();
  const WORLD_UP = new THREE.Vector3(0, 1, 0);
  type Cam = { pos: THREE.Vector3; look: THREE.Vector3; focus: number };
  const camA: Cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), focus: 1 };
  const camB: Cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), focus: 1 };
  const camFor = (s: Shot, out: Cam) => {
    const [x0, y0, x1, y1] = s.rect;
    const H = Math.max(s.fit[1] / (y1 - y0), s.fit[0] / ((x1 - x0) * camera.aspect));
    const d = H / (2 * tanH());
    dir.set(Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), Math.cos(s.yaw) * Math.cos(s.pitch));
    right.crossVectors(dir, WORLD_UP).multiplyScalar(-1).normalize();
    upV.crossVectors(dir, right).normalize();
    const ox = ((x0 + x1) / 2 - 0.5) * H * camera.aspect;
    const oy = (0.5 - (y0 + y1) / 2) * H;
    out.look.set(s.at[0], s.at[1], s.at[2]).addScaledVector(right, -ox).addScaledVector(upV, -oy);
    out.pos.copy(out.look).addScaledVector(dir, d);
    out.focus = d;
  };
  const via = new THREE.Vector3();
  const look = new THREE.Vector3();
  let focusNow = 5;
  let apNow = 0.03;
  let dimNow = 1;
  /** Which stop the camera comes from and goes to at p, and how far along the flight it is. */
  const flightAt = (q: number) => {
    const b = clamp(Math.ceil(q - 1e-6), 0, STOPS - 1);
    const a = Math.max(0, b - 1);
    const [f0, f1] = FLIGHT[b];
    const k = b === 0 ? 1 : E.io(seg(q - a, f0, f1));
    return { a, b, k };
  };

  const placeCamera = (time: number) => {
    const { a, b, k } = flightAt(p);
    const A = L.shots[a];
    const B = L.shots[b];
    camFor(A, camA);
    camFor(B, camB);
    look.lerpVectors(camA.look, camB.look, k);
    if (B.via) {
      // a swoop: a quadratic path through a point near the given one
      via.set(B.via[0], B.via[1], B.via[2]);
      const u = 1 - k;
      camera.position
        .copy(camA.pos)
        .multiplyScalar(u * u)
        .addScaledVector(via, 2 * u * k)
        .addScaledVector(camB.pos, k * k);
    } else {
      camera.position.lerpVectors(camA.pos, camB.pos, k);
      camera.position.y += Math.sin(k * Math.PI) * (B.arc ?? 0);
    }
    focusNow = lerp(camA.focus, camB.focus, k);
    apNow = lerp(A.ap, B.ap, k);
    dimNow = lerp(A.dim, B.dim, k);
    // At rest it breathes and leans with the pointer.
    pointerSmooth.lerp(pointer, 0.05);
    const yaw = Math.sin(time * 0.13) * 0.022 + pointerSmooth.x * 0.05;
    const pitch = Math.sin(time * 0.097 + 1.3) * 0.014 - pointerSmooth.y * 0.035;
    const off = camera.position.clone().sub(look);
    off.applyAxisAngle(WORLD_UP, yaw);
    right.crossVectors(off, WORLD_UP).normalize();
    off.applyAxisAngle(right, pitch);
    camera.position.copy(look).add(off);
    camera.lookAt(look);
    const dist = off.length();
    camera.near = Math.max(0.1, dist * 0.12);
    camera.far = dist * 6 + 20;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // the haze sits behind what the camera looks at
    camera.getWorldDirection(dir);
    haze.position.copy(look).addScaledVector(dir, 5);
    haze.quaternion.copy(camera.quaternion);
    haze.scale.setScalar(dist * 2.2);
    (haze.material as THREE.ShaderMaterial).uniforms.intensity.value = 0.09;
  };

  // ---------- the poses ----------
  const qFlat = new THREE.Quaternion();
  const curve = (t: number, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, out: THREE.Vector3) => {
    const u = 1 - t;
    return out
      .copy(a)
      .multiplyScalar(u * u * u)
      .addScaledVector(b, 3 * u * u * t)
      .addScaledVector(c, 3 * u * t * t)
      .addScaledVector(d, t * t * t);
  };
  const paneFoot = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const flyFrom = openings.map(() => ({ pose: null as Pose | null }));
  const closePose = (j: number, out: Pose) => {
    const fit = tall ? [0.94, 0.7] : [0.6, 0.78];
    const visH = 2 * CLOSE_D * tanH();
    const visW = visH * camera.aspect;
    const pp = papers[j];
    const s = Math.min((fit[0] * visW) / pp.w, (fit[1] * visH) / pp.h);
    camera.getWorldDirection(dir);
    const cy = tall ? 0.42 : 0.46;
    upV.set(0, 1, 0).applyQuaternion(camera.quaternion);
    tmp.copy(camera.position).addScaledVector(dir, CLOSE_D).addScaledVector(upV, (0.5 - cy) * visH);
    const e = new THREE.Euler().setFromQuaternion(camera.quaternion, "YXZ");
    out.x = tmp.x;
    out.y = tmp.y;
    out.z = tmp.z;
    out.rx = e.x;
    out.ry = e.y;
    out.rz = e.z;
    out.s = s;
    return out;
  };
  const closeOut = P(0, 0, 0);

  const place = (dt: number) => {
    // the drawing: a pool of light where the camera looks; the markups light as their step comes
    const kIn = tw(p, 0.3, 0.8);
    const kRead = (i: number) => tw(p, 1.05 + i * 0.13, 1.22 + i * 0.13);
    sheetMat.uniforms.pool.value.set(look.x, 0, look.z - (p < 1.5 ? 0 : 1.2));
    sheetMat.uniforms.poolR.value = lerp(2.2, 4.5, tw(p, 1, 1.6));
    // below the panes the drawing goes dim: the panes are the light now
    sheetMat.uniforms.gain.value = lerp(0.55, 1, tw(p, 0, 0.6)) * lerp(1, 0.3, tw(p, 1.2, 1.9)) * lerp(1, 0.7, tw(p, 4, 4.6));
    // Only the markup that matters is bright: EL-001's at In, each as it lifts at Read. The others
    // stay faint until their turn, and all go faint once the panes hold the light.
    const kM = 1 - Math.exp(-dt * 8);
    markups.forEach((m, i) => {
      const lit = i === 0 ? kIn * (1 - 0.93 * tw(p, 1.35, 1.8)) : kIn * 0.07 * (1 - tw(p, 1, 1.4));
      const read = kRead(i) * (1 - 0.93 * tw(p, 1.35 + i * 0.13, 1.8 + i * 0.13));
      const want = Math.max(lit, read, 0.03 * tw(p, 0, 0.5));
      markGlow[i] = p < 1.9 ? want : lerp(markGlow[i], want, kM);
      const k = markGlow[i];
      const c = (m.material as THREE.MeshBasicMaterial).color;
      const g = 1.6 * k * lerp(1, 0.5, tw(p, 4, 4.6));
      c.setRGB(g, g * 0.92, g * 0.82);
      m.visible = k > 0.01;
    });
    pool.position.set(markAt[0].x, 0.006, markAt[0].z);
    pool.scale.setScalar(4.2);
    (pool.material as THREE.ShaderMaterial).uniforms.intensity.value = 0.28 * kIn * (1 - tw(p, 1.2, 1.8));
    const rows = Math.floor(seg(p, 0.45, 0.95) * exportRowCount + 1e-4);
    if (rows !== expRows) {
      expRows = rows;
      expTex.redraw(drawExport(rows));
    }

    // the shown state follows the visitor's a moment later
    if (changedAt >= 0 && now - changedAt > 0.45) {
      changedAt = -1;
      approved.forEach((a, i) => (shownApproved[i] = a));
      shownFront = front;
    }

    // the panes
    const kQ = tw(p, 3.05, 3.7);
    const waiting = openings.map((_, i) => i).filter((i) => i !== shownFront && !shownApproved[i]);
    const done = openings.map((_, i) => i).filter((i) => i !== shownFront && shownApproved[i]);
    const kXY = 1 - Math.exp(-dt * 5.5);
    openings.forEach((_, i) => {
      const want = i === shownFront ? L.front : shownApproved[i] ? L.done(done.indexOf(i)) : L.wait(waiting.indexOf(i));
      // at the visitor's step one subject: the pane forward is bright, the others wait dim
      const wantGain = i === shownFront ? 1 : shownApproved[i] ? 0.55 : 0.5;
      const q = queued[i];
      if (!q || kQ <= 0) {
        queued[i] = { ...want };
        queuedGain[i] = wantGain;
      } else {
        q.x = lerp(q.x, want.x, kXY);
        q.y = lerp(q.y, want.y, kXY);
        q.z = lerp(q.z, want.z, i === shownFront ? 1 - Math.exp(-dt * 9) : kXY);
        q.rx = lerp(q.rx, want.rx, kXY);
        q.ry = lerp(q.ry, want.ry, kXY);
        q.rz = lerp(q.rz, want.rz, kXY);
        q.s = lerp(q.s, want.s, kXY);
        queuedGain[i] = lerp(queuedGain[i], wantGain, kXY);
      }
    });
    apply(slot, L.front);
    // The checks: a sheet of light runs along the line, nearest first, and lights each pane's lamps
    // as it passes. sweepS is where it is along the line, in panes.
    const sweepS = (p - 2.1) / 0.11;
    // EL-004 fails, comes out of the line to the front in wine; the passed ones fall back, dim
    const kFlag = tw(p, 2.5, 2.88);
    const kFail = tw(p, 2.44, 2.56);
    openings.forEach((o, i) => {
      const pn = panes[i];
      const stopped = o.height === null;
      const mr = markupRects[i];
      // born flat on the drawing, the size of its markups; it stands up and rises to its place
      const start = P(markAt[i].x, 0.03, markAt[i].z, 0, ((mr.w / SHEET_PX.w) * SW) / PW, -Math.PI / 2);
      const kLift = tw(p, 1.12 + i * 0.13, 1.66 + i * 0.13);
      const row = L.line(i);
      let pose = mix(start, row, kLift);
      pose.y += Math.sin(kLift * Math.PI) * 0.5;
      pose.rx = lerp(-Math.PI / 2, 0, E.out(seg(kLift, 0.05, 0.85)));
      const checks = p >= 2.7 ? 4 : Math.floor(clamp(sweepS - i + 0.5, 0, 1) * 4 + 1e-4);
      cardStates[i].checks = p < 2.02 ? 0 : checks;
      cardStates[i].review = p >= 3.1;
      if (stopped) pose = mix(pose, L.flag, kFlag);
      else pose = mix(pose, { ...row, x: row.x + L.back.x, y: row.y + L.back.y, z: row.z + L.back.z }, kFlag);
      if (kQ > 0) pose = mix(pose, queued[i]!, kQ);
      // a press refused: it shudders
      const r = now - refusedAt[i];
      if (r < 0.7) pose.rz += Math.sin(r * 46) * 0.045 * (1 - r / 0.7);

      // the line falls back into the dark: the nearer, the brighter
      let gain = lerp(1, 1 - 0.28 * i, kLift);
      // flagged, EL-004 is the subject and at full light; the passed ones dim
      if (stopped) gain = lerp(gain, 1, kFlag);
      else gain *= lerp(1, 0.4, kFlag);
      gain = lerp(gain, queuedGain[i], kQ);
      let alpha = seg(kLift, 0, 0.35);
      let fly = 0;
      // Out: the approved panes fly down their threads into the column; the stopped one hangs back
      if (stopped) {
        const kH = tw(p, 4.0, 4.6);
        pose = mix(pose, L.hang, kH);
        gain *= lerp(1, 0.75, kH);
      } else {
        fly = tw(p, 4.0 + i * 0.1, 4.42 + i * 0.1, E.io);
        if (fly <= 0 || !flyFrom[i].pose) flyFrom[i].pose = { ...pose };
        if (fly > 0) {
          const f = flyFrom[i].pose!;
          const base = tmp.set(COLUMN.x, 0.4, COLUMN.z);
          const from = new THREE.Vector3(f.x, f.y - (PH / 2) * f.s, f.z);
          const c1 = from.clone().add(new THREE.Vector3(0, -1.2, 0));
          const c2 = base.clone().add(new THREE.Vector3(0, 1.4, 0.6));
          const at = curve(fly, from, c1, c2, base, new THREE.Vector3());
          pose = { ...f, x: at.x, y: at.y + (PH / 2) * f.s * (1 - fly), z: at.z, s: f.s * lerp(1, 0.12, fly) };
          gain = lerp(gain, 2.5, fly);
          alpha *= 1 - seg(fly, 0.85, 1);
        }
      }
      apply(pn.g, pose);
      pn.g.visible = kLift > 0.001 && alpha > 0.001;
      const u = pn.mat.uniforms;
      u.gain.value = 1.25 * gain;
      u.opacity.value = alpha;
      // the rim says the state: warm while read, lime once approved, wine when stopped
      const seal = now - sealAt[i];
      const sealK = seal < 1.2 ? Math.exp(-seal * 2.2) : 0;
      const isApproved = approved[i] && p > 3.2;
      const failed = stopped ? kFail : 0;
      (u.rim.value as THREE.Color).copy(isApproved ? LIME : AMBER).lerp(WINE, failed);
      u.rimK.value = (0.55 + 0.35 * failed + (isApproved ? 0.25 : 0)) * Math.min(1, gain + 0.2) + sealK * 1.4;
      (u.glass.value as THREE.Color).copy(GLASS).lerp(WINE_GLASS, failed);
      // light catches the edge as the camera moves past
      u.glint.value = 0.5 + 0.45 * Math.sin(now * 0.3 + i * 1.9) + (pn.g.position.x - camera.position.x) * 0.05;
      // the lamps
      pn.lamps.forEach((lamp, k) => {
        const on = k < cardStates[i].checks && (!cardStates[i].review || stopped);
        lamp.visible = on && pn.g.visible;
        const lu = (lamp.material as THREE.ShaderMaterial).uniforms;
        (lu.color.value as THREE.Color).copy(stopped && k === 3 ? WINE : LIME);
        lu.intensity.value = 0.9 * Math.min(1, gain + 0.2);
      });
      // the seal's ripple
      pn.ripple.visible = seal < 1.0 && pn.g.visible;
      if (pn.ripple.visible) {
        pn.ripple.scale.setScalar(lerp(0.6, 4.2, E.out(seal)));
        const ru = (pn.ripple.material as THREE.ShaderMaterial).uniforms;
        ru.intensity.value = 1.1 * (1 - seal);
      }
      cardStates[i].approved = approved[i] && p > 3.2;
      const key = `${cardStates[i].checks}${cardStates[i].approved}${cardStates[i].review}`;
      if (key !== drawnStates[i]) {
        drawnStates[i] = key;
        paneTex[i].redraw(drawPane(i, linesTex.canvas, marksTex.canvas, cardStates[i]));
      }

      // the thread: from the opening on the drawing to the foot of the pane
      const th = threads[i];
      paneFoot.set(0, -PH / 2, 0).applyQuaternion(qFlat.setFromEuler(pn.g.rotation)).multiplyScalar(pose.s).add(pn.g.position);
      const tu = th.u;
      (tu.p0.value as THREE.Vector3).copy(openingAt[i]).setY(0.02);
      (tu.p1.value as THREE.Vector3).copy(openingAt[i]).setY(0.9);
      (tu.p2.value as THREE.Vector3).copy(paneFoot).setY(paneFoot.y - 1.1);
      (tu.p3.value as THREE.Vector3).copy(paneFoot);
      tu.to.value = kLift;
      const tc = tu.color.value as THREE.Color;
      tc.setRGB(1.0, 0.72, 0.4).lerp(WINE_THREAD, failed);
      tu.intensity.value = kLift * (1 - fly) * Math.min(1, gain + 0.15) * lerp(1, 0.7, kQ);
      tu.pulse.value = failed > 0.5 ? 0 : 1;
      th.mesh.visible = tu.intensity.value > 0.002;
    });

    // the sheet of light, running along the line
    const sweepOn = seg(p, 2.02, 2.1) * (1 - seg(p, 2.52, 2.6));
    sweep.visible = sweepOn > 0.001;
    if (sweep.visible) {
      const su = sweep.material.uniforms;
      su.intensity.value = sweepOn;
      const s = clamp(sweepS, -0.6, 3.8);
      lineDir.set(L.D.x, 0, L.D.z).normalize();
      sweep.position.copy(L.N).addScaledVector(L.D, s).addScaledVector(lineDir, -0.84);
      sweep.rotation.set(0, Math.atan2(-lineDir.z, lineDir.x), 0);
      sweep.scale.set(2.4, 3.4, 1);
    }

    // the column of light, and the pages that form in it: the light becomes paper, and once the
    // pages have formed the column goes down, so nothing washes their print
    const kCol = tw(p, 3.95, 4.5) * (1 - 0.93 * tw(p, 4.7, 5.0));
    column.visible = columnCore.visible = columnFoot.visible = kCol > 0.001;
    columnU.intensity.value = 0.55 * kCol;
    columnU.rise.value = lerp(0, 1.15, tw(p, 3.95, 4.5));
    coreU.intensity.value = 1.1 * kCol;
    coreU.rise.value = columnU.rise.value;
    (columnFoot.material as THREE.ShaderMaterial).uniforms.intensity.value = 0.4 * kCol;
    const rest = [L.cover, L.table, L.register, L.record];
    papers.forEach((pp, j) => {
      const kForm = tw(p, 4.42 + j * 0.1, 4.86 + j * 0.1, E.out);
      pp.g.visible = kForm > 0.001;
      // each page forms in the column and comes out to its place
      const born = P(COLUMN.x, rest[j].y - 0.4, COLUMN.z, 0, rest[j].s * 0.7);
      let pose = mix(born, rest[j], kForm);
      // a paper brought close (only once Out has come to rest)
      const want = j === closeWant && p > 4.95 ? 1 : 0;
      closeK[j] += (want - closeK[j]) * Math.min(1, dt * 7);
      if (Math.abs(want - closeK[j]) < 0.001) closeK[j] = want;
      if (closeK[j] > 0) {
        pose = mix(pose, closePose(j, closeOut), E.io(closeK[j]));
      }
      apply(pp.g, pose);
      const u = pp.mat.uniforms;
      u.reveal.value = kForm;
      // the report is the subject; the register and the record sit back, softer
      u.gain.value = j < 2 ? 1.0 : lerp(0.82, 0.98, closeK[j]);
      u.rimK.value = 0.18 + (1 - kForm) * 1.5;
      pp.g.renderOrder = closeK[j] > 0 ? 10 : 0;
      (pp.g.children[0] as THREE.Mesh).renderOrder = closeK[j] > 0 ? 10 : 0;
    });
    const veilK = Math.max(...closeK);
    veil.visible = veilK > 0.001;
    (veil.material as THREE.MeshBasicMaterial).opacity = 0.75 * veilK;
    const filled = openings.filter((o, i) => o.height !== null && tw(p, 4.0 + i * 0.1, 4.42 + i * 0.1) >= 0.999).length;
    if (filled !== tableRows) {
      tableRows = filled;
      tableTex.redraw(drawTablePage(filled, paperSheet, paperMarks));
    }
    const reg = Math.floor(seg(p, 4.6, 4.9) * 3 + 1e-4);
    if (reg !== registerRows) {
      registerRows = reg;
      registerTex.redraw(drawRegister(reg));
    }
    const lines = Math.floor(seg(p, 4.65, 5.0) * recordLines.length + 1e-4);
    if (lines !== recordN) {
      recordN = lines;
      recordTex.redraw(drawRecord(lines));
    }
  };

  // ---------- the frame ----------
  let slowFrames = 0;
  let frames = 0;
  const frame = (dt: number, time: number) => {
    now = time;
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
    placeCamera(time);
    place(dt);
    const closeNow = Math.max(...closeK);
    const focus = lerp(focusNow, CLOSE_D, closeNow);
    // a lens's blur is a share of the frame: it is set for the stage's height
    const ap = apNow * (tall ? 0.8 : 1);
    lens.set({ focus, aperture: ap, dim: dimNow, near: camera.near, far: camera.far, time });
    sheetMat.uniforms.time.value = time;
    threads.forEach((t) => (t.u.time.value = time));
    columnU.time.value = coreU.time.value = time;
    motes.u.time.value = time;
    motes.u.focus.value = focus;
    motes.u.aperture.value = ap;
    motes.u.pxScale.value = height * dpr;
    renderer.setRenderTarget(lens.target);
    renderer.clear();
    renderer.render(scene, camera);
    lens.render(renderer, camera, dt);
    // Keep the frame rate: step the resolution down when frames run long.
    frames++;
    if (dt > 1 / 42) slowFrames++;
    if (frames >= 90) {
      if (slowFrames > 45 && dpr > 0.75) {
        dpr = Math.max(0.75, dpr - 0.25);
        resize();
      }
      frames = 0;
      slowFrames = 0;
    }
  };

  const corner = new THREE.Vector3();
  const rectOf = (g: THREE.Object3D, w: number, h: number, out: Rect) => {
    if (!g.visible) return false;
    g.updateMatrixWorld();
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    let z = 0;
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      corner.set((sx * w) / 2, (sy * h) / 2, 0.01);
      g.localToWorld(corner);
      corner.project(camera);
      const x = (corner.x * 0.5 + 0.5) * width;
      const y = (-corner.y * 0.5 + 0.5) * height;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      z += corner.z / 4;
    }
    out.x = x0;
    out.y = y0;
    out.w = x1 - x0;
    out.h = y1 - y0;
    out.z = z;
    return true;
  };
  // The pane asked forward that has not arrived yet: its press is where it will land.
  const cardRect = (i: number, out: Rect) =>
    i === front && i !== shownFront && p > 3.5 ? rectOf(slot, PW, PH, out) : rectOf(panes[i].g, PW, PH, out);
  const paperRect = (j: number, out: Rect) => rectOf(papers[j].g, papers[j].w, papers[j].h, out);

  const dispose = () => {
    canvas.removeEventListener("webglcontextlost", lost);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh || (o as THREE.Points).isPoints) {
        m.geometry.dispose();
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
      }
    });
    textures.forEach((t) => t.dispose());
    lens.dispose();
    // the context goes now, not when the garbage collector finds it (the lost listener is gone above)
    renderer.forceContextLoss();
    renderer.dispose();
    canvas.remove();
  };

  return {
    go: (t) => {
      goal = clamp(Math.round(t), 0, STOPS - 1);
    },
    position: () => p,
    forward: () => shownFront,
    setApprovals: (a) => {
      a.forEach((x, i) => {
        if (x && !approved[i]) sealAt[i] = now;
        approved[i] = x;
      });
      changedAt = now;
    },
    setFront: (i) => {
      front = clamp(i, 0, openings.length - 1);
      // before the visitor's step, the pane forward is simply the one to show
      if (p < 3.05) shownFront = front;
      else changedAt = now;
    },
    setClose: (j) => {
      closeWant = j >= 0 && j < PAPERS ? j : -1;
    },
    refuse: (i) => {
      refusedAt[i] = now;
    },
    setPointer: (x, y) => pointer.set(clamp(x, -1, 1), clamp(y, -1, 1)),
    frame,
    cardRect,
    paperRect,
    resize,
    dispose,
  };
}
