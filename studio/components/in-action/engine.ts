// The shared stage of the /in-action page: one renderer, one camera, the lens, the haze and the dust,
// the menu's 3D (the plan and each kind of work's frame), and the scenes' 3D, each loaded only when the
// visitor opens its field. See docs/in-action.md.
//
// The camera runs on a track: stop 0 is the menu (the field picked), then the open example's steps
// 1..n, then n + 1, the end of the example. The track's number p drives the scene: moving from k - 1 to
// k plays stop k over the scene's duration; Back plays it in reverse at three times the speed. The camera
// flies from one stop's shot to the next. A jump that is not a step (another field picked, from the
// menu or from inside an example, or "More examples") is one flight from wherever the camera is to the
// new field's shot.
import * as THREE from "three";
import { FOG, dust, glowMaterial } from "./fx";
import { E, canvasTex, clamp, lerp, seg, type CanvasTexture } from "./kit";
import { createLens } from "./post";
import type { MenuApi, MenuModule, MenuWorld } from "./scenes/menu/world";
import type { Rect, Shared, Shot, SoundName, World, WorldModule } from "./types";

/** A scene as the stage knows it: how many steps, how to fetch its 3D, and where it sits. */
export type ScenePlan = { steps: number; load: () => Promise<WorldModule>; at: [number, number, number] };

/** Where the visitor is: the field picked (null before a pick), the example open (null at the menu)
 * and the example's stop (0 is the field, 1..n its steps, n + 1 its end). */
export type Route = { field: number | null; scene: number | null; stop: number };

export type EngineHandle = {
  go: (route: Route) => void;
  /** The scenes to fetch and keep (the field's examples); the others are freed. */
  want: (scenes: number[]) => void;
  /** The open example's p. */
  position: () => number;
  /** The camera has landed: no step plays and no jump flies. */
  settled: () => boolean;
  /** Scene i's own p. */
  local: (i: number) => number;
  /** Scene i's 3D handle once it has loaded, else null. */
  api: (i: number) => unknown;
  /** The menu's handle once it has loaded, else null. */
  menu: () => MenuApi | null;
  setPointer: (x: number, y: number) => void;
  /** Before a pick: the field whose markups light on the plan (navbar index), or null. */
  setPreview: (f: number | null) => void;
  /** The top of the page's words at the menu, as a share of the stage's height: the menu's shots end
   * above it, so the plan or a field's pane never sits on the words. */
  setFloor: (share: number) => void;
  /** The foot of the chrome (the mark's tag and the menu row) and a 12 px gap, as a share of the
   * stage's height: a subject is fitted below it. */
  setCeiling: (share: number) => void;
  frame: (dt: number, time: number) => void;
  resize: () => void;
  dispose: () => void;
};

