// What the shared stage (engine.ts) and a scene's 3D (scenes/<id>/world.ts) say to each other, and what
// a scene's presses (scenes/<id>/overlay.tsx) get from the shell (stage.tsx). Types only: the shell
// imports this file without pulling three.js into the page's first scripts.
import type * as THREE from "three";
import type { CanvasTexture, Draw } from "./kit";

/** The page's six sounds (sound.ts plays them; docs/in-action.md, "Sound"). */
export type SoundName = "press" | "move" | "pass" | "ask" | "paper" | "slide";

/** A sound a scene names at a point of its own p: it plays when p passes `at` going forward. */
export type SoundCue = { at: number; name: SoundName };

/** A rectangle on the screen in CSS pixels, and its depth (smaller is nearer). */
export type Rect = { x: number; y: number; w: number; h: number; z?: number };

/** A shot: the subject's centre (in the scene's own coordinates), the camera's direction to it, the
 * subject's size and where on the screen it goes (fractions of the stage: left, top, right, bottom),
 * the focus and the dim. */
export type Shot = {
  at: [number, number, number];
  yaw: number;
  pitch: number;
  fit: [number, number];
  rect: [number, number, number, number];
  /** How soft what is off the focus plane is (the lens's aperture). */
  ap: number;
  /** 1 is full light; the cards dim the frame behind them. */
  dim: number;
  /** No band at the top to keep clear of (the first frame: the navbar is under the words then). */
  free?: boolean;
  /** A point the flight into this shot passes near (a swoop), and how high the path arcs. */
  via?: [number, number, number];
  arc?: number;
  /** A drawing in focus (a plan, a floor, a sheet being read): the camera looks at it square on, from
   * `yaw` and `pitch` (pi / 2 is straight down on a floor, its far side up the screen), holds still at rest,
   * and flies in straight (no swoop, no arc). The rectangle is the stage's own: in the middle, from the
   * chrome to 24 px above the words (`rect` is not used). */
  flat?: boolean;
  /** A drawing in focus with a press hanging below it: this much more room (px) under it. */
  below?: number;
};

/** A scene's drawing in focus at a stop: a rectangle (centre x, y and size w, h) in the plane z = 0 of
 * the object `o`. The layout check reads it through the stage's test hook. */
export type Subject = { o: THREE.Object3D; x: number; y: number; w: number; h: number };

/** What the stage lends a scene's 3D. Live values (size, the look point, the time) change every frame. */
export type Shared = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** The scene's own group, at its place in the world. Add everything to it. */
  root: THREE.Group;
  /** A canvas texture with the stage's anisotropy. The scene disposes what it makes. Its first drawing
   * runs a little later, in order, spread over frames before the scene is shown. */
  tex: (w: number, h: number, draw: Draw) => CanvasTexture;
  /** Other heavy drawing at build time (a canvas that is not a texture), queued in the same order. */
  later: (fn: () => void) => void;
  /** The rectangle on the screen of a w x h plane centred on g, or false when g is hidden. */
  rectOf: (g: THREE.Object3D, w: number, h: number, out: Rect) => boolean;
  /** A phone or a tablet: fewer particles. */
  coarse: boolean;
  view: {
    width: number;
    height: number;
    /** The stage is narrower than 0.9 of its height: the phone's layout. */
    tall: boolean;
    /** Where the camera looks, in the world. */
    look: THREE.Vector3;
    /** Seconds, the same clock as frame(). */
    now: number;
  };
};

/** A scene's 3D. Its steps are 1..steps; p is the scene's own position, from 0 (before its first step,
 * the opening card for the first scene) to steps + 1 (after its last step, the end card for the last). */
export type World<Api = unknown> = {
  steps: number;
  /** Seconds to play each step forward, index = the step entered (1..steps + 1; 0 is not used). */
  duration: number[];
  /** The camera's flight inside each step, as a share of it, same index. */
  flight: [number, number][];
  /** One shot per stop, 0..steps + 1, for the wide and the tall layout. */
  shots: (tall: boolean) => Shot[];
  /** Called on a resize, before the next place(). */
  resize?: () => void;
  /** Pose everything for p. dt is the frame's seconds. */
  place: (p: number, dt: number) => void;
  /** The lens's focus distance, given the shot's (a paper brought close pulls it). */
  focus?: (shot: number) => number;
  /** How much motion blur, 0 to 1 (0 while something rides on the camera, such as a paper brought close). */
  motion?: () => number;
  dispose: () => void;
  /** The sounds of the scene's steps: a check that passes or fails, the light becoming paper. Played by
   * the stage only when sound is on (sound.ts). */
  sounds?: SoundCue[];
  /** What the scene's own presses call (approve, bring close, pick a field...). */
  api: Api;
  /** The drawing in focus at a stop whose shot is flat, else null (for the layout check). */
  subject?: (stop: number) => Subject | null;
};

export type WorldModule<Api = unknown> = { createWorld: (s: Shared) => World<Api> };

/** What the shell gives a scene's presses. */
export type OverlayProps<Api> = {
  /** The scene's step: 0 before it, 1..n its steps, n + 1 after it. */
  step: number;
  /** The scene's 3D, once it has loaded (null in the fallback and while it loads). */
  world: () => Api | null;
  /** Called every frame with the scene's own position p while the 3D runs. Returns the unsubscribe. */
  onFrame: (fn: (p: number, now: number) => void) => () => void;
  /** A message in the small line's place, or "" to clear it. */
  say: (message: string, tone?: "stopped") => void;
  /** While set, Next does not go on and says this instead. */
  hold: (message: string | null) => void;
  /** A paper is brought close: the words and the recording's button step aside. */
  setClose: (close: boolean) => void;
  /** Under the small line, for a step's own presses (a row of choices). */
  wordsSlot: HTMLElement | null;
  /** The last input was a key (move focus only then). */
  keyboard: () => boolean;
  /** Names a sound for something the visitor did in the scene (a press of its own control, a notch of
   * its slider, a check that fails). The stage plays it only when sound is on. */
  cue: (name: SoundName) => void;
  /** The page's sound switch: a scene that holds something with sound of its own (a live game) keeps it
   * silent while this is off. */
  soundOn: boolean;
};
