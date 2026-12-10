// The menu's 3D: what the page opens on, and where a field's examples show. The stage
// (../../engine.ts) lends it the camera and a group at the world's origin, as it does a scene.
//
// The world: a made-up level 1 plan of the building in the drawing scene lies in the dark, in lines of
// light. Picking a drawing field lights that field's markups on it, and a pane of glass lifts off them
// with three things read off them, tied to them by a thread. Each kind of work that is not drawings
// (office work, assistants) has a frame of its own further along: a pane of glass for each of its
// examples, standing up off the floor when the field is picked. Nothing here moves on its own clock
// but the field changes, which ease in over a moment.
import * as THREE from "three";
import { drawingFields, navFields, scenes } from "@/lib/in-action";
import { glassMaterial, glowMaterial, sheetMaterial, threadMesh } from "../../fx";
import { E, clamp, lerp, rrPlane, seg, type CanvasTexture } from "../../kit";
import type { Shared, Shot } from "../../types";
import { AMBER, P, apply, mix, v3, type Pose } from "../common";
import { fieldOrigin } from "./places";
import {
  EXAMPLE_PX,
  FIELD_PX,
  FIELD_TALL_PX,
  MARKS_SCALE,
  PLAN_PX,
  drawExamplePane,
  drawFieldMarks,
  drawFieldPane,
  drawPlanLight,
  planDrawer,
  fieldAnchor,
  threadFrom,
} from "./plan";

export type MenuApi = {
  /** The navbar's field (an index in navFields), or null before one is picked. */
  setField: (f: number | null) => void;
  /** Before a pick: the field whose markups light on the plan (an index in navFields), or null. */
  setPreview: (f: number | null) => void;
};

export type MenuWorld = {
  /** The camera's shot for a field (null: the whole plan, before a pick), in the menu's coordinates. */
  shot: (field: number | null, tall: boolean) => Shot;
  /** The centre of a field's frame (the plan's for a drawing field), in the menu's coordinates. */
  origin: (field: number | null) => [number, number, number];
  place: (dt: number) => void;
  resize: () => void;
  dispose: () => void;
  api: MenuApi;
};

export type MenuModule = { createMenu: (s: Shared) => MenuWorld };

// ---------- sizes, in metres of the world ----------
const PLW = 12;
const PLH = PLW * (PLAN_PX.h / PLAN_PX.w);
const FW_WIDE = 2.1; // a drawing field's pane
const FH_WIDE = FW_WIDE * (FIELD_PX.h / FIELD_PX.w);
// on a phone the pane is wide and short (FIELD_TALL_PX), so the field's examples have room under it
const FW_TALL = 2.5;
const FH_TALL = FW_TALL * (FIELD_TALL_PX.h / FIELD_TALL_PX.w);
const paneSize = (tall: boolean) => (tall ? [FW_TALL, FH_TALL] : [FW_WIDE, FH_WIDE]);
const EW = 2.4; // an example's pane in a kind of work's frame
const EH = EW * (EXAMPLE_PX.h / EXAMPLE_PX.w);
const ROW_GAP = 0.5;
const TALL_S = 1.35; // a drawing field's pane on a phone, its scale
const COL_GAP = 0.32;
const onPlan = (px: number, py: number) => new THREE.Vector3((px / PLAN_PX.w - 0.5) * PLW, 0, (py / PLAN_PX.h - 0.5) * PLH);
const fieldSpot = fieldAnchor.map((a) => onPlan(a.x, a.y));
const threadSpot = threadFrom.map((a) => onPlan(a.x, a.y));
/** The kinds of work with a frame: their navbar index and their scenes. */
const frames = navFields.flatMap((f, n) => (f.things ? [] : [{ n, field: f, examples: scenes.filter((s) => s.field === f.id) }]));
/** A navbar index's drawing field (its index in drawingFields), or -1. */
const drawingOf = (f: number | null) => (f === null ? -1 : drawingFields.indexOf(navFields[f]));

