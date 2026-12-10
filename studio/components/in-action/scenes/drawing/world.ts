// Scene "A marked-up drawing becomes a report": its 3D, as one camera flight. A scene module: the
// stage (../../engine.ts) lends it the camera, the lens and a group to build in, and calls place(p).
// Its own p runs from 0 (the menu, Fire picked) to 6 (the end of the example); steps 1 to 5. The
// visitor's approvals, the pane forward and the paper brought close are the only other state.
//
// The world: a large drawing lies in the dark on the ground. In, the camera skims low over it to one
// markup. Read, it rises as each opening lifts off the sheet as a pane of light, tied to its place by
// a thread. Check, a sheet of light runs through the panes and lights their lamps; the fourth fails
// and sinks back. Your step, the camera closes on one pane at a time. Out, the approved panes fly down
// their threads into a column of light where the report forms; the register and the record are two
// small tabs of glass beside it. The plan of the same building, with the other fields' markups, is the
// menu's (../menu/world.ts).
import * as THREE from "three";
import { openings, outPapers } from "@/lib/in-action/drawing";
import { E, clamp, lerp, rrPlane, seg, tw, type CanvasTexture } from "../../kit";
import { columnMaterial, glassMaterial, glowMaterial, glowPaperMaterial, sheetMaterial, sweepMaterial, threadMesh } from "../../fx";
import type { Rect, Shared, Shot, SoundCue, Subject, World } from "../../types";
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
  TAB_PX,
  drawTab,
  type CardState,
} from "./textures";

const STEPS = 5; // in, read, check, your step, out
/** Seconds to play each step forward (index = the step entered; 6 is the end of the example). */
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
/** The step where the visitor approves, and the step where the papers are made. */
export const APPROVE = 4;
export const OUT = 5;

