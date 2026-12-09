// Scene "A game becomes an ad you can play": its 3D. Its own p runs from 0 to 5; steps 1 to 4. The game
// is the thing followed.
//
// In: the demo's own art comes in as panes of light (two jars and the sea, cut from its first screen), with
// its store link on a card beside them. Built: the pieces fly together and a phone of dark glass forms round
// the game's first screen; under it, the one button the ad ends on, tied by a thread to the store link.
// Your step: the camera comes close on the phone; the visitor's press (overlay.tsx) puts the real demo in a
// frame over the phone's screen. Out: the phone steps back and one sheet of paper forms for each network the
// public page names, each with the size of our demo's build.
import * as THREE from "three";
import { networks } from "@/lib/in-action/playable";
import { glowPaperMaterial } from "../../fx";
import { rrPlane, tw } from "../../kit";
import type { Rect, Shared, Shot, SoundCue, World } from "../../types";
import { AMBER, E, LIME, P, apply, ending, floor, glassPane, glow, lerp, lightPane, mix, onPane, seal, seg, thread, type Pose } from "../common";
import {
  LINK_PX,
  drawLinkTall,
  PHONE_PX,
  SCREEN,
  SHEET_PX,
  drawLink,
  drawPhone,
  drawPiece,
  drawSheet,
  phoneAnchors,
  pieces,
  type Art,
} from "./textures";

const STEPS = 4; // in, built, your step, out
const DURATION = [0, 2.8, 3.0, 2.0, 3.0, 2.4];
const FLIGHT: [number, number][] = [
  [0, 1],
  [0, 0.75],
  [0.15, 0.8],
  [0, 0.75],
  [0, 0.75],
  [0, 0.9],
];
export const PLAY = 3;

export type PlayableApi = {
  /** The phone's screen on the screen: the game's frame rides on it. */
  screenRect: (out: Rect) => boolean;
  /** The Play press: the screen's upper part. */
  playRect: (out: Rect) => boolean;
  /** The game is running in its frame: the drawn screen under it goes dark. */
  setPlaying: (on: boolean) => void;
  /** A move was played: the phone's rim lands a lime seal. */
  moved: () => void;
};

// ---------- sizes, in metres ----------
const PW = 1.25;
const PH = PW * (PHONE_PX.h / PHONE_PX.w);
const SW = PW * (SCREEN.w / PHONE_PX.w);
const SH = PH * (SCREEN.h / PHONE_PX.h);
const LW = 1.7;
const LH = LW * (LINK_PX.h / LINK_PX.w);
const KW = 2.0;
const KH = KW * (SHEET_PX.h / SHEET_PX.w);
const pieceSize = pieces.map((c) => (c.w > c.h ? [1.55, (1.55 * c.h) / c.w] : [(1.3 * c.w) / c.h, 1.3]));

const on = (p: Pose, w: number, h: number, rect: Shot["rect"], o: Partial<Shot> & { turn?: number } = {}): Shot => ({
  at: [p.x, p.y, p.z],
  yaw: p.ry + (o.turn ?? 0),
  pitch: 0.04,
  fit: [w * p.s, h * p.s],
  rect,
  ap: 0.06,
  dim: 1,
  ...o,
});