/** The plan's shot is on the building (about 5 by 5 m of the sheet, left of its title block), close
 * enough that the haze does not swallow it on a phone. */
function layout(tall: boolean, width: number) {
  // a rectangle across the middle of the frame, no wider than `most` px, from top to bottom (the stage
  // pulls its bottom up above the words: engine.ts setFloor)
  const mid = (share: number, most: number, top: number, bottom: number): Shot["rect"] => {
    const half = Math.min(share, most / Math.max(1, width)) / 2;
    return [0.5 - half, top, 0.5 + half, bottom];
  };
  // where each example's pane rests in its frame, in the frame's coordinates: a row on the laptop, a
  // column on the phone (a row of two is too small to read there)
  // on the phone the column's middle is high enough that its lowest pane stands clear of the floor
  const colY = (n: number) => Math.max(1.3, 0.25 + ((Math.max(2, n) - 1) / 2) * (EH + COL_GAP) + EH / 2);
  const rest = (k: number, n: number): Pose =>
    tall
      ? P(0, colY(n) + ((n - 1) / 2 - k) * (EH + COL_GAP), 0, 0, 1)
      : P((k - (n - 1) / 2) * (EW + ROW_GAP), 1.3, 0.25 * Math.abs(k - (n - 1) / 2), -0.12 * (k - (n - 1) / 2), 1);
  // one pane alone is not shown larger than two side by side would be
  const span = (n: number): [number, number] =>
    tall ? [EW * 1.15, Math.max(2, n) * EH + (Math.max(2, n) - 1) * COL_GAP] : [Math.max(2, n) * EW + (Math.max(2, n) - 1) * ROW_GAP, EH];
  // A drawing field: its markups and its pane are both in view. The pane stands off the plan's south
  // edge, over the dark floor (so the words never sit on the plan), facing the camera, to the right of
  // its markups on the laptop and under them on the phone; the shot frames the two together.
  const yaw = tall ? 0.04 : 0.1;
  const pitch = tall ? 0.85 : 0.74;
  const mark: [number, number] = tall ? [1.1, 0.7] : [1.4, 1.0];
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).multiplyScalar(-1).normalize();
  const up = new THREE.Vector3().crossVectors(dir, right).normalize();
  const paneFor = (d: number): Pose => {
    const sp = fieldSpot[Math.max(0, d)];
    // on a wide screen the pane stands beside its markups, a little nearer, so the two read as one
    // subject in the middle of the frame (a pane far in front of them made the pair tall and the pane small)
    // on a phone the pane stands just under its markups on the screen, large: most of the frame's width,
    // so its smallest words are 12 px or more (a pane at the plan's south edge left them as small as
    // 5.5 px). It is placed in the screen's terms: its top a gap under the markups, then brought toward the
    // camera until its foot is clear of the floor.
    if (tall) {
      const c = sp.clone().addScaledVector(up, -(paneSize(true)[1] * TALL_S) / 2 - mark[1] - 0.45).addScaledVector(dir, 3.1);
      return P(clamp(c.x, -3.4, 1.0), c.y, c.z, yaw, TALL_S, -pitch);
    }
    return P(sp.x + 3.3, 1.4, Math.min(5.9, sp.z + 4.2), yaw, 1.3, -pitch);
  };
  const fieldShot = (d: number): Shot => {
    const pane = paneFor(d);
    const c = v3(pane);
    // the markups' place on the screen, relative to the pane, in metres across the view
    const rel = fieldSpot[Math.max(0, d)].clone().sub(c);
    const along = rel.dot(dir);
    const k = 1 / (1 - along / 12); // a little perspective: far things look smaller
    const sx = rel.dot(right) * k;
    const sy = rel.dot(up) * k;
    const fw = paneSize(tall)[0] * pane.s;
    const fh = paneSize(tall)[1] * pane.s;
    const x0 = Math.min(-fw / 2, sx - mark[0]);
    const x1 = Math.max(fw / 2, sx + mark[0]);
    const y0 = Math.min(-fh / 2, sy - mark[1]);
    const y1 = Math.max(fh / 2, sy + mark[1]);
    const at = c.clone().addScaledVector(right, (x0 + x1) / 2).addScaledVector(up, (y0 + y1) / 2);
    return {
      at: [at.x, at.y, at.z],
      yaw,
      pitch,
      fit: [x1 - x0, y1 - y0],
      rect: tall ? [0.04, 0.13, 0.96, 0.66] : mid(0.84, 1400, 0.12, 0.9),
      ap: tall ? 0.02 : 0.03,
      dim: 1,
    };
  };
  if (!tall) {
    return {
      paneFor,
      fieldShot,
      rest,
      // the first frame: the building and every field's markups (EL-001's above its north wall), in the
      // middle of the frame, large, above the words and the presses
      plan: { at: [-1.45, 0, 0.5], yaw: 0.05, pitch: 1.0, fit: [6.0, 5.6], rect: mid(0.8, 1300, 0.1, 0.9), ap: 0.016, dim: 1 } as Shot,
      // the kinds of work: their examples in the middle too, as large as the drawing fields' pairs
      work: (x: number, n: number): Shot => ({ at: [x, 1.3, 0], yaw: 0.12, pitch: 0.1, fit: span(n), rect: mid(0.7, 1150, 0.14, 0.9), ap: 0.03, dim: 1 }),
    };
  }
  return {
    paneFor,
    fieldShot,
    rest,
    // the building alone, so its rooms read at a phone's size
    plan: { at: [-1.45, 0, 1.05], yaw: 0.03, pitch: 1.05, fit: [5.9, 4.5], rect: [0.03, 0.095, 0.97, 0.62], ap: 0.01, dim: 1, free: true } as Shot,
    work: (x: number, n: number): Shot => ({ at: [x, colY(n), 0], yaw: 0.06, pitch: 0.1, fit: span(n), rect: [0.08, 0.16, 0.92, 0.56], ap: 0.03, dim: 1 }),
  };
}
type Layout = ReturnType<typeof layout>;