/** What the scene's presses (overlay.tsx) call. */
export type DrawingApi = {
  /** The pane that has arrived at the front (it follows setFront a moment later). */
  forward: () => number;
  setApprovals: (a: boolean[]) => void;
  /** The pane that is forward at the visitor's step. */
  setFront: (i: number) => void;
  /** The paper brought close at Out, or -1. */
  setClose: (j: number) => void;
  /** The stopped pane was pressed: it shudders. */
  refuse: (i: number) => void;
  cardRect: (i: number, out: Rect) => boolean;
  paperRect: (j: number, out: Rect) => boolean;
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
const TW = 1.15; // a tab at Out
const TH = TW * (TAB_PX.h / TAB_PX.w);
/** A point of the drawing, from sheet pixels to the ground. */
const onSheet = (px: number, py: number) =>
  new THREE.Vector3((px / SHEET_PX.w - 0.5) * SW + SX, 0, (py / SHEET_PX.h - 0.5) * SH);
const openingAt = openingRects.map((r) => onSheet(r.x + r.w / 2, r.y + r.h / 2));
const markAt = markupRects.map((r) => onSheet(r.x + r.w / 2, r.y + r.h / 2));
const COLUMN = new THREE.Vector3(0.9, 0, -2.9);
/** In, seen straight down: on the laptop the whole drawing (a part of it ran on under the words), on the
 * phone the part round the first markup (the whole sheet is too small to read there). Its centre on the
 * ground and its size (wide, tall). */
const IN_AT: [number, number, number][] = [
  [SX, 0, 0],
  [markAt[0].x - 0.3, 0, markAt[0].z - 0.22],
];
const IN_FIT: [number, number][] = [
  [SW, SH],
  [3.3, 1.5],
];

/** The panes hang in a line going away from the camera: line(0) is the nearest. At Read EL-001 is
 * nearest; at Check EL-004 comes out of the line to the front (flag) and the others fall back; at the
 * visitor's step the pane forward is in front and the line moves up one place at each approval.
 * On the laptop each rest puts its subject up and to the right, clear of the words bottom left; on
 * the phone, above the words. */
function layout(tall: boolean) {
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
      // the register and the record: two small tabs of glass beside the report
      tabs: [P(COLUMN.x - 1.75, 3.62, COLUMN.z + 1.45, 0.14, 1), P(COLUMN.x - 1.75, 3.02, COLUMN.z + 1.45, 0.14, 1)],
      shots: [
        { at: [0.2, 0, 0.2], yaw: 0.25, pitch: 1.05, fit: [13, 7.5], rect: [0, 0, 1, 1], ap: 0.018, dim: 0.6 },
        // In to Your step: the drawing in focus, square on, still and in the middle (engine.ts, `flat`). In,
        // straight down on the first markup; then each pane as it is read, checked and approved
        { at: IN_AT[0], yaw: 0, pitch: Math.PI / 2, fit: IN_FIT[0], rect: [0, 0, 1, 1], ap: 0.032, dim: 1, flat: true },
        { at: [N.x, N.y, N.z], yaw: line(0).ry, pitch: 0, fit: [PW, PH], rect: [0, 0, 1, 1], ap: 0.06, dim: 1, flat: true },
        { at: [flag.x, flag.y, flag.z], yaw: flag.ry, pitch: 0, fit: [PW, PH], rect: [0, 0, 1, 1], ap: 0.065, dim: 1, flat: true },
        { at: [front.x, front.y, front.z], yaw: front.ry, pitch: 0, fit: [PW, PH], rect: [0, 0, 1, 1], ap: 0.065, dim: 1, flat: true, below: 36 },
        { at: [(cover.x + table.x) / 2, 2.95, (cover.z + table.z) / 2], yaw: -0.04, pitch: 0.06, fit: [4.15, 2.7], rect: [0.42, 0.06, 0.96, 0.7], ap: 0.028, dim: 1, arc: 0.8 },
        { at: [COLUMN.x, 2.2, COLUMN.z + 0.5], yaw: -0.35, pitch: 0.42, fit: [15, 8], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.55, arc: 1.2 },
      ] as Shot[],
    };
  }
  const N = new THREE.Vector3(0, 2.4, 1.4);
  const D = new THREE.Vector3(-1.85, 0.6, -2.0);
  const line = (k: number) => P(N.x + D.x * k, N.y + D.y * k, N.z + D.z * k, 0.1 + 0.04 * k);
  const flag = P(N.x + 0.1, N.y, N.z + 1.3, 0.05);
  const front = P(N.x, N.y, N.z + 0.3, 0.04);
  const cover = P(COLUMN.x - 0.62, 2.0, COLUMN.z + 1.25, 0.08, 0.93);
  const table = P(COLUMN.x + 0.98, 3.24, COLUMN.z + 0.85, -0.05, 0.96);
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
    // side by side above the report, so their four corner buttons and the papers' have room
    tabs: [P(COLUMN.x - 0.95, 4.78, COLUMN.z + 1.7, 0.06, 1.0), P(COLUMN.x + 0.45, 4.78, COLUMN.z + 1.7, 0.06, 1.0)],
    shots: [
      { at: [-0.4, 0, -0.2], yaw: 0.2, pitch: 1.1, fit: [6.5, 11], rect: [0, 0, 1, 1], ap: 0.018, dim: 0.6 },
      { at: IN_AT[1], yaw: 0, pitch: Math.PI / 2, fit: IN_FIT[1], rect: [0, 0, 1, 1], ap: 0.028, dim: 1, flat: true },
      { at: [N.x, N.y, N.z], yaw: line(0).ry, pitch: 0, fit: [PW, PH], rect: [0, 0, 1, 1], ap: 0.06, dim: 0.88, flat: true },
      { at: [flag.x, flag.y, flag.z], yaw: flag.ry, pitch: 0, fit: [PW, PH], rect: [0, 0, 1, 1], ap: 0.065, dim: 1, flat: true },
      { at: [front.x, front.y, front.z], yaw: front.ry, pitch: 0, fit: [PW, PH], rect: [0, 0, 1, 1], ap: 0.065, dim: 1, flat: true, below: 36 },
      { at: [(cover.x + table.x) / 2, (cover.y + table.y) / 2, (cover.z + table.z) / 2], yaw: -0.05, pitch: 0.06, fit: [3.05, 3.4], rect: [0.03, 0.27, 0.97, 0.72], ap: 0.028, dim: 1, arc: 0.8 },
      { at: [COLUMN.x, 2.6, COLUMN.z + 0.4], yaw: -0.3, pitch: 0.4, fit: [8, 12], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.55, arc: 1.2 },
    ] as Shot[],
  };
}
type Layout = ReturnType<typeof layout>;

