// The consulting card's live window: a shot composed for a window, not the /in-action menu as it is.
// The stage (components/in-action/engine.ts) loads this in place of its menu scene: the same made-up
// level 1 plan in lines of light, cropped to the building (no title block, legend, boundary or north
// arrow), with no markups and no value pills. Five room names, set large in the free part of each room,
// are the only words; a warm lamp walks from room to room. The plan's own lines come from the menu's
// drawer (planDrawer, with its words off); the names here are placed on the same made-up rooms.
import * as THREE from "three";
import { glowMaterial, sheetMaterial } from "@/components/in-action/fx";
import { E, clamp, font, txt, type CanvasTexture, type Ctx } from "@/components/in-action/kit";
import { PLAN_PX, planDrawer } from "@/components/in-action/scenes/menu/plan";
import type { MenuModule, MenuWorld } from "@/components/in-action/scenes/menu/world";
import type { Shared, Shot } from "@/components/in-action/types";

// The sheet's crop: the building in its walls and a margin (sheet px). The building's outer faces run
// from (305, 495) to (1243, 1305); the overall dimension line sits at y 1335 and is left out.
const CROP = { x: 270, y: 462, w: 1008, h: 866 };
const K = 12 / PLAN_PX.w; // metres per sheet px, as in the menu
const CW = CROP.w * K;
const CH = CROP.h * K;
/** A sheet point in the plane's own coordinates (metres, the plane lying flat at the origin). */
const local = (x: number, y: number) => new THREE.Vector3((x - CROP.x - CROP.w / 2) * K, 0, (y - CROP.y - CROP.h / 2) * K);

// The rooms of the made-up plan (menu/plan.ts), in sheet px: 1 px = 10 mm from (330, 520).
const X = (mm: number) => 330 + mm / 10;
const Y = (mm: number) => 520 + mm / 10;
/** Each name sits where its room has no line, fixture or door swing. */
const NAMES = [
  { s: "OPEN OFFICE", x: X(4440), y: Y(860) },
  { s: "CORRIDOR", x: X(4000), y: Y(4100) },
  { s: "MEETING", x: X(1690), y: Y(7250) },
  { s: "KITCHEN", x: X(4780), y: Y(6250) },
  { s: "WC", x: X(8180), y: Y(5420) },
];
/** Where the lamp rests in each room, and how large its light is (metres). */
const ROOMS = [
  { x: X(4440), y: Y(1700), r: 4.4 },
  { x: X(1690), y: Y(6200), r: 2.8 },
  { x: X(4780), y: Y(6200), r: 2.6 },
  { x: X(7530), y: Y(6200), r: 2.8 },
  { x: X(3600), y: Y(4100), r: 3.2 },
];

/** The words of a window: a phone's are larger. A window more than twice as wide as it is tall (a strip of the plan) has none. */
type Words = "wide" | "tall" | "none";
const wordsFor = (w: number, h: number): Words => (w / h > 2.2 ? "none" : w / h < 1.2 && w < 560 ? "tall" : "wide");

/** The floor's own faint fill (menu/plan.ts), put back where the lines are cut for a name. */
const FILL = "rgba(246,232,212,0.04)";
/** Each name's drawn width (sheet px), for the layout check. */
const widths: Record<string, number> = {};
const drawer = (words: Words) => (ctx: Ctx, w: number, h: number) => {
  planDrawer(false)(ctx, w, h);
  if (words === "none") return;
  const size = words === "tall" ? 50 : 38;
  ctx.font = font(800, size);
  for (const n of NAMES) {
    // a gap in the lines under each name, as on a drawing: no line runs through a word
    const tw = ctx.measureText(n.s).width;
    widths[n.s] = tw;
    // on whole pixels, so the cut leaves no seam
    const [x, y, w, h] = [Math.floor(n.x - tw / 2 - 10), Math.floor(n.y - size * 0.55), Math.ceil(tw + 20), Math.ceil(size * 1.1)];
    ctx.clearRect(x, y, w, h);
    ctx.fillStyle = FILL;
    ctx.fillRect(x, y, w, h);
    txt(ctx, n.s, n.x, n.y + size * 0.36, font(800, size), "#fff4e4", "center");
  }
};

