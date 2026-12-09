// Scene "An email becomes a job": its 3D. A scene module (see docs/in-action.md): the stage lends it
// the camera, the lens and a group to build in, and calls place(p). Its own p runs from 0 (before its
// first step) to 6 (after its last); steps 1 to 5. The visitor's press is the only other state.
//
// The world: an email lands in the dark as a pane of light. Read, the words the system reads light on
// it, and a card comes forward in front of it with the job it proposes, each value tied by a thread to
// where it came from (a thread leaves the end of the word it read and arrives at the card's edge, on the
// value's line). Your step, the camera closes on the card. Made, the camera goes deep and to the left,
// close on the job's folders as they build one after another; the email and its two files fly into the
// first and the templates into the third. Out, the camera comes forward to the list of jobs, close on the
// row the job took, the folders far behind.
//
// One subject at each rest, large: the email, the card, the card, the folders, the list. What is not
// the subject is dim and soft. A face with words stays under the bloom; the light is on rims.
import * as THREE from "three";
import { correspondence, email, folders, templateFolder, templates } from "@/lib/in-action/email";
import type { Rect, Shared, Shot, World } from "../../types";
import type { PressApi } from "../one-press";
import {
  AMBER,
  E,
  LIME,
  P,
  apply,
  ending,
  flyPose,
  floor,
  glassPane,
  glow,
  lerp,
  lightPane,
  mix,
  onPane,
  seal,
  seg,
  thread,
  type Pose,
} from "../common";
import { tw } from "../../kit";
import {
  ATT_PX,
  CARD_PX,
  EMAIL_PX,
  LIST_PX,
  TCHIP_PX,
  TILE_PX,
  TPL_PX,
  cardAnchors,
  drawAttachment,
  drawCard,
  drawEmail,
  drawList,
  drawTemplateChip,
  drawTemplates,
  drawTile,
  emailAnchors,
  listAnchors,
} from "./textures";

const STEPS = 5; // in, read, your step, made, out
const DURATION = [0, 2.8, 3.0, 1.8, 4.4, 2.6, 2.4];
const FLIGHT: [number, number][] = [
  [0, 1],
  [0, 0.75],
  [0.3, 0.85],
  [0, 0.8],
  [0, 0.32],
  [0, 0.8],
  [0, 0.9],
];
export const CONFIRM = 3;

export type EmailApi = PressApi;

// ---------- sizes, in metres of the scene ----------
const EW = 2.2;
const EH = EW * (EMAIL_PX.h / EMAIL_PX.w);
const CW = 1.75;
const CH = CW * (CARD_PX.h / CARD_PX.w);
const TW = 2.0;
const TH = TW * (TILE_PX.h / TILE_PX.w);
const LW = 2.6;
const LH = LW * (LIST_PX.h / LIST_PX.w);
const PW = 1.3;
const PH = PW * (TPL_PX.h / TPL_PX.w);
const AW = 0.95;
const AH = AW * (ATT_PX.h / ATT_PX.w);
const KW = 1.0;
const KH = KW * (TCHIP_PX.h / TCHIP_PX.w);
/** The folders' stack: the job's folder and its four numbered folders, one over another. */
const GAP = 0.6;
const STACK_H = 4 * GAP + TH;

/** A shot straight at a pane (its pose), the camera turned by `turn` from square on. */
const on = (p: Pose, w: number, h: number, rect: Shot["rect"], o: Partial<Shot> & { turn?: number } = {}): Shot => ({
  at: [p.x, p.y, p.z],
  yaw: p.ry + (o.turn ?? 0),
  pitch: 0.05,
  fit: [w * p.s, h * p.s],
  rect,
  ap: 0.06,
  dim: 1,
  ...o,
});

