// Helpers for the /in-action scenes. Copied, typed and trimmed from the showcase film's
// prop code (showcase/film/src/kit.js): the easing set, canvasTex, rr, bar, txt, tick,
// the rounded slab and plane geometry, and mat. Everything is procedural: no model files.
import * as THREE from "three";

export const C = {
  paper: "#f7f7f2",
  white: "#fbf9f2",
  ink: "#39292d",
  inkDeep: "#1d1416",
  muted: "#68615f",
  wine: "#69313e",
  line: "#deded5",
  lime: "#dcf59b",
  limeDeep: "#7a9a2a",
  markup: "#2f62a8",
  bars: "#d6d4ca",
};
export const SERIF = '"DM Serif Display", Georgia, serif';
export const SANS = '"Manrope Variable", "Manrope", Arial, sans-serif';

// ---------- maths ----------
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const E = {
  io: (k: number) =>
    k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
  out: (k: number) => 1 - Math.pow(1 - k, 3),
  back: (k: number) => {
    const c1 = 1.4;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
  },
};
/** Eased 0..1 between a and b. */
export const tw = (t: number, a: number, b: number, e = E.io) => e(seg(t, a, b));

// ---------- materials ----------
export function mat(
  color: THREE.ColorRepresentation,
  o: THREE.MeshStandardMaterialParameters = {},
) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.86,
    metalness: 0,
    ...o,
  });
}

// ---------- canvas textures ----------
export type Ctx = CanvasRenderingContext2D;
export type Draw = (ctx: Ctx, w: number, h: number) => void;
export type CanvasTexture = THREE.CanvasTexture & {
  redraw: (fn?: Draw) => void;
  canvas: HTMLCanvasElement;
  /** Drawn at least once (a texture made with `later` is not, until its first redraw). */
  drawn: boolean;
  /** The last drawing, so the layout check (tests/in-action-layout.test.mjs) can draw it again. */
  last: Draw;
};

/** A canvas texture. With `later`, its drawing waits for the first redraw (the stage spreads first
 * drawings over several frames). */
export function canvasTex(w: number, h: number, draw: Draw, maxAniso = 8, later = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  // A canvas drawn ahead (later) is read once so the browser draws it in its job's budget. Kept in
  // memory, that read costs the drawing only; on the GPU it waited for the GPU (50 to 120 ms a frame).
  // Drawn again during a scene, it moves to the GPU, where its upload is a copy (from memory it took
  // about 50 ms).
  let ctx = c.getContext("2d", later ? { willReadFrequently: true } : undefined)!;
  let onGpu = !later;
  if (!later) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c) as CanvasTexture;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.canvas = c;
  tex.drawn = !later;
  tex.last = draw;
  tex.redraw = (fn) => {
    if (tex.drawn && !onGpu) {
      const g = document.createElement("canvas");
      g.width = w;
      g.height = h;
      ctx = g.getContext("2d")!;
      // the canvas drawn ahead is let go now, not when the garbage collector finds it
      tex.canvas.width = 0;
      tex.canvas.height = 0;
      tex.canvas = g;
      tex.image = g;
      onGpu = true;
    }
    ctx.clearRect(0, 0, w, h);
    tex.last = fn || draw;
    tex.last(ctx, w, h);
    tex.drawn = true;
    tex.needsUpdate = true;
  };
  return tex;
}
export function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
export function bar(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
}
export function txt(
  ctx: Ctx,
  s: string,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign = "left",
) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(s, x, y);
}
export function tick(ctx: Ctx, cx: number, cy: number, s: number, color: string, lw: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.5, cy);
  ctx.lineTo(cx - s * 0.12, cy + s * 0.36);
  ctx.lineTo(cx + s * 0.52, cy - s * 0.36);
  ctx.stroke();
}
export function cross(ctx: Ctx, cx: number, cy: number, s: number, color: string, lw: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - s / 2, cy - s / 2);
  ctx.lineTo(cx + s / 2, cy + s / 2);
  ctx.moveTo(cx + s / 2, cy - s / 2);
  ctx.lineTo(cx - s / 2, cy + s / 2);
  ctx.stroke();
}
export const font = (weight: number, px: number, fam = SANS) =>
  `${weight} ${px}px ${fam}`;
export const serif = (px: number) => `italic 400 ${px}px ${SERIF}`;

// ---------- geometry ----------
function rrShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
/** A rounded plane in XY facing +Z, with UVs spanning its bounds. */
export function rrPlane(w: number, h: number, r: number) {
  const g = new THREE.ShapeGeometry(rrShape(w, h, r), 6);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++)
    uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
  return g;
}
/** A thin rounded slab spanning z 0..d, facing +Z. */
export function slabGeo(w: number, h: number, d: number, r: number) {
  const bt = Math.min(0.012, d * 0.3);
  const g = new THREE.ExtrudeGeometry(
    rrShape(w - bt * 2, h - bt * 2, Math.max(0.001, r - bt)),
    {
      depth: Math.max(0.001, d - bt * 2),
      bevelEnabled: true,
      bevelThickness: bt,
      bevelSize: bt,
      bevelSegments: 2,
      curveSegments: 6,
    },
  );
  g.translate(0, 0, bt);
  return g;
}

/** A sheet of paper: a slab body with a printed face. The group's origin is its centre. */
export function paper(
  w: number,
  h: number,
  tex: THREE.Texture | null,
  o: { d?: number; r?: number; color?: string } = {},
) {
  const { d = 0.02, r = 0.04, color = C.white } = o;
  const g = new THREE.Group();
  const body = new THREE.Mesh(slabGeo(w, h, d, r), mat(color));
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  let face: THREE.Mesh | null = null;
  if (tex) {
    face = new THREE.Mesh(
      rrPlane(w - 0.02, h - 0.02, Math.max(0.005, r - 0.01)),
      mat("#ffffff", { map: tex, roughness: 0.92 }),
    );
    face.position.z = d + 0.002;
    face.receiveShadow = true;
    g.add(face);
  }
  return { group: g, body, face };
}
