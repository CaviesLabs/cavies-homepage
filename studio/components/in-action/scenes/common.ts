// Helpers shared by the scenes built after the drawing scene (email, invoice, reai): poses, the light
// palette for canvases, panes of dark glass, threads and the seal. The drawing scene keeps its own copies.
import * as THREE from "three";
import { glassMaterial, glowMaterial, sheetMaterial, threadMesh } from "../fx";
import { E, clamp, font, lerp, rr, rrPlane, seg, txt, type Ctx } from "../kit";
import type { Shared } from "../types";

// ---------- poses ----------
export type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number };
export const P = (x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0): Pose => ({ x, y, z, rx, ry, rz, s });
export const mix = (a: Pose, b: Pose, k: number): Pose => ({
  x: lerp(a.x, b.x, k),
  y: lerp(a.y, b.y, k),
  z: lerp(a.z, b.z, k),
  rx: lerp(a.rx, b.rx, k),
  ry: lerp(a.ry, b.ry, k),
  rz: lerp(a.rz, b.rz, k),
  s: lerp(a.s, b.s, k),
});
export const apply = (o: THREE.Object3D, p: Pose) => {
  o.position.set(p.x, p.y, p.z);
  o.rotation.set(p.rx, p.ry, p.rz, "YXZ");
  o.scale.setScalar(p.s);
};
export const v3 = (p: Pose) => new THREE.Vector3(p.x, p.y, p.z);

// ---------- colours ----------
/** Light on dark: what glows on a pane of glass. The canvas is black; the shader takes it as light. */
export const L = {
  text: "#f3e6d2",
  muted: "rgba(243,230,210,0.82)",
  faint: "rgba(243,230,210,0.22)",
  amber: "#ffc57e",
  lime: "#dcf59b",
  wine: "#ff5f7e",
};
export const LIME = new THREE.Color(0.75, 1.0, 0.32);
export const WINE = new THREE.Color(1.0, 0.25, 0.38);
export const AMBER = new THREE.Color(1.0, 0.7, 0.42);

// ---------- canvas helpers ----------
/** Splits a line into lines no wider than max at the given font. */
export function wrap(ctx: Ctx, s: string, f: string, max: number) {
  ctx.font = f;
  const lines: string[] = [];
  let line = "";
  for (const word of s.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
/** A pill outline with a word in it, right-aligned at x (or left-aligned with align "left"). */
export function tagPill(ctx: Ctx, s: string, x: number, y: number, tone: string, px = 30, align: "left" | "right" = "right") {
  ctx.font = font(800, px);
  const w = ctx.measureText(s).width + px * 1.3;
  const h = px * 1.85;
  const x0 = align === "right" ? x - w : x;
  rr(ctx, x0, y, w, h, h / 2);
  ctx.strokeStyle = tone;
  ctx.lineWidth = 3;
  ctx.stroke();
  txt(ctx, s, x0 + w / 2, y + h * 0.68, font(800, px), tone, "center");
  return w;
}
/** A dashed outline: a place where something will be, empty. */
export function dashed(ctx: Ctx, x: number, y: number, w: number, h: number, r = 18, tone = L.faint) {
  ctx.save();
  ctx.setLineDash([16, 12]);
  ctx.strokeStyle = tone;
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}
export { font, rr, txt };

// ---------- 3D ----------
/** A pane of dark glass with its canvas, in a group (the group's origin is the pane's centre). */
export function glassPane(s: Shared, map: THREE.Texture, w: number, h: number, r = 0.06) {
  const mat = glassMaterial(map, w, h);
  const face = new THREE.Mesh(rrPlane(w, h, r), mat);
  face.renderOrder = 4.5;
  const g = new THREE.Group();
  g.add(face);
  s.root.add(g);
  return { g, mat, face, w, h };
}
export type Pane = ReturnType<typeof glassPane>;

/** Sets a pane's light for this frame: how bright its face is, how much shows, its rim. A face with
 * words on it stays under the lens's bloom (1.0), so its words never wash out in their own glow: the rim
 * carries the light. */
export function lightPane(p: Pane, o: { gain: number; opacity: number; rim?: THREE.Color; rimK?: number; now: number; seed?: number; fade?: number }) {
  const u = p.mat.uniforms;
  // fade: the end of the example (see ending): the face goes dark and the rim goes down to a trace
  const f = o.fade ?? 1;
  u.gain.value = Math.min(o.gain, 1.0) * f;
  u.opacity.value = o.opacity;
  (u.rim.value as THREE.Color).copy(o.rim ?? AMBER);
  u.rimK.value = (o.rimK ?? 0.6) * (0.1 + 0.9 * f);
  u.glint.value = 0.5 + 0.45 * Math.sin(o.now * 0.3 + (o.seed ?? 0) * 1.9);
  p.g.visible = o.opacity > 0.002;
}

/** The end of an example: the scene's faces go dark under the end's words (their rims stay), so none of
 * its words can be read behind the page's. Passed to lightPane as fade, it also takes the rims down.
 * 1 until the scene's last step is left. */
export const ending = (p: number, steps: number) => lerp(1, 0, seg(p, steps + 0.1, steps + 0.55));

/** A point on a pane, from its canvas pixels (px of a cw x ch canvas), in the root's coordinates. */
export function onPane(p: Pane, cw: number, ch: number, px: number, py: number, out: THREE.Vector3) {
  out.set((px / cw - 0.5) * p.w, (0.5 - py / ch) * p.h, 0.01);
  p.g.updateMatrix();
  return out.applyMatrix4(p.g.matrix);
}

/** A thread of light between two points, bowing out toward the camera side (lift along `bow`). */
export function thread(s: Shared) {
  const t = threadMesh();
  s.root.add(t.mesh);
  /** bow: how the thread leaves a; bowB, how it arrives at b (the same as bow if not given). */
  const set = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    k: number,
    intensity: number,
    color: THREE.Color,
    bow = new THREE.Vector3(0, 0, 0.6),
    bowB?: THREE.Vector3,
  ) => {
    const u = t.u;
    (u.p0.value as THREE.Vector3).copy(a);
    (u.p1.value as THREE.Vector3).copy(a).add(bow);
    (u.p2.value as THREE.Vector3).copy(b).add(bowB ?? bow);
    (u.p3.value as THREE.Vector3).copy(b);
    u.to.value = clamp(k);
    (u.color.value as THREE.Color).copy(color);
    u.intensity.value = intensity * (k > 0 ? 1 : 0);
    u.time.value = s.view.now;
    t.mesh.visible = u.intensity.value > 0.002 && k > 0.001;
  };
  return { ...t, set };
}

/** The seal: a ring of lime light that ripples out from a pane when the visitor presses. It spreads
 * just behind the pane, so its light shows round the pane's edge and never over its words. */
export function seal(parent: THREE.Object3D, color: THREE.ColorRepresentation = LIME) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial(color, 0.5));
  m.position.z = -0.04;
  // drawn before the glass (4.5), so the glass covers it: its light shows round the edge only
  m.renderOrder = 4;
  m.visible = false;
  parent.add(m);
  return (since: number, size: number) => {
    m.visible = since >= 0 && since < 1;
    if (!m.visible) return;
    m.scale.setScalar(lerp(0.4, size, E.out(since)));
    (m.material as THREE.ShaderMaterial).uniforms.intensity.value = 1.1 * (1 - since);
  };
}

