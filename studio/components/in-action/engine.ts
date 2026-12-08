// The shared stage of the /in-action page: one renderer, one camera, the lens, the haze and the dust,
// and the scenes' 3D, each loaded only when the visitor nears it. See docs/in-action.md.
//
// One number drives the page: p, from 0 (the opening card) to the end card. Stop k is p = k. Every
// scene owns a run of stops (lib/in-action, sceneStart) and gets its own p (0 before its first step,
// steps + 1 after its last). Moving from k - 1 to k plays stop k over its scene's duration; Back plays
// it in reverse at three times the speed. The camera flies from one stop's shot to the next.
import * as THREE from "three";
import { FOG, dust, glowMaterial } from "./fx";
import { E, canvasTex, clamp, lerp, seg, type CanvasTexture } from "./kit";
import { createLens } from "./post";
import type { Rect, Shared, Shot, World, WorldModule } from "./types";

/** A scene as the stage knows it: how many steps, and how to fetch its 3D. */
export type ScenePlan = { steps: number; load: () => Promise<WorldModule> };

export type EngineHandle = {
  go: (target: number) => void;
  /** The page's p. */
  position: () => number;
  /** Scene i's own p, from the page's. */
  local: (i: number) => number;
  /** Scene i's 3D handle once it has loaded, else null. */
  api: (i: number) => unknown;
  setPointer: (x: number, y: number) => void;
  frame: (dt: number, time: number) => void;
  resize: () => void;
  dispose: () => void;
};

/** How far apart the scenes sit in the world, so one is never seen inside another. */
const SPACING = 90;