export function createWorld(s: Shared): World<DrawingApi> {
  const { root, camera } = s;
  const textures: CanvasTexture[] = [];
  const keep = <T extends CanvasTexture>(t: T) => (textures.push(t), t);
  const tex = (w: number, h: number, d: Parameters<Shared["tex"]>[2]) => keep(s.tex(w, h, d));

  // The ground and the drawing on it.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.006, 0.005, 0.006) }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  root.add(ground);

  // Paper versions of the drawing and its markups, for the crops on the panes and in the report.
  const paperSheet = document.createElement("canvas");
  paperSheet.width = SHEET_PX.w;
  paperSheet.height = SHEET_PX.h;
  s.later(() => drawSheet(paperSheet.getContext("2d")!, SHEET_PX.w, SHEET_PX.h));
  const paperMarks = document.createElement("canvas");
  paperMarks.width = SHEET_PX.w;
  paperMarks.height = SHEET_PX.h;
  s.later(() => drawMarkups(paperMarks.getContext("2d")!, SHEET_PX.w, SHEET_PX.h));

  const linesTex = tex(SHEET_PX.w, SHEET_PX.h, drawSheetLight);
  const sheetMat = sheetMaterial(linesTex);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), sheetMat);
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.x = SX;
  root.add(sheet);

  // The markups, in light, one quad per opening, so each can light on its own.
  const marksTex = tex(SHEET_PX.w, SHEET_PX.h, drawMarkupsLight);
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
    root.add(m);
    return m;
  });
  const markGlow = markupRects.map(() => 0);
  // a pool of light under the markup the camera looks at
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial("#ffb978"));
  pool.rotation.x = -Math.PI / 2;
  // under the markups, so their dark label gaps stay dark and the values read
  pool.position.y = 0.002;
  pool.renderOrder = 1;
  root.add(pool);

  // The export, lying off to the side in the dark, in light on glass: far, dim and soft.
  // what each canvas below was built showing: the scene's first frame draws none of them again
  let expRows = 0;
  const expTex = tex(EXPORT_PX.w, EXPORT_PX.h, drawExport(0));
  const expMat = glassMaterial(expTex, XW, XH);
  expMat.uniforms.gain.value = 0.5;
  expMat.uniforms.rimK.value = 0.25;
  const exp = new THREE.Mesh(rrPlane(XW, XH, 0.05), expMat);
  exp.rotation.set(-Math.PI / 2, 0, -0.08);
  exp.position.set(SX + SW / 2 + 2.9, 0.01, 0.4);
  root.add(exp);

  // ---------- the panes ----------
  const cardStates: CardState[] = openings.map(() => ({ checks: 0, approved: false, review: false }));
  const drawnStates = cardStates.map((c) => `${c.checks}${c.approved}${c.review}`);
  // the panes' crops are the drawing in the same light as the sheet in the scene
  const paneTex = openings.map((_, i) => tex(PANE_PX.w, PANE_PX.h, drawPane(i, linesTex.canvas, marksTex.canvas, cardStates[i])));
  const LIME = new THREE.Color(0.75, 1.0, 0.32);
  const WINE = new THREE.Color(1.0, 0.25, 0.38);
  const AMBER = new THREE.Color(1.0, 0.7, 0.42);
  const GLASS = new THREE.Color(0.016, 0.013, 0.016);
  const WINE_GLASS = new THREE.Color(0.05, 0.008, 0.016);
  const WINE_THREAD = new THREE.Color(1.0, 0.22, 0.34);
  /** A pane that is not the subject: its rim and a faint glow, no bright text, until it comes forward. */
  const QUIET = 0.04;
  const lineDir = new THREE.Vector3();
  // where the pane forward will be: its press waits there while the pane is still coming
  const slot = new THREE.Object3D();
  root.add(slot);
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
    // behind the glass: its light rings the pane's edge, never over its words
    ripple.position.z = -0.04;
    ripple.renderOrder = 4; // before the glass (4.5), which covers it
    ripple.visible = false;
    g.add(ripple);
    root.add(g);
    return { g, mat, lamps, ripple };
  });
  const threads = openings.map(() => {
    const t = threadMesh();
    root.add(t.mesh);
    return t;
  });
  /** How much of each pane's face shows: 1 for the subject, QUIET for the rest (smoothed). */
  const face = openings.map(() => 1);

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
  let p = 0;

  // The sheet of light that runs the checks.
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sweepMaterial());
  sweep.renderOrder = 8;
  root.add(sweep);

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
  root.add(column, columnCore, columnFoot);
  const columnU = column.material.uniforms;
  const coreU = columnCore.material.uniforms;

  let tableRows = 0;
  const tableTex = tex(PAGE_PX.w, PAGE_PX.h, drawTablePage(0, paperSheet, paperMarks));
  let registerRows = 0;
  const registerTex = tex(REGISTER_PX.w, REGISTER_PX.h, drawRegister(0));
  let recordN = 0;
  const recordTex = tex(RECORD_PX.w, RECORD_PX.h, drawRecord(0));
  const coverTex = tex(PAGE_PX.w, PAGE_PX.h, drawCover);
  const page = (t: THREE.Texture, w: number, h: number) => {
    const mat = glowPaperMaterial(t, w, h);
    const m = new THREE.Mesh(rrPlane(w, h, 0.03), mat);
    const g = new THREE.Group();
    g.add(m);
    root.add(g);
    return { g, mat, w, h };
  };
  const papers = [page(coverTex, GW, GH), page(tableTex, GW, GH), page(registerTex, RW, RH), page(recordTex, DW, DH)];
  // their tabs: small panes of dark glass with the paper's name in light
  const tabs = outPapers.slice(2).map((o) => {
    const t = tex(TAB_PX.w, TAB_PX.h, drawTab(o.tab!.title, o.tab!.file));
    const mat = glassMaterial(t, TW, TH);
    const m = new THREE.Mesh(rrPlane(TW, TH, 0.04), mat);
    m.renderOrder = 4.5;
    const g = new THREE.Group();
    g.add(m);
    root.add(g);
    return { g, mat };
  });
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

  // ---------- size ----------
  let L: Layout = layout(s.view.tall);
  const resize = () => {
    L = layout(s.view.tall);
    queued.fill(null);
  };

  // ---------- the poses ----------
  const qFlat = new THREE.Quaternion();
  const dir = new THREE.Vector3();
  const upV = new THREE.Vector3();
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
  const tanH = () => Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  /** In front of the camera, in the root's coordinates. */
  const closePose = (j: number, out: Pose) => {
    const tall = s.view.tall;
    const fit = tall ? [0.94, 0.7] : [0.6, 0.78];
    const visH = 2 * CLOSE_D * tanH();
    const visW = visH * camera.aspect;
    const pp = papers[j];
    const sc = Math.min((fit[0] * visW) / pp.w, (fit[1] * visH) / pp.h);
    camera.getWorldDirection(dir);
    const cy = tall ? 0.42 : 0.46;
    upV.set(0, 1, 0).applyQuaternion(camera.quaternion);
    tmp.copy(camera.position).addScaledVector(dir, CLOSE_D).addScaledVector(upV, (0.5 - cy) * visH);
    root.worldToLocal(tmp);
    const e = new THREE.Euler().setFromQuaternion(camera.quaternion, "YXZ");
    out.x = tmp.x;
    out.y = tmp.y;
    out.z = tmp.z;
    out.rx = e.x;
    out.ry = e.y;
    out.rz = e.z;
    out.s = sc;
    return out;
  };
  const closeOut = P(0, 0, 0);
  const look = new THREE.Vector3();

  const place = (pNow: number, dt: number) => {
    p = pNow;
    const now = s.view.now;
    // the end of the example: the faces go dark under the end's words (their rims stay), so none of the
    // scene's words can be read behind the page's
    const end = lerp(1, 0, seg(p, 5.1, 5.55));
    look.copy(s.view.look);
    root.worldToLocal(look);
    // the drawing: a pool of light where the camera looks; the markups light as their step comes
    const kIn = tw(p, 0.3, 0.8);
    const kRead = (i: number) => tw(p, 1.05 + i * 0.13, 1.22 + i * 0.13);
    sheetMat.uniforms.time.value = now;
    // the pool is in world coordinates: the scene's group sits at its own place in the world
    // (In: round the drawing in focus, which the camera sees square on, so its look point is not its middle;
    // on the laptop the pool takes in the whole sheet)
    const inAt = IN_AT[s.view.tall ? 1 : 0];
    if (p < 1.5) sheetMat.uniforms.pool.value.set(inAt[0], 0, inAt[2]).add(root.position);
    else sheetMat.uniforms.pool.value.set(look.x, 0, look.z - 1.2).add(root.position);
    sheetMat.uniforms.poolR.value = lerp(s.view.tall ? 2.2 : 7, 4.5, tw(p, 1, 1.6));
    // below the panes the drawing goes dim: the panes are the light now
    // While the camera looks level at a pane (Read to Your step) the drawing on the ground shows under it,
    // behind the words (a laptop) or the ticks and the arrows (a phone): it goes dark, and comes back at Out
    const under = lerp(1, 0.04, tw(p, 1.35, 1.9)) * (1 - tw(p, 4.05, 4.5)) + tw(p, 4.05, 4.5);
    sheetMat.uniforms.gain.value = lerp(0.55, 1, tw(p, 0, 0.6)) * lerp(1, 0.3, tw(p, 1.2, 1.9)) * lerp(1, 0.7, tw(p, 4, 4.6)) * lerp(1, 0.3, 1 - end) * under;
    // Only the markup that matters is bright: EL-001's at In, each as it lifts at Read. The others
    // stay faint until their turn, and all go faint once the panes hold the light.
    const kM = 1 - Math.exp(-dt * 8);
    markups.forEach((m, i) => {
      const lit = i === 0 ? kIn * (1 - 0.93 * tw(p, 1.35, 1.8)) : kIn * 0.07 * (1 - tw(p, 1, 1.4));
      // each has faded by the time Read is at rest (p 2)
      const read = kRead(i) * (1 - 0.93 * tw(p, 1.35 + i * 0.1, 1.7 + i * 0.1));
      const want = Math.max(lit, read, 0.03 * tw(p, 0, 0.5));
      markGlow[i] = p < 1.9 ? want : lerp(markGlow[i], want, kM);
      const k = markGlow[i];
      const c = (m.material as THREE.MeshBasicMaterial).color;
      const g = 1.6 * k * lerp(1, 0.5, tw(p, 4, 4.6)) * end * under;
      c.setRGB(g, g * 0.92, g * 0.82);
      // (its label's dark gap stays dark when its light is out: gone with it)
      m.visible = k > 0.01 && g > 0.01;
    });
    pool.position.set(markAt[0].x, 0.002, markAt[0].z);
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
    let redrewPane = false;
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
    const kF = 1 - Math.exp(-dt * 6);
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
      // One subject: a pane that is not it shows its rim and a faint glow only. At Read the subject is
      // the pane lifting (each in turn) and then EL-001, the nearest; at Check the pane the light runs
      // through and then EL-004; at the visitor's step the pane forward.
      const lifting = kLift > 0 && kLift < 1 && p < 2;
      const checking = p > 2.02 && p < 2.6 && Math.abs(sweepS - i) < 0.9;
      const subject =
        p < 3.05 ? (stopped && kFlag > 0.5) || (i === 0 && kFlag < 0.5) || lifting || checking : i === shownFront;
      // at Out the approved panes fly bright into the column; the stopped one hangs back, faint
      const wantFace = p > 4.001 ? (stopped ? 0.3 : 1) : subject ? 1 : QUIET;
      face[i] = p < 1.12 ? wantFace : lerp(face[i], wantFace, kF);
      let alpha = seg(kLift, 0, 0.35);
      let fly = 0;
      // Out: the approved panes fly down their threads into the column; the stopped one hangs back
      if (stopped) {
        const kH = tw(p, 4.0, 4.6);
        pose = mix(pose, L.hang, kH);
        gain *= lerp(1, 0.5, kH);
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
      u.gain.value = 1.25 * gain * face[i] * end;
      u.opacity.value = alpha;
      // the rim says the state: warm while read, lime once approved, wine when stopped
      const seal = now - sealAt[i];
      const sealK = seal < 1.2 ? Math.exp(-seal * 2.2) : 0;
      const isApproved = approved[i] && p > 3.2;
      const failed = stopped ? kFail : 0;
      (u.rim.value as THREE.Color).copy(isApproved ? LIME : AMBER).lerp(WINE, failed);
      u.rimK.value = (0.55 + 0.35 * failed + (isApproved ? 0.25 : 0)) * Math.min(1, gain + 0.2) + sealK * 0.6;
      (u.glass.value as THREE.Color).copy(GLASS).lerp(WINE_GLASS, failed);
      // light catches the edge as the camera moves past
      u.glint.value = 0.5 + 0.45 * Math.sin(now * 0.3 + i * 1.9) + (pn.g.position.x + root.position.x - camera.position.x) * 0.05;
      // the lamps
      pn.lamps.forEach((lamp, k) => {
        const on = k < cardStates[i].checks && (!cardStates[i].review || stopped);
        lamp.visible = on && pn.g.visible;
        const lu = (lamp.material as THREE.ShaderMaterial).uniforms;
        (lu.color.value as THREE.Color).copy(stopped && k === 3 ? WINE : LIME);
        lu.intensity.value = 0.9 * Math.min(1, gain + 0.2) * face[i];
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
      if (key !== drawnStates[i] && !redrewPane) {
        redrewPane = true;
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
      // only the subject's thread is bright, and only while its pane lifts: once the pane is square on in
      // the middle, the threads are a trace, so none lies bright across the page's words
      const tie = lerp(0.1, 1, clamp((face[i] - QUIET) / (1 - QUIET))) * lerp(1, 0.1, tw(p, 1.6, 1.95));
      tu.intensity.value = kLift * (1 - fly) * Math.min(1, gain + 0.15) * lerp(1, 0.7, kQ) * alpha * end * tie;
      tu.pulse.value = failed > 0.5 ? 0 : 1;
      th.mesh.visible = tu.intensity.value > 0.002;
    });

    // the sheet of light, running along the line
    const sweepOn = seg(p, 2.02, 2.1) * (1 - seg(p, 2.52, 2.6));
    sweep.visible = sweepOn > 0.001;
    if (sweep.visible) {
      const su = sweep.material.uniforms;
      su.intensity.value = sweepOn;
      const sw = clamp(sweepS, -0.6, 3.8);
      lineDir.set(L.D.x, 0, L.D.z).normalize();
      sweep.position.copy(L.N).addScaledVector(L.D, sw).addScaledVector(lineDir, -0.84);
      sweep.rotation.set(0, Math.atan2(-lineDir.z, lineDir.x), 0);
      sweep.scale.set(2.4, 3.4, 1);
    }

    // the column of light, and the pages that form in it: the light becomes paper, and once the
    // pages have formed the column goes down, so nothing washes their print
    const kCol = tw(p, 3.95, 4.5) * (1 - 0.93 * tw(p, 4.7, 5.0));
    column.visible = columnCore.visible = columnFoot.visible = kCol > 0.001;
    columnU.time.value = coreU.time.value = now;
    columnU.intensity.value = 0.55 * kCol;
    columnU.rise.value = lerp(0, 1.15, tw(p, 3.95, 4.5));
    coreU.intensity.value = 1.1 * kCol;
    coreU.rise.value = columnU.rise.value;
    (columnFoot.material as THREE.ShaderMaterial).uniforms.intensity.value = 0.4 * kCol;
    const rest = [L.cover, L.table, L.tabs[0], L.tabs[1]];
    papers.forEach((pp, j) => {
      const kForm = tw(p, 4.42 + j * 0.1, 4.86 + j * 0.1, E.out);
      // each page forms in the column and comes out to its place
      const born = P(COLUMN.x, rest[j].y - 0.4, COLUMN.z, 0, rest[j].s * 0.7);
      let pose = mix(born, rest[j], kForm);
      // a paper brought close (only once Out has come to rest)
      const want = j === closeWant && p > 4.95 && p < 5.2 ? 1 : 0;
      closeK[j] += (want - closeK[j]) * Math.min(1, dt * 7);
      if (Math.abs(want - closeK[j]) < 0.001) closeK[j] = want;
      const u = pp.mat.uniforms;
      if (j < 2) {
        pp.g.visible = kForm > 0.001;
        if (closeK[j] > 0) pose = mix(pose, closePose(j, closeOut), E.io(closeK[j]));
        apply(pp.g, pose);
        u.reveal.value = kForm;
        // under the bloom, so the white does not spill over its small words
        u.gain.value = 0.88 * end;
        u.rimK.value = 0.18 + (1 - kForm) * 1.5;
      } else {
        // The register and the record rest as small tabs of glass; brought close, the paper grows out
        // of its tab and the tab fades.
        const tab = tabs[j - 2];
        apply(tab.g, pose);
        tab.g.visible = kForm > 0.001 && closeK[j] < 0.999;
        const tu = tab.mat.uniforms;
        tu.opacity.value = kForm * (1 - closeK[j]);
        tu.gain.value = 1.1 * end;
        tu.rimK.value = 0.55 + (1 - kForm) * 1.5;
        (tu.rim.value as THREE.Color).copy(AMBER);
        tu.glint.value = 0.5 + 0.45 * Math.sin(now * 0.3 + j * 1.3);
        pp.g.visible = closeK[j] > 0.001;
        if (pp.g.visible) {
          const fromTab = { ...pose, s: (pose.s * TW) / pp.w };
          apply(pp.g, mix(fromTab, closePose(j, closeOut), E.io(closeK[j])));
        }
        // the paper forms out of its tab as it comes, as the pages formed in the column
        u.reveal.value = E.out(seg(closeK[j], 0, 0.7));
        u.gain.value = 0.98;
        u.rimK.value = 0.18;
      }
      pp.g.renderOrder = closeK[j] > 0 ? 10 : 0;
      (pp.g.children[0] as THREE.Mesh).renderOrder = closeK[j] > 0 ? 10 : 0;
    });
    const veilK = Math.max(...closeK);
    veil.visible = veilK > 0.001;
    // on the phone the papers behind sit right under the one brought close: dim them further
    (veil.material as THREE.MeshBasicMaterial).opacity = (s.view.tall ? 0.94 : 0.75) * veilK;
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

  const cardRect = (i: number, out: Rect) =>
    i === front && i !== shownFront && p > 3.5 ? s.rectOf(slot, PW, PH, out) : s.rectOf(panes[i].g, PW, PH, out);
  const paperRect = (j: number, out: Rect) =>
    j >= 2 && closeK[j] < 0.5 ? s.rectOf(tabs[j - 2].g, TW, TH, out) : s.rectOf(papers[j].g, papers[j].w, papers[j].h, out);

  const dispose = () => {
    camera.remove(veil);
    veil.geometry.dispose();
    (veil.material as THREE.Material).dispose();
    textures.forEach((t) => t.dispose());
    // the two paper canvases are this scene's own: set to 0 x 0 so Safari gets their memory back
    for (const c of [paperSheet, paperMarks]) c.width = c.height = 0;
  };

  // The sounds: a pass for each lamp the sheet of light lights at Check (sweepS above), EL-004's last lamp
  // an ask as it fails; paper as the report forms at Out.
  const sounds: SoundCue[] = openings.flatMap((o, i) =>
    [0, 1, 2, 3].map((k): SoundCue => ({ at: 2.1 + 0.11 * (i - 0.5 + (k + 1) / 4), name: o.height === null && k === 3 ? "ask" : "pass" })),
  );
  sounds.push({ at: 4.42, name: "paper" });

  return {
    steps: STEPS,
    duration: DURATION,
    flight: FLIGHT,
    sounds,
    shots: (tall) => (tall === s.view.tall ? L.shots : layout(tall).shots),
    resize,
    place,
    focus: (shot) => lerp(shot, CLOSE_D, Math.max(...closeK)),
    motion: () => 1 - Math.max(...closeK),
    dispose,
    // the drawing in focus: In, the part of the sheet round the first markup; Read, EL-001; Check,
    // EL-004; Your step, the pane forward
    subject: (stop): Subject | null => {
      const t = s.view.tall ? 1 : 0;
      if (stop === 1) return { o: sheet, x: IN_AT[t][0] - SX, y: -IN_AT[t][2], w: IN_FIT[t][0], h: IN_FIT[t][1] };
      const i = stop === 2 ? 0 : stop === 3 ? openings.findIndex((o) => o.height === null) : stop === APPROVE ? shownFront : -1;
      return i >= 0 ? { o: panes[i].g, x: 0, y: 0, w: PW, h: PH } : null;
    },
    api: {
      forward: () => shownFront,
      setApprovals: (a) => {
        a.forEach((x, i) => {
          if (x && !approved[i]) sealAt[i] = s.view.now;
          approved[i] = x;
        });
        changedAt = s.view.now;
      },
      setFront: (i) => {
        front = clamp(i, 0, openings.length - 1);
        // before the visitor's step, the pane forward is simply the one to show
        if (p < 3.05) shownFront = front;
        else changedAt = s.view.now;
      },
      setClose: (j) => {
        closeWant = j >= 0 && j < papers.length ? j : -1;
      },
      refuse: (i) => {
        refusedAt[i] = s.view.now;
      },
      cardRect,
      paperRect,
    },
  };
}