/** A soft glow (a lamp, a pool on the ground). */
export function glow(s: Shared, color: THREE.ColorRepresentation, flat = false) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial(color));
  if (flat) m.rotation.x = -Math.PI / 2;
  m.renderOrder = flat ? 3 : 6;
  s.root.add(m);
  const set = (x: number, y: number, z: number, size: number, intensity: number) => {
    m.position.set(x, y, z);
    m.scale.setScalar(size);
    (m.material as THREE.ShaderMaterial).uniforms.intensity.value = intensity;
    m.visible = intensity > 0.002;
  };
  const n = new THREE.Vector3();
  return {
    m,
    set,
    /** A halo behind a pane: turned as the pane is and set back along its normal, so it never cuts
     * through a turned pane (where it did, it lit one side of the face up to a hard line). */
    behind: (p: { g: THREE.Object3D }, at: THREE.Vector3, back: number, size: number, intensity: number) => {
      m.quaternion.copy(p.g.quaternion);
      n.set(0, 0, -back).applyQuaternion(p.g.quaternion);
      set(at.x + n.x, at.y + n.y, at.z + n.z, size, intensity);
    },
  };
}

/** The floor: dark, with a faint grid of light that brightens in a pool where the camera looks. */
export function floor(s: Shared, size = 40) {
  const t = s.tex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,214,170,0.16)";
    ctx.lineWidth = 1.5;
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.moveTo(0, x);
      ctx.lineTo(w, x);
      ctx.stroke();
    }
  });
  const mat = sheetMaterial(t);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  m.rotation.x = -Math.PI / 2;
  s.root.add(m);
  return {
    mat,
    place: (gain: number) => {
      mat.uniforms.time.value = s.view.now;
      // in world coordinates, as the shader reads it
      mat.uniforms.pool.value.set(s.view.look.x, 0, s.view.look.z);
      mat.uniforms.poolR.value = 4;
      mat.uniforms.gain.value = gain;
    },
  };
}

/** A cubic Bezier point, for things that fly along a path. */
export function curve(t: number, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, out: THREE.Vector3) {
  const u = 1 - t;
  return out
    .copy(a)
    .multiplyScalar(u * u * u)
    .addScaledVector(b, 3 * u * u * t)
    .addScaledVector(c, 3 * u * t * t)
    .addScaledVector(d, t * t * t);
}
/** A pose that flies from a to b along an arc that rises by `lift`, shrinking to `endScale` of b. */
export function flyPose(a: Pose, b: Pose, k: number, lift: number, out: THREE.Vector3) {
  const pa = v3(a);
  const pb = v3(b);
  const c1 = pa.clone().add(new THREE.Vector3(0, lift, 0.4));
  const c2 = pb.clone().add(new THREE.Vector3(0, lift, 0.4));
  curve(E.io(k), pa, c1, c2, pb, out);
  const m = mix(a, b, E.io(k));
  m.x = out.x;
  m.y = out.y;
  m.z = out.z;
  return m;
}
export { seg, clamp, lerp, E };