export function createEngine(host: HTMLElement, plans: ScenePlan[], onLost: () => void): EngineHandle {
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

  // The stops: 0 the opening card, each scene's steps, the end card.
  const start: number[] = [];
  plans.forEach((s, i) => start.push(i === 0 ? 1 : start[i - 1] + plans[i - 1].steps));
  const END = 1 + plans.reduce((n, s) => n + s.steps, 0);
  const ownerOf = (stop: number) => {
    if (stop <= 0) return 0;
    for (let i = plans.length - 1; i >= 0; i--) if (stop >= start[i]) return i;
    return 0;
  };
  /** Scene i's own p for the page's q. */
  const localOf = (i: number, q: number) => clamp(q - start[i] + 1, 0, plans[i].steps + 1);
  /** Scene i's own stop for the page's stop k (0 before, steps + 1 after). */
  const stopIn = (i: number, k: number) => (k >= END ? plans[i].steps + 1 : clamp(k - start[i] + 1, 0, plans[i].steps + 1));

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
  let p = 0;
  let goal = 0;
  const pointer = new THREE.Vector2();
  const pointerSmooth = new THREE.Vector2();
  const look = new THREE.Vector3();
  const view = { width, height, tall, look, now: 0 };

  // ---------- the scenes' 3D, loaded when the visitor nears them ----------
  const worlds: (World | null)[] = plans.map(() => null);
  const loading: boolean[] = plans.map(() => false);
  const roots: THREE.Group[] = plans.map((_, i) => {
    const g = new THREE.Group();
    g.position.x = i * SPACING;
    g.visible = false;
    scene.add(g);
    return g;
  });
  const textures: CanvasTexture[][] = plans.map(() => []);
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
  const warm: CanvasTexture[] = [];
  // a load that comes back after its scene was freed again is dropped
  const gen: number[] = plans.map(() => 0);
  const load = (i: number) => {
    if (i < 0 || i >= plans.length || worlds[i] || loading[i]) return;
    loading[i] = true;
    const g = ++gen[i];
    plans[i]
      .load()
      .then((m) => {
        if (disposed || gen[i] !== g) return;
        loading[i] = false;
        const shared: Shared = {
          scene,
          camera,
          root: roots[i],
          tex: (w, h, d) => {
            const t = canvasTex(w, h, d, aniso);
            textures[i].push(t);
            return t;
          },
          rectOf,
          coarse,
          view,
        };
        worlds[i] = m.createWorld(shared);
        // its canvases go up to the GPU a few at a time before they are first seen, not all in the
        // frame where they first show
        warm.push(...textures[i]);
      })
      .catch(() => onLost());
  };
  // Freed: a scene two or more scenes from both the one in view and the goal gives back its 3D (its
  // meshes, materials and canvases). It loads again if the visitor comes back.
  const free = (i: number) => {
    gen[i]++;
    loading[i] = false;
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
    for (const t of textures[i]) {
      const k = warm.indexOf(t);
      if (k >= 0) warm.splice(k, 1);
      t.dispose();
    }
    textures[i] = [];
  };
  // Near: the scene in view and the ones a step either side of the goal.
  const nearLoad = () => {
    for (const k of [goal - 1, goal, goal + 1, Math.ceil(p)]) load(ownerOf(clamp(k, 0, END)));
    const here = ownerOf(clamp(Math.round(p), 0, END));
    const there = ownerOf(goal);
    for (let i = 0; i < plans.length; i++) if ((worlds[i] || loading[i]) && Math.abs(i - here) >= 2 && Math.abs(i - there) >= 2) free(i);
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
    worlds.forEach((w) => w?.resize?.());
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
  const camFor = (s: Shot, origin: THREE.Vector3, out: Cam) => {
    const [x0, y0, x1, y1] = s.rect;
    const H = Math.max(s.fit[1] / (y1 - y0), s.fit[0] / ((x1 - x0) * camera.aspect));
    const d = H / (2 * tanH());
    dir.set(Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), Math.cos(s.yaw) * Math.cos(s.pitch));
    right.crossVectors(dir, WORLD_UP).multiplyScalar(-1).normalize();
    upV.crossVectors(dir, right).normalize();
    const ox = ((x0 + x1) / 2 - 0.5) * H * camera.aspect;
    const oy = (0.5 - (y0 + y1) / 2) * H;
    out.look.set(s.at[0], s.at[1], s.at[2]).add(origin).addScaledVector(right, -ox).addScaledVector(upV, -oy);
    out.pos.copy(out.look).addScaledVector(dir, d);
    out.focus = d;
  };
  /** The shot for the page's stop k, and the scene it belongs to. */
  const shotAt = (k: number): { shot: Shot; i: number } | null => {
    const i = k >= END ? plans.length - 1 : ownerOf(k);
    const w = worlds[i];
    if (!w) return null;
    return { shot: w.shots(tall)[stopIn(i, k)], i };
  };
  /** The seconds and the flight share for entering the page's stop k. */
  const stepOf = (k: number) => {
    const i = k >= END ? plans.length - 1 : ownerOf(k);
    const w = worlds[i];
    const s = stopIn(i, k);
    return { duration: w?.duration[s] ?? 2.5, flight: w?.flight[s] ?? ([0, 1] as [number, number]) };
  };
  const via = new THREE.Vector3();
  let focusNow = 5;
  let apNow = 0.03;
  let dimNow = 1;
  let viewing = 0;

  const placeCamera = (time: number) => {
    const b = clamp(Math.ceil(p - 1e-6), 0, END);
    const a = Math.max(0, b - 1);
    const A = shotAt(a);
    const B = shotAt(b) ?? A;
    if (!A || !B) return false;
    const [f0, f1] = stepOf(b).flight;
    const k = b === 0 ? 1 : E.io(seg(p - a, f0, f1));
    camFor(A.shot, roots[A.i].position, camA);
    camFor(B.shot, roots[B.i].position, camB);
    viewing = k < 0.5 ? A.i : B.i;
    look.lerpVectors(camA.look, camB.look, k);
    if (B.shot.via) {
      // a swoop: a quadratic path through a point near the given one
      via.set(B.shot.via[0], B.shot.via[1], B.shot.via[2]).add(roots[B.i].position);
      const u = 1 - k;
      camera.position
        .copy(camA.pos)
        .multiplyScalar(u * u)
        .addScaledVector(via, 2 * u * k)
        .addScaledVector(camB.pos, k * k);
    } else {
      camera.position.lerpVectors(camA.pos, camB.pos, k);
      camera.position.y += Math.sin(k * Math.PI) * (B.shot.arc ?? 0);
    }
    focusNow = lerp(camA.focus, camB.focus, k);
    apNow = lerp(A.shot.ap, B.shot.ap, k);
    dimNow = lerp(A.shot.dim, B.shot.dim, k);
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
    return true;
  };

  // ---------- the frame ----------
  let slowFrames = 0;
  let frames = 0;
  const frame = (dt: number, time: number) => {
    view.now = time;
    nearLoad();
    for (let n = 0; n < 2 && warm.length; n++) renderer.initTexture(warm.shift()!);
    if (p !== goal) {
      if (goal > p) {
        const entering = Math.min(END, Math.floor(p + 1e-6) + 1);
        // never fly into a scene whose 3D has not arrived yet: wait at the stop before it
        if (worlds[entering >= END ? plans.length - 1 : ownerOf(entering)]) {
          const rush = goal - p > 1.001 ? 3 : 1;
          p = Math.min(goal, p + (dt / stepOf(entering).duration) * rush);
        }
      } else {
        const leaving = Math.max(1, Math.ceil(p - 1e-6));
        p = Math.max(goal, p - (dt / stepOf(leaving).duration) * 3);
      }
    }
    if (!placeCamera(time)) return;
    // Each scene near the camera is posed for its own p; the others are hidden and cost nothing.
    worlds.forEach((w, i) => {
      const near = w && p >= start[i] - 1 - 1e-6 && p <= start[i] + plans[i].steps + 1e-6;
      roots[i].visible = !!near;
      if (w && near) w.place(localOf(i, p), dt);
    });
    motes.points.position.copy(roots[viewing].position);
    const w = worlds[viewing];
    const focus = w?.focus ? w.focus(focusNow) : focusNow;
    // a lens's blur is a share of the frame: it is set for the stage's height
    const ap = apNow * (tall ? 0.8 : 1);
    lens.set({ focus, aperture: ap, dim: dimNow, near: camera.near, far: camera.far, time, motion: w?.motion?.() ?? 1 });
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

  const dispose = () => {
    disposed = true;
    canvas.removeEventListener("webglcontextlost", lost);
    worlds.forEach((w) => w?.dispose());
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh || (o as THREE.Points).isPoints) {
        m.geometry.dispose();
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
      }
    });
    textures.flat().forEach((t) => t.dispose());
    lens.dispose();
    // the context goes now, not when the garbage collector finds it (the lost listener is gone above)
    renderer.forceContextLoss();
    renderer.dispose();
    canvas.remove();
  };

  return {
    go: (t) => {
      goal = clamp(Math.round(t), 0, END);
      nearLoad();
    },
    position: () => p,
    local: (i) => localOf(i, p),
    api: (i) => worlds[i]?.api ?? null,
    setPointer: (x, y) => pointer.set(clamp(x, -1, 1), clamp(y, -1, 1)),
    frame,
    resize,
    dispose,
  };
}