function createWindow(s: Shared): MenuWorld {
  const { root } = s;
  const textures: CanvasTexture[] = [];
  let words = wordsFor(s.view.width, s.view.height);
  const sheet = s.tex(PLAN_PX.w, PLAN_PX.h, drawer(words));
  textures.push(sheet);
  const mat = sheetMaterial(sheet);
  const geo = new THREE.PlaneGeometry(CW, CH);
  // the plane shows only the crop of the sheet
  const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    uv.setXY(i, (CROP.x + u * CROP.w) / PLAN_PX.w, 1 - (CROP.y + (1 - v) * CROP.h) / PLAN_PX.h);
  }
  uv.needsUpdate = true;
  const plan = new THREE.Mesh(geo, mat);
  plan.name = "lobby-plan";
  plan.rotation.x = -Math.PI / 2;
  // what the layout check reads: the crop's size and each name's place and size, in metres
  plan.userData.walls = [local(305, 495), local(1243, 495), local(1243, 1305), local(305, 1305)].map((v) => [v.x, v.z]);
  plan.userData.names = () => {
    const size = words === "tall" ? 50 : words === "wide" ? 38 : 0;
    return NAMES.map((n) => {
      const c = local(n.x, n.y);
      return { s: n.s, x: c.x, z: c.z, w: (widths[n.s] ?? 0) * K, h: size * 0.75 * K };
    });
  };
  root.add(plan);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.006, 0.005, 0.006) }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  root.add(ground);

  // the lamp: a warm pool of light that walks from room to room
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial("#ffb978"));
  lamp.rotation.x = -Math.PI / 2;
  lamp.position.y = 0.007;
  lamp.renderOrder = 3;
  root.add(lamp);
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  let room = 0;
  let since = 0;
  let r0 = ROOMS[0].r;
  to.copy(local(ROOMS[0].x, ROOMS[0].y));
  from.copy(to);

  const shot = (): Shot => {
    const w = Math.max(1, s.view.width);
    const h = Math.max(1, s.view.height);
    // the tag sits in a band at the top and the press in one at the bottom: the plan keeps clear of both
    // (a phone's tags are smaller, and its plan is seen more from above, so the far names stay large)
    const strip = words === "none";
    const phone = words === "tall";
    const top = strip ? 0.06 : Math.min(0.3, (phone ? 44 : 62) / h);
    const bottom = strip ? 0.94 : Math.max(0.7, 1 - (phone ? 60 : 66) / h);
    const side = strip ? 0.08 : phone ? 0.035 : Math.max(0.07, 22 / w);
    const pitch = strip ? 0.62 : phone ? 1.12 : 0.98;
    return {
      at: [0, 0, strip ? 0.4 : 0.15],
      yaw: 0.04,
      pitch,
      fit: strip ? [CW * 0.8, CH * 0.36] : [CW, CH * Math.sin(pitch) * 1.04],
      rect: [side, top, 1 - side, bottom],
      ap: 0.008,
      dim: 1,
      free: true,
    };
  };

  return {
    shot,
    origin: () => [0, 0, 0],
    place: (dt) => {
      const now = s.view.now;
      mat.uniforms.time.value = now;
      // even light over the whole crop, so every name reads alike; the lamp adds to it
      mat.uniforms.pool.value.set(0, 0, 0).add(root.position);
      mat.uniforms.poolR.value = 9;
      mat.uniforms.gain.value = 1.15;
      since += dt;
      if (since > 3.4) {
        since = 0;
        from.copy(lamp.position).setY(0);
        r0 = ROOMS[room].r;
        room = (room + 1) % ROOMS.length;
        to.copy(local(ROOMS[room].x, ROOMS[room].y));
      }
      const k = E.io(clamp(since / 1.6));
      lamp.position.lerpVectors(from, to, k).setY(0.007);
      lamp.scale.setScalar(r0 + (ROOMS[room].r - r0) * k);
      (lamp.material as THREE.ShaderMaterial).uniforms.intensity.value = 0.2;
    },
    resize: () => {
      const next = wordsFor(s.view.width, s.view.height);
      if (next !== words) {
        words = next;
        sheet.redraw(drawer(words));
      }
    },
    dispose: () => textures.forEach((t) => t.dispose()),
    api: { setField: () => {}, setPreview: () => {} },
  };
}

export const createMenu: MenuModule["createMenu"] = createWindow;