function layout(tall: boolean) {
  if (!tall) {
    const phone = P(0.5, 2.45, 0, 0);
    const piece = [P(-0.75, 2.75, 0.15, 0.2), P(0.2, 2.95, -0.35, 0.04), P(0.55, 1.85, 0.35, -0.12)];
    // in the art's focus plane and facing the camera (it stood 0.35 m back and turned, and read soft),
    // its right edge inside the shot's rectangle
    const linkIn = P(1.75, 3.25, 0.04, -0.04);
    const linkBuilt = P(2.55, 3.05, -0.2, -0.3, 0.85);
    // the strips in a column, right of the words
    const sheet = (k: number) => P(1.75, 3.55 - k * 0.52, -0.3 - Math.abs(k - 2) * 0.04, -0.06);
    const sheetsAt = P(1.75, 2.51, -0.34, -0.06);
    return {
      phone,
      piece,
      linkIn,
      linkBuilt,
      sheet,
      back: P(-1.6, 2.6, -3.2, 0.3, 0.9),
      shots: [
        { at: [0.5, 2.5, -1], yaw: 0.12, pitch: 0.12, fit: [8, 4.5], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
        { at: [0.65, 2.55, 0], yaw: -0.04, pitch: 0.04, fit: [4.0, 2.5], rect: [0.44, 0.06, 0.97, 0.84], ap: 0.05, dim: 1 },
        { at: [1.25, 2.5, 0], yaw: -0.08, pitch: 0.04, fit: [3.6, PH], rect: [0.46, 0.04, 0.97, 0.72], ap: 0.05, dim: 1, arc: 0.3 },
        on(phone, PW, PH, [0.56, 0.05, 0.9, 0.92], { ap: 0.07 }),
        { at: [sheetsAt.x, sheetsAt.y, sheetsAt.z], yaw: sheetsAt.ry, pitch: 0.04, fit: [KW, 2.52], rect: [0.48, 0.06, 0.94, 0.86], ap: 0.05, dim: 1, arc: 0.5 },
        { at: [0.6, 2.5, -1.6], yaw: -0.14, pitch: 0.28, fit: [10, 5.5], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
      ] as Shot[],
    };
  }
  const phone = P(0, 2.55, 0, 0);
  const piece = [P(-0.55, 3.15, 0.1, 0.12), P(0.55, 3.25, -0.3, -0.08), P(0, 1.7, 0.3, 0)];
  const linkIn = P(0, 4.55, -0.3, 0, 1.2);
  // at Built the card steps back behind the phone, out of the way: the phone is the subject
  const linkBuilt = P(0, 3.9, -1.6, 0, 0.62);
  const sheet = (k: number) => P(0, 3.55 - k * 0.52, -0.3 - Math.abs(k - 2) * 0.04, 0);
  return {
    phone,
    piece,
    linkIn,
    linkBuilt,
    sheet,
    back: P(0, 3.4, -3.4, 0, 0.8),
    shots: [
      { at: [0, 2.6, -1], yaw: 0.1, pitch: 0.12, fit: [4.5, 8], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
      { at: [0, 3.15, 0], yaw: 0, pitch: 0.04, fit: [2.4, 3.6], rect: [0.04, 0.13, 0.96, 0.62], ap: 0.05, dim: 1 },
      on(phone, PW, PH, [0.06, 0.12, 0.94, 0.64], { arc: 0.3 }),
      on(phone, PW, PH, [0.1, 0.12, 0.9, 0.64], { ap: 0.07 }),
      { at: [0, 2.51, -0.34], yaw: 0, pitch: 0.04, fit: [KW, 2.52], rect: [0.03, 0.12, 0.97, 0.63], ap: 0.05, dim: 1, arc: 0.5 },
      { at: [0, 2.6, -1.8], yaw: -0.18, pitch: 0.28, fit: [5.5, 10], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
    ] as Shot[],
  };
}
type Layout = ReturnType<typeof layout>;

export function createWorld(s: Shared): World<PlayableApi> {
  const ground = floor(s);
  const tex = s.tex;

  // the demo's art: drawn once its still has loaded (until then the panes are dark)
  let art: Art = null;
  const pieceTex = pieces.map((_, k) => tex(360, 360 * (pieces[k].h / pieces[k].w), drawPiece(null, k)));
  const phoneTex = tex(PHONE_PX.w, PHONE_PX.h, drawPhone(null, 0));
  let phoneBuilt = 0;
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    art = img;
    pieceTex.forEach((t, k) => t.redraw(drawPiece(art, k)));
    phoneTex.redraw(drawPhone(art, phoneBuilt));
  };
  img.src = "/in-action/playable-game.webp";

  const parts = pieces.map((_, k) => glassPane(s, pieceTex[k], pieceSize[k][0], pieceSize[k][1], 0.05));
  const linkTex = tex(LINK_PX.w, LINK_PX.h, s.view.tall ? drawLinkTall : drawLink);
  const link = glassPane(s, linkTex, LW, LH, 0.06);
  const phone = glassPane(s, phoneTex, PW, PH, 0.16);
  const ripple = seal(phone.g);
  // the screen's centre on the phone, for the frame that rides on it
  const screen = new THREE.Group();
  screen.position.set(((SCREEN.x + SCREEN.w / 2) / PHONE_PX.w - 0.5) * PW, (0.5 - (SCREEN.y + SCREEN.h / 2) / PHONE_PX.h) * PH, 0.01);
  phone.g.add(screen);
  // the Play press: the screen's upper part, so its pill lands on the game, clear of the words under it
  const playAt = new THREE.Group();
  playAt.position.set(screen.position.x, screen.position.y + SH * 0.15, 0.01);
  phone.g.add(playAt);
  const pool = glow(s, "#ffb978", true);
  const tie = thread(s);

  // Out: a sheet for each network, paper
  const sheets = networks.map((_, k) => {
    const mat = glowPaperMaterial(tex(SHEET_PX.w, SHEET_PX.h, drawSheet(k)), KW, KH);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(rrPlane(KW, KH, 0.02), mat));
    s.root.add(g);
    return { g, mat };
  });

  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const left = new THREE.Vector3();
  let L: Layout = layout(s.view.tall);
  let playing = false;
  let movedAt = -10;

  const place = (p: number) => {
    const now = s.view.now;
    const end = ending(p, STEPS);
    ground.place(lerp(0.5, 0.9, tw(p, 0, 0.8)) * lerp(1, 0.5, 1 - end));

    // ---------- In: the art and the link come in; Built: the art flies into the phone ----------
    const kIn = tw(p, 0.15, 0.9, E.out);
    const kInto = tw(p, 1.1, 1.6);
    parts.forEach((pane, k) => {
      const from = { ...L.piece[k], y: L.piece[k].y + 2.4 + k * 0.4, z: L.piece[k].z - 4, s: 0.6 };
      let pose = mix(from, L.piece[k], tw(p, 0.15 + k * 0.08, 0.8 + k * 0.08, E.out));
      pose = mix(pose, { ...L.phone, s: 0.55 }, kInto);
      apply(pane.g, pose);
      lightPane(pane, { fade: end, gain: 0.95, opacity: seg(p, 0.1 + k * 0.08, 0.35 + k * 0.08) * (1 - seg(kInto, 0.7, 1)), rimK: 0.55 + kInto, now, seed: k });
    });
    // the link: beside the art, then beside the phone; quiet at Your step and after
    const linkPose = mix(mix({ ...L.linkIn, y: L.linkIn.y + 1.5, z: L.linkIn.z - 3, s: 0.6 }, L.linkIn, tw(p, 0.35, 1.0, E.out)), L.linkBuilt, tw(p, 1.15, 1.7));
    apply(link.g, mix(linkPose, { ...L.linkBuilt, z: L.linkBuilt.z - 1.2, y: L.linkBuilt.y + 0.3 }, tw(p, 2.05, 2.5)));
    const linkFace = (p < 2.05 ? 1 : lerp(1, 0.12, tw(p, 2.05, 2.5))) * (s.view.tall ? lerp(1, 0.6, tw(p, 1.15, 1.7)) : 1);
    lightPane(link, { fade: end, gain: linkFace, opacity: seg(p, 0.35, 0.6) * (1 - tw(p, 3.0, 3.3)), rimK: 0.5, now, seed: 5 });

    // ---------- the phone forms round the game, then steps back at Out ----------
    const kPhone = tw(p, 1.3, 1.85);
    const built = p >= 1.75 ? 1 : 0;
    if (built !== phoneBuilt) {
      phoneBuilt = built;
      phoneTex.redraw(drawPhone(art, built));
    }
    let phonePose = mix({ ...L.phone, s: 1.08, z: L.phone.z - 0.3 }, L.phone, kPhone);
    phonePose = mix(phonePose, L.back, tw(p, 3.0, 3.5));
    apply(phone.g, phonePose);
    const since = now - movedAt;
    // under the game's frame the drawn screen goes dark, so nothing glows round the frame's edge
    lightPane(phone, {
      fade: end,
      gain: (playing && p > 2.6 && p < 3.2 ? 0.05 : 1) * (p < 3.0 ? 1 : lerp(1, 0.06, tw(p, 3.0, 3.4))),
      opacity: seg(kPhone, 0, 0.4),
      rim: since < 1.2 ? LIME : AMBER,
      rimK: 0.7 + (1 - kPhone) * 1.4 + (since < 1.2 ? Math.exp(-since * 2.2) * 0.6 : 0),
      now,
      seed: 3,
    });
    ripple(since < 1 && p > 2.5 && p < 3.3 ? since : -1, 3.6);
    pool.set(L.phone.x, 0.01, L.phone.z, 5, (s.view.tall ? 0.35 : 0.8) * Math.exp(-Math.abs(p - 1.85) * 6) * kPhone);

    // the thread: the store link to the one button the ad ends on
    onPane(link, LINK_PX.w, LINK_PX.h, s.view.tall ? 0 : LINK_PX.w * 0.3, s.view.tall ? LINK_PX.h * 0.66 : LINK_PX.h, A);
    // on a phone the link is above: the thread goes down the phone's left side to the button's left end
    onPane(phone, PHONE_PX.w, PHONE_PX.h, s.view.tall ? PHONE_PX.w - phoneAnchors.button.x : phoneAnchors.button.x, phoneAnchors.button.y, B);
    left.set(s.view.tall ? -1.1 : 0, s.view.tall ? 0 : -0.5, 0.4);
    const kT = tw(p, 1.75, 2.0) * (1 - tw(p, 2.1, 2.45));
    tie.set(A.clone(), B, kT, 0.85, AMBER, left, new THREE.Vector3(s.view.tall ? -1.1 : 0.5, 0, 0.3));

    // ---------- Out: the sheets form, one per network ----------
    sheets.forEach((sh, k) => {
      const kS = tw(p, 3.2 + k * 0.08, 3.7 + k * 0.08);
      const at = L.sheet(k);
      apply(sh.g, { ...at, y: at.y - (1 - E.out(kS)) * 0.2, z: at.z + 0.01 });
      sh.g.visible = kS > 0.001 && p < STEPS + 0.6;
      sh.mat.uniforms.reveal.value = kS;
      sh.mat.uniforms.gain.value = 0.95 * end;
      sh.mat.uniforms.rimK.value = 0.18 + (1 - kS) * 1.4;
    });
  };

  return {
    steps: STEPS,
    duration: DURATION,
    flight: FLIGHT,
    shots: (tall) => (tall === s.view.tall ? L.shots : layout(tall).shots),
    resize: () => {
      L = layout(s.view.tall);
      linkTex.redraw(s.view.tall ? drawLinkTall : drawLink);
    },
    place,
    sounds: [
      { at: 1.8, name: "pass" },
      { at: 3.25, name: "paper" },
    ] as SoundCue[],
    dispose: () => {
      img.onload = null;
    },
    api: {
      screenRect: (out) => s.rectOf(screen, SW, SH, out),
      playRect: (out) => s.rectOf(playAt, SW, SH * 0.7, out),
      setPlaying: (x) => {
        playing = x;
      },
      moved: () => {
        movedAt = s.view.now;
      },
    },
  };
}