export function createEngine(
  host: HTMLElement,
  loadMenu: () => Promise<MenuModule>,
  plans: ScenePlan[],
  onLost: () => void,
  /** A sound the stage plays if sound is on: a flight starts (move), or a scene's own cue is passed. */
  onSound: (name: SoundName) => void = () => {},
): EngineHandle {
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

  // A warm haze behind whatever the camera looks at, and dust in the air round the scene in view.
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial("#b8764a"));
  haze.renderOrder = 1;
  scene.add(haze);
  const motes = dust(coarse ? 420 : 800);
  scene.add(motes.points);

  // ---------- size ----------
  let width = 1;
  let height = 1;
  let tall = false;
  const pointer = new THREE.Vector2();
  const pointerSmooth = new THREE.Vector2();
  const look = new THREE.Vector3();
  const view = { width, height, tall, look, now: 0 };

  // ---------- where the visitor is ----------
  let field: number | null = null;
  let preview: number | null = null;
  /** The open example (its track), or null at the menu. */
  let track: number | null = null;
  let p = 0;
  let goal = 0;

  // ---------- the menu and the scenes' 3D ----------
  const corner = new THREE.Vector3();
  const rectOf = (g: THREE.Object3D, w: number, h: number, out: Rect) => {
    if (!g.visible) return false;
    for (let a: THREE.Object3D | null = g.parent; a; a = a.parent) if (!a.visible) return false;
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
  let disposed = false;
  // A scene's canvases are drawn a few at a time, in order, within a budget per frame, then go up to
  // the GPU two a frame, all before they are first seen: building a scene never takes one long frame.
  const warm: CanvasTexture[] = [];
  const jobs: { root: THREE.Group; run: () => void }[] = [];
  const shared = (root: THREE.Group, own: CanvasTexture[]): Shared => ({
    scene,
    camera,
    root,
    tex: (w, h, d) => {
      const t = canvasTex(w, h, d, aniso, true);
      own.push(t);
      jobs.push({
        root,
        run: () => {
          if (!t.drawn) t.redraw();
          // the browser draws a canvas lazily, when it is read: read one pixel so the drawing happens
          // here, in this job's budget, not in the frame that uploads it
          t.canvas.getContext("2d")!.getImageData(0, 0, 1, 1);
          warm.push(t);
        },
      });
      return t;
    },
    later: (fn) => jobs.push({ root, run: fn }),
    rectOf,
    coarse,
    view,
  });
  /** Compiles what a group draws before it is first shown (the shaders build off the main thread where
   * the browser can), so opening a field or an example does not stall a frame. */
  const prepare = (root: THREE.Group, done: () => void) => {
    const hidden: THREE.Object3D[] = [];
    root.traverse((o) => {
      if (!o.visible) {
        hidden.push(o);
        o.visible = true;
      }
    });
    let promise: Promise<unknown>;
    // into the lens's target, as the frame draws: a program built for the screen is not the same one
    const was = renderer.getRenderTarget();
    renderer.setRenderTarget(lens.target);
    try {
      promise = renderer.compileAsync(root, camera, scene);
    } catch {
      promise = Promise.resolve();
    }
    renderer.setRenderTarget(was);
    hidden.forEach((o) => (o.visible = false));
    promise.then(() => !disposed && done(), () => !disposed && done());
  };

  const menuRoot = new THREE.Group();
  menuRoot.visible = false;
  scene.add(menuRoot);
  const menuTextures: CanvasTexture[] = [];
  let menuWorld: MenuWorld | null = null;
  let menuReady = false;
  loadMenu()
    .then((m) => {
      if (disposed) return;
      // a frame apart from the fonts' and the engine's arrival
      requestAnimationFrame(() => {
        if (disposed) return;
        // an error in building the menu drops the stage to the still, as a lost context does
        try {
          menuWorld = m.createMenu(shared(menuRoot, menuTextures));
          menuWorld.api.setField(field);
        } catch {
          onLost();
          return;
        }
        prepare(menuRoot, () => (menuReady = true));
      });
    })
    .catch(() => onLost());

  const worlds: (World | null)[] = plans.map(() => null);
  const prepared: boolean[] = plans.map(() => false);
  const loading: boolean[] = plans.map(() => false);
  const roots: THREE.Group[] = plans.map((pl) => {
    const g = new THREE.Group();
    g.position.set(...pl.at);
    g.visible = false;
    scene.add(g);
    return g;
  });
  const textures: CanvasTexture[][] = plans.map(() => []);
  // a load that comes back after its scene was freed again is dropped
  const gen: number[] = plans.map(() => 0);
  let wanted = new Set<number>();
  /** Scene i can be flown into: built, compiled and its canvases on the GPU. */
  const ready = (i: number) =>
    !!worlds[i] && prepared[i] && !jobs.some((j) => j.root === roots[i]) && !textures[i].some((t) => warm.includes(t));
  const load = (i: number) => {
    if (i < 0 || i >= plans.length || worlds[i] || loading[i]) return;
    loading[i] = true;
    const g = ++gen[i];
    plans[i]
      .load()
      .then((m) => {
        if (disposed || gen[i] !== g) return;
        // built in a frame of its own, not in the one that fetched it
        requestAnimationFrame(() => {
          if (disposed || gen[i] !== g) return;
          loading[i] = false;
          // an error in building a scene drops the stage to the still: never a camera left waiting
          try {
            worlds[i] = m.createWorld(shared(roots[i], textures[i]));
          } catch {
            onLost();
            return;
          }
          prepare(roots[i], () => {
            if (gen[i] === g) prepared[i] = true;
          });
        });
      })
      .catch(() => onLost());
  };
  /** A canvas texture let go, and its canvas set to 0 x 0: disposing a texture does not free its canvas,
   * and Safari caps the canvas memory of a tab. */
  const release = (t: CanvasTexture) => {
    t.dispose();
    t.canvas.width = 0;
    t.canvas.height = 0;
  };
  const free = (i: number) => {
    gen[i]++;
    loading[i] = false;
    prepared[i] = false;
    const w = worlds[i];
    if (!w) return;
    worlds[i] = null;
    w.dispose();
    roots[i].traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh || (o as THREE.Points).isPoints) {
        m.geometry.dispose();
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
      }
    });
    roots[i].clear();
    roots[i].visible = false;
    for (let k = jobs.length - 1; k >= 0; k--) if (jobs[k].root === roots[i]) jobs.splice(k, 1);
    for (const t of textures[i]) {
      const k = warm.indexOf(t);
      if (k >= 0) warm.splice(k, 1);
      release(t);
    }
    textures[i] = [];
  };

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
    view.width = width;
    view.height = height;
    view.tall = tall;
    menuWorld?.resize();
    worlds.forEach((w) => w?.resize?.());
  };
  resize();

  // ---------- the camera ----------
  const tanH = () => Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const dir = new THREE.Vector3();
  const right = new THREE.Vector3();
  const upV = new THREE.Vector3();
  const WORLD_UP = new THREE.Vector3(0, 1, 0);
  /** Where the camera is for a shot: its place, the point it looks at, its focus, which way is up on the
   * screen, and how much it moves at rest (0 for a drawing in focus, 1 for the rest). */
  type Cam = { pos: THREE.Vector3; look: THREE.Vector3; focus: number; up: THREE.Vector3; wob: number };
  const newCam = (): Cam => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), focus: 1, up: WORLD_UP.clone(), wob: 1 });
  const camA = newCam();
  const camB = newCam();
  const upRef = new THREE.Vector3();
  /** A drawing in focus keeps this far (px) above the words and their controls, and this far from the sides. */
  const FLAT_GAP = 24;
  const camFor = (s: Shot, origin: THREE.Vector3, out: Cam) => {
    let [x0, top, x1, y1] = s.rect;
    if (s.flat) {
      // in the middle, as large as fits between the chrome and the words (the words' top, held at rest)
      const side = Math.max(FLAT_GAP, width * 0.03) / width;
      x0 = side;
      x1 = 1 - side;
      // 16 px clear of the chrome's tags
      top = (ceiling ?? (tall ? 0.12 : 0.08)) + 16 / height;
      y1 = Math.max(0.3, flatFloor - (FLAT_GAP + (s.below ?? 0)) / height);
    }
    // the navbar (and, on a phone, the step and the tag under it) take a band at the top: a subject
    // that would reach into it is fitted below it
    const y0 = top > 0 && !s.free ? Math.max(top, ceiling ?? (tall ? 0.12 : 0.08)) : top;
    const H = Math.max(s.fit[1] / (y1 - y0), s.fit[0] / ((x1 - x0) * camera.aspect));
    const d = H / (2 * tanH());
    dir.set(Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), Math.cos(s.yaw) * Math.cos(s.pitch));
    // straight down (a floor seen from above): the floor's far side is up the screen
    if (Math.abs(dir.y) > 0.999) upRef.set(-Math.sin(s.yaw), 0, -Math.cos(s.yaw));
    else upRef.copy(WORLD_UP);
    right.crossVectors(upRef, dir).normalize();
    upV.crossVectors(dir, right).normalize();
    const ox = ((x0 + x1) / 2 - 0.5) * H * camera.aspect;
    const oy = (0.5 - (y0 + y1) / 2) * H;
    out.look.set(s.at[0], s.at[1], s.at[2]).add(origin).addScaledVector(right, -ox).addScaledVector(upV, -oy);
    out.pos.copy(out.look).addScaledVector(dir, d);
    out.focus = d;
    out.up.copy(s.flat ? upV : WORLD_UP);
    out.wob = s.flat ? 0 : 1;
  };
  /** The top of the page's words at the menu (a share of the height), and a gap above it. */
  let floor = 1;
  /** The words' top as a drawing in focus uses it: it follows `floor` except at rest, where it holds, so
   * the camera does not move when the words change under a press; it gives way at once if the words grow
   * into the drawing. */
  let flatFloor = 1;
  /** The chrome's foot and a gap (a share of the height), once the stage has measured it. */
  let ceiling: number | null = null;
  const menuShot = (): Shot => {
    const s = menuWorld!.shot(field, tall);
    const bottom = Math.min(s.rect[3], floor - (tall ? 0.015 : 0.02));
    return bottom >= s.rect[3] ? s : { ...s, rect: [s.rect[0], s.rect[1], s.rect[2], Math.max(s.rect[1] + 0.2, bottom)] };
  };
  /** The shot for the track's stop k: 0 is the menu's, for the field picked. */
  const shotAt = (k: number): { shot: Shot; origin: THREE.Vector3 } | null => {
    if (k <= 0 || track === null) return menuWorld ? { shot: menuShot(), origin: menuRoot.position } : null;
    const w = worlds[track];
    return w ? { shot: w.shots(tall)[clamp(k, 0, w.steps + 1)], origin: roots[track].position } : null;
  };
  /** The seconds and the flight share for entering the track's stop k. */
  const stepOf = (k: number) => {
    const w = track === null ? null : worlds[track];
    return { duration: w?.duration[k] ?? 2.5, flight: w?.flight[k] ?? ([0, 1] as [number, number]) };
  };
  const lastStop = () => (track === null ? 0 : plans[track].steps + 1);

  // Where the camera is, before it breathes: a jump flies from here.
  const cur = { pos: new THREE.Vector3(), look: new THREE.Vector3(), focus: 5, ap: 0.03, dim: 1, up: WORLD_UP.clone(), wob: 1 };
  let placed = false;
  const from = { pos: new THREE.Vector3(), look: new THREE.Vector3(), focus: 5, ap: 0.03, dim: 1, up: WORLD_UP.clone(), wob: 1 };
  /** A jump: how far it has flown (1 is landed) and over how many seconds. */
  let jumpK = 1;
  let jumpS = 1;
  /** A scene the camera is leaving by a jump: posed where it was until the camera is away. */
  let ghost: { i: number; p: number } | null = null;
  const jump = (seconds: number) => {
    if (!placed) return;
    from.pos.copy(cur.pos);
    from.look.copy(cur.look);
    from.focus = cur.focus;
    from.ap = cur.ap;
    from.dim = cur.dim;
    from.up.copy(cur.up);
    from.wob = cur.wob;
    jumpK = 0;
    jumpS = seconds;
  };

  const via = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  let focusNow = 5;
  let apNow = 0.03;
  let dimNow = 1;
  /** The scene the camera looks at, or -1 for the menu. */
  let viewing = -1;
  let wasFlying = false;

  const placeCamera = (time: number) => {
    const b = clamp(Math.ceil(p - 1e-6), 0, lastStop());
    const a = Math.max(0, b - 1);
    const A = shotAt(a);
    const B = shotAt(b) ?? A;
    if (!A || !B) return false;
    const [f0, f1] = stepOf(b).flight;
    const k = b === 0 ? 1 : E.io(seg(p - a, f0, f1));
    camFor(A.shot, A.origin, camA);
    camFor(B.shot, B.origin, camB);
    viewing = (k < 0.5 ? a : b) === 0 || track === null ? -1 : track;
    cur.look.lerpVectors(camA.look, camB.look, k);
    // into a drawing in focus the flight is straight: no swoop, no arc
    if (B.shot.via && b > 0 && !B.shot.flat) {
      // a swoop: a quadratic path through a point near the given one
      via.set(B.shot.via[0], B.shot.via[1], B.shot.via[2]).add(B.origin);
      const u = 1 - k;
      cur.pos
        .copy(camA.pos)
        .multiplyScalar(u * u)
        .addScaledVector(via, 2 * u * k)
        .addScaledVector(camB.pos, k * k);
    } else {
      cur.pos.lerpVectors(camA.pos, camB.pos, k);
      if (!B.shot.flat) cur.pos.y += Math.sin(k * Math.PI) * (B.shot.arc ?? 0);
    }
    cur.up.lerpVectors(camA.up, camB.up, k).normalize();
    cur.wob = lerp(camA.wob, camB.wob, k);
    // a flight starts: the camera leaves one shot for another (a step's own flight, or a jump below)
    const flying = (b > 0 && k > 0 && k < 1 && p !== goal && camA.pos.distanceToSquared(camB.pos) > 0.01) || jumpK < 1;
    if (flying && !wasFlying) onSound("move");
    wasFlying = flying;
    cur.focus = lerp(camA.focus, camB.focus, k);
    cur.ap = lerp(A.shot.ap, B.shot.ap, k);
    cur.dim = lerp(A.shot.dim, B.shot.dim, k);
    // a jump: from where the camera was to here, rising over the way
    if (jumpK < 1) {
      const j = E.io(jumpK);
      const far = from.pos.distanceTo(cur.pos);
      cur.pos.lerpVectors(from.pos, cur.pos, j);
      cur.pos.y += Math.sin(j * Math.PI) * Math.min(6, far * 0.12);
      tmp.copy(cur.look);
      cur.look.lerpVectors(from.look, tmp, j);
      cur.focus = lerp(from.focus, cur.focus, j);
      cur.ap = lerp(from.ap, cur.ap, j);
      cur.dim = lerp(from.dim, cur.dim, j);
      tmp.copy(cur.up);
      cur.up.lerpVectors(from.up, tmp, j).normalize();
      cur.wob = lerp(from.wob, cur.wob, j);
      if (j < 0.5 && ghost) viewing = ghost.i;
    }
    placed = true;
    look.copy(cur.look);
    camera.position.copy(cur.pos);
    focusNow = cur.focus;
    apNow = cur.ap;
    dimNow = cur.dim;
    // At rest it breathes and leans with the pointer, except on a drawing in focus (wob 0), where it
    // holds still so the eye can follow the work on the drawing.
    pointerSmooth.lerp(pointer, 0.05);
    const off = camera.position.clone().sub(look);
    if (cur.wob > 1e-4) {
      const yaw = (Math.sin(time * 0.13) * 0.022 + pointerSmooth.x * 0.05) * cur.wob;
      const pitch = (Math.sin(time * 0.097 + 1.3) * 0.014 - pointerSmooth.y * 0.035) * cur.wob;
      off.applyAxisAngle(cur.up, yaw);
      right.crossVectors(off, cur.up);
      if (right.lengthSq() > 1e-10) off.applyAxisAngle(right.normalize(), pitch);
      camera.position.copy(look).add(off);
    }
    camera.up.copy(cur.up);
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
    return true;
  };

  // ---------- the frame ----------
  /** The lens's focus and aperture this frame (the layout check reads them). */
  const lensNow = { focus: 5, aperture: 0.03 };
  let slowFrames = 0;
  let frames = 0;
  const frame = (dt: number, time: number) => {
    view.now = time;
    // A frame either uploads canvases or draws them, never both: on a slow phone one canvas drawn and one
    // uploaded in the same frame made it run past 100 ms.
    if (jobs.length && !warm.length) {
      const t0 = performance.now();
      do jobs.shift()!.run();
      while (jobs.length && !warm.length && performance.now() - t0 < 6);
    }
    // one large canvas a frame, or two small ones
    else for (let n = 0; n < 2 && warm.length; n++) {
      const big = warm[0].image.width * warm[0].image.height > 1e6;
      if (big && n > 0) break;
      const tx = warm.shift()!;
      renderer.initTexture(tx);
      if (big) break;
    }
    if (!menuReady || jobs.some((j) => j.root === menuRoot)) return;
    const p0 = p;
    if (p !== goal && track !== null) {
      if (goal > p) {
        const entering = Math.min(lastStop(), Math.floor(p + 1e-6) + 1);
        // never fly into a scene whose 3D has not arrived yet: wait at the field
        if (ready(track)) {
          const rush = goal - p > 1.001 ? 3 : 1;
          p = Math.min(goal, p + (dt / stepOf(entering).duration) * rush);
        }
      } else {
        const leaving = Math.max(1, Math.ceil(p - 1e-6));
        p = Math.max(goal, p - (dt / stepOf(leaving).duration) * 3);
      }
    }
    // the open scene's own sounds, as its p passes each going forward
    if (track !== null && p > p0) for (const c of worlds[track]?.sounds ?? []) if (c.at > p0 && c.at <= p) onSound(c.name);
    if (jumpK < 1) jumpK = Math.min(1, jumpK + dt / jumpS);
    if (ghost && jumpK >= 1) {
      ghost = null;
      keep();
    }
    // the words' top for a drawing in focus: it follows the words while the camera moves, and holds at
    // rest (unless the words grow into the drawing)
    const resting = p === goal && jumpK >= 1;
    if (!resting || floor < flatFloor - 2 / height) flatFloor = floor;
    if (!placeCamera(time)) return;
    // The menu shows while the camera is at a field or flying from it; an example's scene shows from
    // the moment the camera leaves for it. The rest are hidden and cost nothing.
    menuRoot.visible = p < 1 - 1e-6;
    if (menuRoot.visible) {
      menuWorld!.api.setPreview(preview);
      menuWorld!.place(dt);
    }
    worlds.forEach((w, i) => {
      const own = i === track && (p > 1e-6 || goal > 0);
      const left = ghost?.i === i && i !== track;
      roots[i].visible = !!w && (own || left);
      if (w && roots[i].visible) w.place(own ? p : ghost!.p, dt);
    });
    if (viewing >= 0) motes.points.position.copy(roots[viewing].position);
    else if (menuWorld) motes.points.position.set(...menuWorld.origin(field));
    const w = viewing >= 0 ? worlds[viewing] : null;
    const focus = w?.focus ? w.focus(focusNow) : focusNow;
    // a lens's blur is a share of the frame: it is set for the stage's height
    const ap = apNow * (tall ? 0.8 : 1);
    lensNow.focus = focus;
    lensNow.aperture = ap;
    lens.set({ focus, aperture: ap, dim: dimNow, near: camera.near, far: camera.far, time, motion: w?.motion?.() ?? 1 });
    motes.u.time.value = time;
    motes.u.focus.value = focus;
    motes.u.aperture.value = ap;
    motes.u.pxScale.value = height * dpr;
    // a scene, or a field's pane: no dust in front of what is in focus (the first frame's plan lies on
    // the floor, and the dust may drift over it)
    motes.u.clearFront.value = viewing >= 0 || field !== null ? 1 : 0;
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

  const dispose = () => {
    disposed = true;
    canvas.removeEventListener("webglcontextlost", lost);
    worlds.forEach((w) => w?.dispose());
    menuWorld?.dispose();
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh || (o as THREE.Points).isPoints) {
        m.geometry.dispose();
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
      }
    });
    textures.flat().forEach(release);
    menuTextures.forEach(release);
    lens.dispose();
    // the context goes now, not when the garbage collector finds it (the lost listener is gone above)
    renderer.forceContextLoss();
    renderer.dispose();
    canvas.remove();
  };

  /** Fetch what is wanted and the open example; free the rest (not the scene being left). */
  const keep = () => {
    for (let i = 0; i < plans.length; i++) {
      if (wanted.has(i) || i === track) load(i);
      else if ((worlds[i] || loading[i]) && ghost?.i !== i) free(i);
    }
  };

  // The layout check (tests/in-action-layout.test.mjs) sets this flag before the page loads and reads
  // the scene through it: where each text and thread lands on the screen. Nothing else reads it.
  const probe = window as unknown as { __IN_ACTION_PROBE__?: unknown };
  // subject(): the open scene's drawing in focus at its stop, as four corners on the screen (CSS px), or
  // null; flat(): whether that stop's shot is a drawing in focus
  const subjectNow = () => {
    if (track === null) return null;
    const w = worlds[track];
    const sub = w?.subject?.(Math.round(p));
    if (!sub) return null;
    sub.o.updateMatrixWorld();
    return [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ].map(([sx, sy]) => {
      corner.set(sub.x + (sx * sub.w) / 2, sub.y + (sy * sub.h) / 2, 0);
      sub.o.localToWorld(corner);
      corner.project(camera);
      return [(corner.x * 0.5 + 0.5) * width, (-corner.y * 0.5 + 0.5) * height];
    });
  };
  const flatNow = () => !!shotAt(Math.round(p))?.shot.flat && track !== null && Math.round(p) > 0;
  if (probe.__IN_ACTION_PROBE__ === true)
    probe.__IN_ACTION_PROBE__ = { scene, camera, size: () => [width, height], lens: () => lensNow, subject: subjectNow, flat: flatNow };

  return {
    go: (r) => {
      const fieldChanged = r.field !== field;
      field = r.field;
      menuWorld?.api.setField(field);
      const scene = r.scene === null || r.scene < 0 || r.scene >= plans.length ? null : r.scene;
      const away = track !== null && p > 1e-3;
      if (scene === null && track !== null && !fieldChanged && p <= 1.001) {
        // Back from an example's first step: the flight plays back to the field
        goal = 0;
      } else if (scene !== track || (scene !== null && r.stop === 0 && p > 1.001)) {
        // another example, the menu, or back to the field from deep inside: one flight from here
        if (away) {
          jump(2.2);
          ghost = { i: track!, p };
          p = 0;
          goal = 0;
        } else if (fieldChanged) jump(1.6);
        if (ghost && ghost.i === scene) ghost = null;
        track = scene;
        if (away || track === null) p = 0;
        goal = track === null ? 0 : clamp(Math.round(r.stop), 0, lastStop());
      } else {
        if (fieldChanged && !away) jump(1.6);
        goal = track === null ? 0 : clamp(Math.round(r.stop), 0, lastStop());
      }
      keep();
    },
    want: (list) => {
      wanted = new Set(list);
      keep();
    },
    position: () => p,
    settled: () => p === goal && jumpK >= 1 && menuReady && (track === null || goal === 0 || ready(track)),
    local: (i) => (i === track ? p : ghost?.i === i ? ghost.p : 0),
    api: (i) => worlds[i]?.api ?? null,
    menu: () => (menuReady && menuWorld && !jobs.some((j) => j.root === menuRoot) ? menuWorld.api : null),
    setPointer: (x, y) => pointer.set(clamp(x, -1, 1), clamp(y, -1, 1)),
    setPreview: (f) => {
      preview = f;
    },
    setFloor: (share) => {
      floor = clamp(share, 0.3, 1);
    },
    setCeiling: (share) => {
      ceiling = clamp(share, 0.04, 0.3);
    },
    frame,
    resize,
    dispose,
  };
}