export function createMenu(s: Shared): MenuWorld {
  const { root } = s;
  const textures: CanvasTexture[] = [];
  const tex = (w: number, h: number, d: Parameters<Shared["tex"]>[2]) => {
    const t = s.tex(w, h, d);
    textures.push(t);
    return t;
  };

  // The ground, under the plan and every frame.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 160),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.006, 0.005, 0.006) }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(150, -0.01, 0);
  root.add(ground);

  // ---------- the plan and the drawing fields ----------
  // on a phone the plan's words are drawn larger
  let planScale = s.view.tall ? 1.25 : 1;
  const planTex = tex(PLAN_PX.w, PLAN_PX.h, planScale === 1 ? drawPlanLight : planDrawer(true, planScale));
  const planMat = sheetMaterial(planTex);
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(PLW, PLH), planMat);
  plan.name = "plan"; // the layout check reads it
  plan.rotation.x = -Math.PI / 2;
  root.add(plan);
  // two layers of markups, so one field's fade out while the next one's light
  const MW = Math.round(PLAN_PX.w * MARKS_SCALE);
  const MH = Math.round(PLAN_PX.h * MARKS_SCALE);
  const fieldLayers = [0, 1].map(() => {
    const t = tex(MW, MH, drawFieldMarks(0));
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(PLW, PLH),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: new THREE.Color(0, 0, 0) }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.005;
    m.renderOrder = 2;
    root.add(m);
    return { m, t, field: 0, k: 0 };
  });
  let layerOn = 0;
  const fieldPool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial("#ffb978"));
  fieldPool.rotation.x = -Math.PI / 2;
  fieldPool.position.y = 0.007;
  fieldPool.renderOrder = 3;
  root.add(fieldPool);
  const fieldTex = tex(FIELD_PX.w, FIELD_PX.h, drawFieldPane(0));
  const fieldMat = glassMaterial(fieldTex, FW_WIDE, FH_WIDE);
  const fieldPane = new THREE.Group();
  const fieldFace = new THREE.Mesh(rrPlane(FW_WIDE, FH_WIDE, 0.07), fieldMat);
  fieldFace.name = "field-pane"; // the layout check reads it
  fieldFace.renderOrder = 4.5;
  fieldPane.add(fieldFace);
  // the phone's pane: one of the two shows, by the screen's shape
  const fieldTallTex = tex(FIELD_TALL_PX.w, FIELD_TALL_PX.h, drawFieldPane(0, true));
  const fieldTallMat = glassMaterial(fieldTallTex, FW_TALL, FH_TALL);
  const fieldTallFace = new THREE.Mesh(rrPlane(FW_TALL, FH_TALL, 0.07), fieldTallMat);
  fieldTallFace.name = "field-pane";
  fieldTallFace.renderOrder = 4.5;
  fieldPane.add(fieldTallFace);
  root.add(fieldPane);
  const fieldThread = threadMesh();
  root.add(fieldThread.mesh);

  // ---------- each kind of work's frame ----------
  /** Each example's pane and how to draw it for the screen's shape (its words differ on a phone). */
  const exampleTex: { t: CanvasTexture; draw: (tall: boolean) => ReturnType<typeof drawExamplePane> }[] = [];
  let examplesTall = s.view.tall;
  const workFrames = frames.map(({ n, field, examples }) => {
    const [x] = fieldOrigin(n);
    const g = new THREE.Group();
    g.position.set(x, 0, 0);
    root.add(g);
    const panes = examples.map((sc) => {
      const draw = (tall: boolean) => drawExamplePane(field.name, sc.line, sc.tag, tall);
      const t = tex(EXAMPLE_PX.w, EXAMPLE_PX.h, draw(s.view.tall));
      exampleTex.push({ t, draw });
      const mat = glassMaterial(t, EW, EH);
      const face = new THREE.Mesh(rrPlane(EW, EH, 0.06), mat);
      face.renderOrder = 4.5;
      const pg = new THREE.Group();
      pg.add(face);
      g.add(pg);
      return { g: pg, mat };
    });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial("#ffb978"));
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.007;
    pool.renderOrder = 3;
    g.add(pool);
    return { n, g, panes, pool, k: 0 };
  });

  // ---------- state ----------
  let field: number | null = null;
  let preview: number | null = null;
  let drawn = -1; // the drawing field on the pane
  let litNow = -1; // the drawing field whose markups are lit
  let paneK = 0; // the pane lifted, 0 to 1
  let names = true; // the plan's own words, off while a field's pane is up
  let swapAt = -10;
  let L: Layout = layout(s.view.tall, s.view.width);
  const look = new THREE.Vector3();
  const paneFoot = new THREE.Vector3();
  const tmpV = new THREE.Vector3();
  const q = new THREE.Quaternion();

  const place = (dt: number) => {
    const now = s.view.now;
    look.copy(s.view.look);
    root.worldToLocal(look);
    planMat.uniforms.time.value = now;
    // in world coordinates, as the shader reads it
    const d = drawingOf(field);
    // on a phone with a drawing field picked, the pane stands over the plan: the plan is lit round the
    // field's markups only, so it is dark under the page's words
    const near = s.view.tall && d >= 0;
    if (near) planMat.uniforms.pool.value.copy(fieldSpot[d]).add(root.position);
    else planMat.uniforms.pool.value.set(look.x, 0, look.z).add(root.position);
    planMat.uniforms.poolR.value = near ? 2.0 : 5.5;
    // a little brighter on the first frame, where the plan is the subject
    planMat.uniforms.gain.value = field === null ? (s.view.tall ? 1.35 : 1.2) : near ? 0.7 : 1.05;

    // before a pick, the plan lights one field's markups at a time (the stage says which)
    const lit = d >= 0 ? d : field === null ? drawingOf(preview) : -1;
    // a new drawing field: the next layer takes it and lights; the other fades
    if (lit >= 0 && lit !== litNow) {
      litNow = lit;
      layerOn = 1 - layerOn;
      const on = fieldLayers[layerOn];
      if (on.field !== lit) {
        on.field = lit;
        on.t.redraw(drawFieldMarks(lit));
      }
    }
    if (d >= 0 && d !== drawn) {
      const first = drawn < 0;
      drawn = d;
      swapAt = first ? -10 : now;
      fieldTex.redraw(drawFieldPane(d));
      fieldTallTex.redraw(drawFieldPane(d, true));
    }
    const kL = 1 - Math.exp(-dt * 7);
    fieldLayers.forEach((layer, n) => {
      layer.k = lerp(layer.k, lit >= 0 && n === layerOn ? 1 : 0, kL);
      // on a phone, with the pane up, less: their small values stay clear of the bloom (1.8 left Acoustic's
      // 3380 at 4.5:1 once the short pane brought the plan nearer; 1.2 left it at 4.2)
      const g = (s.view.tall && d >= 0 ? 1.5 : 2.5) * layer.k;
      (layer.m.material as THREE.MeshBasicMaterial).color.setRGB(g, g * 0.92, g * 0.82);
      layer.m.visible = g > 0.01;
    });
    // the pane lifts off the plan where the field's markups are, as the panes did at Read; a new field
    // sends it back a little and brings it forward again with the new three things
    paneK = clamp(paneK + (d >= 0 ? dt / 1.1 : -dt / 0.6));
    const kPane = E.io(paneK);
    if (paneK > 0.3 === names) {
      names = !names;
      planTex.redraw(planDrawer(names, planScale));
    }
    const anchor = fieldSpot[Math.max(0, d >= 0 ? drawn : litNow)];
    fieldPool.position.set(anchor.x, 0.007, anchor.z);
    fieldPool.scale.setScalar(4.5);
    const kLit = Math.max(...fieldLayers.map((x) => x.k));
    // on a phone with the pane up, the plan is already lit round the markups: the pool under them is low,
    // so their small values keep a dark ground
    (fieldPool.material as THREE.ShaderMaterial).uniforms.intensity.value = Math.max((s.view.tall ? 0.06 : 0.22) * kPane, 0.14 * kLit * (s.view.tall && d >= 0 ? 0.4 : 1));
    const since = now - swapAt;
    const kNew = clamp(since / 0.55);
    const born = P(anchor.x, 0.03, anchor.z, 0, 0.3, -Math.PI / 2);
    const pose = mix(born, L.paneFor(drawn), kPane);
    pose.y += Math.sin(kPane * Math.PI) * 0.6;
    pose.rx = lerp(-Math.PI / 2, L.paneFor(drawn).rx, E.out(seg(kPane, 0.05, 0.85)));
    pose.z -= (1 - E.out(kNew)) * 0.8;
    pose.y -= (1 - E.out(kNew)) * 0.25;
    apply(fieldPane, pose);
    fieldPane.visible = kPane > 0.001;
    const tall = s.view.tall;
    fieldFace.visible = !tall;
    fieldTallFace.visible = tall;
    for (const fu of [fieldMat.uniforms, fieldTallMat.uniforms]) {
      fu.opacity.value = seg(kPane, 0, 0.3);
      fu.gain.value = 1.25 * E.io(seg(since, 0.12, 0.5));
      fu.rimK.value = 0.6 + (1 - kNew) * 0.8;
      (fu.rim.value as THREE.Color).copy(AMBER);
      fu.glint.value = 0.5 + 0.45 * Math.sin(now * 0.3 + 0.7);
    }
    // its thread, from the field's markups to the pane's edge that faces them (its top on the phone,
    // its left on the laptop), never across the pane's face
    const [FW, FH] = paneSize(tall);
    paneFoot
      .set(tall ? 0 : -FW / 2, tall ? FH / 2 : FH * 0.3, 0)
      .applyQuaternion(q.setFromEuler(fieldPane.rotation))
      .multiplyScalar(pose.s)
      .add(fieldPane.position);
    const tu = fieldThread.u;
    const from = threadSpot[Math.max(0, drawn)];
    (tu.p0.value as THREE.Vector3).copy(from).setY(0.02);
    (tu.p1.value as THREE.Vector3).copy(from).setY(0.7);
    (tu.p2.value as THREE.Vector3).copy(paneFoot).add(tall ? tmpV.set(0, 0.5, -0.3) : tmpV.set(-0.6, 0.2, 0));
    (tu.p3.value as THREE.Vector3).copy(paneFoot);
    tu.to.value = kPane * E.out(kNew);
    // on a phone the pane stands right under its markups and no thread is drawn: a thread that short
    // could only cross the markups' own words
    tu.intensity.value = tall ? 0 : kPane;
    fieldThread.mesh.visible = tu.intensity.value > 0.002;

    // the frames: a field's panes stand up off the floor, one after another, when it is picked
    for (const fr of workFrames) {
      fr.k = clamp(fr.k + (field === fr.n ? dt / 1.3 : -dt / 0.7));
      const n = fr.panes.length;
      fr.g.visible = fr.k > 0.001;
      fr.panes.forEach((pn, k) => {
        const kk = E.io(seg(fr.k, k * 0.12, 0.7 + k * 0.12));
        const rest = L.rest(k, n);
        const from = P(rest.x, 0.03, rest.z + 0.6, rest.ry, 0.5, -Math.PI / 2);
        const pose = mix(from, rest, kk);
        pose.y += Math.sin(kk * Math.PI) * 0.4;
        pose.rx = lerp(-Math.PI / 2, 0, E.out(seg(kk, 0.05, 0.85)));
        apply(pn.g, pose);
        pn.g.visible = kk > 0.001;
        const u = pn.mat.uniforms;
        u.opacity.value = seg(kk, 0, 0.3);
        u.gain.value = 1.2 * E.io(seg(kk, 0.5, 1));
        u.rimK.value = 0.6 + (1 - kk) * 0.8;
        (u.rim.value as THREE.Color).copy(AMBER);
        u.glint.value = 0.5 + 0.45 * Math.sin(now * 0.3 + k * 1.9);
      });
      fr.pool.position.set(0, 0.007, 0.6);
      fr.pool.scale.setScalar(s.view.tall ? 7 : 4 + n * 2.5);
      (fr.pool.material as THREE.ShaderMaterial).uniforms.intensity.value = 0.12 * E.io(fr.k);
    }
  };

  const shot = (f: number | null, tall: boolean): Shot => {
    const l = tall === s.view.tall ? L : layout(tall, s.view.width);
    if (f === null) return l.plan;
    if (drawingOf(f) >= 0) return l.fieldShot(drawingOf(f));
    const fr = frames.find((x) => x.n === f);
    return fr ? l.work(fieldOrigin(f)[0], fr.examples.length) : l.plan;
  };

  return {
    shot,
    origin: (f) => (f === null ? [0, 0, 0] : fieldOrigin(f)),
    place,
    resize: () => {
      L = layout(s.view.tall, s.view.width);
      const scale = s.view.tall ? 1.25 : 1;
      if (scale !== planScale) {
        planScale = scale;
        planTex.redraw(planDrawer(names, planScale));
      }
      if (s.view.tall !== examplesTall) {
        examplesTall = s.view.tall;
        for (const x of exampleTex) x.t.redraw(x.draw(examplesTall));
      }
    },
    dispose: () => textures.forEach((t) => t.dispose()),
    api: {
      setField: (f) => {
        field = f;
      },
      setPreview: (f) => {
        preview = f;
      },
    },
  };
}