function layout(tall: boolean) {
  if (!tall) {
    const em = P(0, 2.4, 0, 0.1);
    const card = P(1.95, 2.4, 1.3, -0.12);
    // deep on the left: the folders, top to bottom; the templates beside them
    const stack = P(-3.0, 2.7, -3.6, 0.22);
    const tile = (k: number) => P(stack.x - Math.sin(stack.ry) * 0, stack.y + STACK_H / 2 - TH / 2 - (k + 1) * GAP, stack.z, stack.ry);
    const tpl = P(-5.0, 3.6, -3.0, 0.4);
    // forward on the right: the list of jobs
    const list = P(2.9, 2.35, -2.2, -0.22);
    return {
      em,
      card,
      stack,
      tile,
      list,
      tpl,
      shots: [
        { at: [0, 2.4, -1], yaw: 0.15, pitch: 0.14, fit: [9, 5], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
        on(em, EW, EH, [0.5, 0.06, 0.95, 0.86], { turn: 0.04 }),
        on(card, CW, CH, [0.6, 0.08, 0.94, 0.84], { turn: 0.12, ap: 0.065, arc: 0.3 }),
        on(card, CW, CH, [0.56, 0.05, 0.92, 0.86], { turn: 0, ap: 0.07 }),
        on(stack, TW, STACK_H, [0.56, 0.05, 0.94, 0.86], { turn: 0.06, ap: 0.05, arc: 0.6 }),
        on(list, LW, LH, [0.42, 0.06, 0.97, 0.74], { turn: 0.04, ap: 0.05, arc: 0.4 }),
        { at: [-0.4, 2.4, -1.8], yaw: -0.15, pitch: 0.3, fit: [11, 6], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
      ] as Shot[],
    };
  }
  const em = P(0, 2.6, 0, 0.03);
  const card = P(0.05, 2.45, 1.5, -0.03);
  const stack = P(-0.4, 3.0, -3.4, 0.1);
  const tile = (k: number) => P(stack.x, stack.y + STACK_H / 2 - TH / 2 - (k + 1) * GAP, stack.z, stack.ry);
  const tpl = P(2.6, 3.9, -3.2, -0.3, 0.72);
  const list = P(0.5, 2.3, -1.6, -0.06);
  const R: Shot["rect"] = [0.03, 0.12, 0.97, 0.62];
  return {
    em,
    card,
    stack,
    tile,
    list,
    tpl,
    shots: [
      { at: [0, 2.6, -1], yaw: 0.12, pitch: 0.14, fit: [5, 9], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
      on(em, EW, EH, R, { turn: 0.03 }),
      on(card, CW, CH, [0.08, 0.13, 0.92, 0.6], { turn: 0.05, ap: 0.065, arc: 0.3 }),
      on(card, CW, CH, R, { ap: 0.07 }),
      on(stack, TW, STACK_H, R, { turn: 0.03, ap: 0.05, arc: 0.6 }),
      on(list, LW, LH, [0.03, 0.16, 0.97, 0.6], { turn: 0.02, ap: 0.05, arc: 0.4 }),
      { at: [0, 2.6, -1.8], yaw: -0.2, pitch: 0.3, fit: [6, 10], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
    ] as Shot[],
  };
}
type Layout = ReturnType<typeof layout>;

export function createWorld(s: Shared): World<EmailApi> {
  const ground = floor(s);
  const tex = s.tex;

  // the email, its two attachments as they fly, and the card of what the system proposes
  let emailRead = -1;
  const emailTex = tex(EMAIL_PX.w, EMAIL_PX.h, drawEmail(0));
  const em = glassPane(s, emailTex, EW, EH, 0.07);
  const atts = email.attachments.map((a) => glassPane(s, tex(ATT_PX.w, ATT_PX.h, drawAttachment(a)), AW, AH, 0.03));
  let cardConfirmed: boolean | null = null;
  const cardTex = tex(CARD_PX.w, CARD_PX.h, drawCard(false));
  const card = glassPane(s, cardTex, CW, CH, 0.07);
  const ripple = seal(card.g);
  const pool = glow(s, "#ffb978", true);

  // where the job will live: the folders (outlines until made) and the list
  const tileState: string[] = [];
  const tiles = [-1, ...folders.map((_, k) => k)].map((k, n) => {
    tileState[n] = "empty";
    return { k, pane: glassPane(s, tex(TILE_PX.w, TILE_PX.h, drawTile(k, "empty")), TW, TH, 0.04), madeAt: -1 };
  });
  let listMade: boolean | null = null;
  const listTex = tex(LIST_PX.w, LIST_PX.h, drawList(false));
  const list = glassPane(s, listTex, LW, LH, 0.06);
  const rowGlow = glow(s, "#ffc58a");
  const tpl = glassPane(s, tex(TPL_PX.w, TPL_PX.h, drawTemplates), PW, PH, 0.05);
  const chips = templates.map((t) => glassPane(s, tex(TCHIP_PX.w, TCHIP_PX.h, drawTemplateChip(t)), KW, KH, 0.03));

  const threads = [thread(s), thread(s), thread(s)];
  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const fly = new THREE.Vector3();
  const right = new THREE.Vector3();
  const left = new THREE.Vector3();

  let L: Layout = layout(s.view.tall);
  let pressed = false;
  let pressedAt = -10;
  let p = 0;

  const place = (pNow: number) => {
    p = pNow;
    const now = s.view.now;
    const end = ending(p, STEPS);
    ground.place(lerp(0.5, 0.9, tw(p, 0, 0.8)) * lerp(1, 0.5, 1 - end));

    // ---------- In: the email lands ----------
    const kLand = tw(p, 0.2, 0.85, E.out);
    const sky = P(L.em.x + 0.5, L.em.y + 3.2, L.em.z - 6, 0.3, 0.55, 0.4);
    let emPose = mix(sky, L.em, kLand);
    // Made: it flies into the folder for correspondence
    const kEm = tw(p, 3.5, 3.85);
    const into = L.tile(correspondence);
    if (kEm > 0) emPose = flyPose(L.em, { ...into, s: 0.12 }, kEm, 0.9, fly);
    apply(em.g, emPose);
    const read = p >= 1.25 ? (p >= 1.4 ? 2 : 1) : 0;
    if (read !== emailRead) {
      emailRead = read;
      emailTex.redraw(drawEmail(read));
    }
    // one subject: at Read the email is the source behind the card, at Your step it steps back further
    const emFace = kEm > 0 ? 0.7 : lerp(lerp(1, 0.4, tw(p, 1.5, 1.9)), 0.14, tw(p, 2.05, 2.5));
    lightPane(em, { fade: end,
      gain: emFace,
      opacity: seg(p, 0.12, 0.3) * (1 - seg(kEm, 0.85, 1)),
      rimK: 0.55 * lerp(1, 0.15, tw(p, 2.05, 2.5)) + (1 - kLand) * 1.6 + kEm * 1.2,
      now,
    });
    pool.set(L.em.x, 0.01, L.em.z, 5, (s.view.tall ? 0.4 : 1) * (0.3 * kLand * (1 - tw(p, 1.0, 1.6)) + 0.6 * Math.exp(-Math.abs(p - 0.85) * 12) * kLand));
    email.attachments.forEach((_, j) => {
      const a = atts[j];
      const k = tw(p, 3.56 + j * 0.06, 3.88 + j * 0.06);
      onPane(em, EMAIL_PX.w, EMAIL_PX.h, emailAnchors.att[j].x, emailAnchors.att[j].y, A);
      const from = { ...L.em, x: A.x, y: A.y, z: A.z + 0.03, s: 1 };
      apply(a.g, flyPose(from, { ...into, x: into.x + 0.1 * j, s: 0.15 }, k, 1.1 + 0.2 * j, fly));
      lightPane(a, { fade: end, gain: 1, opacity: k > 0 && k < 1 ? 1 - seg(k, 0.85, 1) : 0, rimK: 0.9, now, seed: j });
    });

    // ---------- Read: the card comes forward; threads tie each value to its source ----------
    const kCard = tw(p, 1.25, 1.8);
    const born = { ...L.em, z: L.em.z - 0.3, s: 0.4 };
    let cardPose = mix(born, L.card, kCard);
    // Made: the card steps back into the dark
    const kBack = tw(p, 3.05, 3.5);
    cardPose = mix(cardPose, { ...L.card, z: L.card.z - 0.8, y: L.card.y + 0.15 }, kBack);
    apply(card.g, cardPose);
    if (cardConfirmed !== pressed) {
      cardConfirmed = pressed;
      cardTex.redraw(drawCard(pressed));
    }
    const since = now - pressedAt;
    const showPressed = pressed && p > 2.5;
    lightPane(card, { fade: end,
      gain: lerp(1, 0.18, kBack),
      opacity: seg(kCard, 0, 0.3) * (1 - kBack),
      rim: showPressed ? LIME : AMBER,
      rimK: 0.6 + (since < 1.2 ? Math.exp(-since * 2.2) * 0.6 : 0),
      now,
      seed: 1,
    });
    ripple(showPressed ? since : -1, 4.2);

    // the outlines, then the job made: dim until Made, the subject at Made, far behind at Out
    const kOut = tw(p, 1.35, 1.9);
    const tileFace = p < 3.05 ? 0.25 : p < 4.3 ? 1 : lerp(1, 0.2, tw(p, 4.3, 4.6));
    tiles.forEach((t, n) => {
      const madeK = n === 0 ? tw(p, 3.18, 3.32) : tw(p, 3.26 + n * 0.09, 3.4 + n * 0.09);
      const full =
        (t.k === correspondence && p >= 3.9) || (t.k === templateFolder && p >= 3.98) ? "full" : madeK >= 0.5 ? "made" : "empty";
      if (full !== tileState[n]) {
        tileState[n] = full;
        t.pane.mat.uniforms.map.value.redraw?.(drawTile(t.k, full as "empty" | "made" | "full"));
        if (full !== "empty") t.madeAt = now;
      }
      const at = L.tile(t.k);
      apply(t.pane.g, { ...at, z: at.z + (1 - E.out(madeK)) * -0.25 });
      const flash = t.madeAt > 0 && p > 3 ? Math.exp(-(now - t.madeAt) * 3) : 0;
      lightPane(t.pane, {
        fade: end,
        gain: tileFace * end,
        opacity: kOut * lerp(0.55, 1, madeK),
        rimK: lerp(0.05, 0.6, madeK) + flash * 1.6,
        now,
        seed: n + 2,
      });
    });
    const rowMade = p >= 3.72;
    if (rowMade !== listMade) {
      listMade = rowMade;
      listTex.redraw(drawList(rowMade));
    }
    // on a phone the list stands in front of the folders: it steps aside while they are the subject
    const aside = s.view.tall ? tw(p, 3.0, 3.4) * (1 - tw(p, 4.1, 4.5)) : 0;
    apply(list.g, aside > 0 ? { ...L.list, x: L.list.x + 3.4 * E.io(aside) } : L.list);
    // the list is a source at Read (the last number), quiet while the job is made, the subject at Out
    const listFace = p < 2.05 ? 0.35 : p < 4.25 ? 0.12 : lerp(0.12, 1, tw(p, 4.25, 4.6));
    lightPane(list, { fade: end, gain: listFace * end, opacity: kOut, rimK: 0.45, now, seed: 7 });
    onPane(list, LIST_PX.w, LIST_PX.h, LIST_PX.w / 2, listAnchors.made.y, A);
    // the new row's glow sits behind the list: a halo at its edge, not on its words
    rowGlow.behind(list, A, 0.12, 3.2, 0.3 * tw(p, 4.3, 4.6) * end);

    // the templates, copied into 03 Proposal
    apply(tpl.g, L.tpl);
    lightPane(tpl, { fade: end, gain: (p < 3.2 ? 0.2 : p < 4.3 ? 0.45 : 0.12) * end, opacity: tw(p, 1.6, 2.2), rimK: 0.45, now, seed: 9 });
    const dest = L.tile(templateFolder);
    templates.forEach((_, j) => {
      const k = tw(p, 3.66 + j * 0.06, 3.96 + j * 0.03);
      onPane(tpl, TPL_PX.w, TPL_PX.h, 300, 140 + j * 80, A);
      apply(chips[j].g, flyPose({ ...L.tpl, x: A.x, y: A.y, z: A.z + 0.05, s: 0.9 }, { ...dest, s: 0.2 }, k, 0.7, fly));
      lightPane(chips[j], { gain: 1, opacity: k > 0 && k < 1 ? 1 - seg(k, 0.85, 1) : 0, rimK: 0.9, now, seed: j + 4 });
    });

    // the threads: each proposed value to where it was read from. From the email: out of the end of the
    // word, to the card's left edge. From the list: out of the last row's right edge, to the card's
    // right edge. None crosses a word.
    const kT = (a: number, b: number) => tw(p, a, b) * (1 - tw(p, 3.0, 3.3));
    const lit = lerp(0.9, 0.55, tw(p, 2.05, 2.5));
    right.set(0.55, 0, 0);
    left.set(-0.55, 0, 0);
    const tie = (n: number, from: THREE.Vector3, to: { x: number; y: number }, a: number, b: number, leave: THREE.Vector3, arrive: THREE.Vector3) => {
      onPane(card, CARD_PX.w, CARD_PX.h, to.x, to.y, B);
      threads[n].set(from, B, kT(a, b), lit * seg(kCard, 0.6, 1), AMBER, leave, arrive);
    };
    tie(0, onPane(em, EMAIL_PX.w, EMAIL_PX.h, emailAnchors.address.x, emailAnchors.address.y, A).clone(), cardAnchors.address, 1.5, 1.8, right, left);
    tie(1, onPane(em, EMAIL_PX.w, EMAIL_PX.h, emailAnchors.client.x, emailAnchors.client.y, A).clone(), cardAnchors.client, 1.6, 1.9, right, left);
    tie(2, onPane(list, LIST_PX.w, LIST_PX.h, listAnchors.last.x, listAnchors.last.y, A).clone(), cardAnchors.number, 1.65, 1.95, right, right);
  };

  const pressRect = (out: Rect) => s.rectOf(card.g, CW, CH, out);

  return {
    steps: STEPS,
    duration: DURATION,
    flight: FLIGHT,
    shots: (tall) => (tall === s.view.tall ? L.shots : layout(tall).shots),
    resize: () => {
      L = layout(s.view.tall);
    },
    place,
    dispose: () => {},
    api: {
      pressRect,
      setPressed: (x) => {
        if (x && !pressed) pressedAt = s.view.now;
        pressed = x;
      },
    },
  };
}
