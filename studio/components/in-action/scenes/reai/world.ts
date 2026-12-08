// Scene "Customers get an answer at midnight": its 3D. A scene module (see docs/in-action.md). Its own
// p runs from 0 (before its first step) to 6 (after its last); steps 1 to 5. The visitor's press is
// the only other state.
//
// The world: a phone-shaped pane of glass in the dark, its clock reading 11:47 pm. In, a greeting comes.
// Wait, two more messages follow; a ring beside the phone fills while the assistant waits and starts
// again at each message, then completes. Answer, the agent's listing hangs beside the phone and the
// reply forms, each fact tied by a thread to its line in the listing; a lamp shows it was checked.
// Your step, a question about commission comes; the assistant hands it to the agent on a card with a
// suggested reply, and the visitor, as the agent, takes the handover. Out, the agent's reply goes into
// the phone and a record shows what was answered from the listing and what was handed over.
import * as THREE from "three";
import { reply } from "@/lib/in-action/reai";
import { tw } from "../../kit";
import type { Rect, Shared, Shot, World } from "../../types";
import type { PressApi } from "../one-press";
import { AMBER, E, LIME, P, WINE, apply, clamp, flyPose, floor, glassPane, glow, lerp, lightPane, mix, onPane, seal, seg, thread } from "../common";
import {
  CARD_PX,
  LIST_PX,
  PHONE_PX,
  RECORD_PX,
  RING_PX,
  drawCard,
  drawListing,
  drawPhone,
  drawRecord,
  drawRing,
  factAnchors,
  listAnchors,
  phoneAnchors,
  type PhoneState,
} from "./textures";

const STEPS = 5; // in, wait, answer, your step, out
const DURATION = [0, 2.8, 3.6, 3.6, 2.2, 3.2, 2.4];
const FLIGHT: [number, number][] = [
  [0, 1],
  [0, 0.75],
  [0, 0.3],
  [0, 0.45],
  [0, 0.7],
  [0, 0.5],
  [0, 0.9],
];
export const TAKE = 4;
export type ReaiApi = PressApi;

const PW = 1.6;
const PH = PW * (PHONE_PX.h / PHONE_PX.w);
const RW = 1.2;
const RH = RW * (RING_PX.h / RING_PX.w);
const LW = 2.3;
const LH = LW * (LIST_PX.h / LIST_PX.w);
const CW = 1.9;
const CH = CW * (CARD_PX.h / CARD_PX.w);
const KW = 2.3;
const KH = KW * (RECORD_PX.h / RECORD_PX.w);

/** When each of the customer's first three messages comes, and how long the wait runs after one. */
const MSG = [0.62, 1.1, 1.3];
const WAIT = 0.55;
const facts = reply.map((r, i) => ({ fact: r.fact, part: i })).filter((r) => r.fact !== undefined) as { fact: number; part: number }[];

function layout(tall: boolean) {
  if (!tall) {
    const phone = P(-0.85, 2.3, 0.4, 0.1);
    const ring = P(0.55, 3.35, 0.7, -0.05);
    const list = P(1.4, 2.45, -0.2, -0.2);
    const card = P(0.75, 2.25, 1.4, -0.1);
    const record = P(1.4, 2.45, 0.15, -0.2);
    return {
      phone,
      ring,
      list,
      card,
      record,
      shots: [
        { at: [0.3, 2.4, -1], yaw: 0.15, pitch: 0.14, fit: [9, 5], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
        { at: [-0.35, 2.4, 0.4], yaw: 0.12, pitch: 0.06, fit: [3.0, 3.3], rect: [0.5, 0.06, 0.95, 0.8], ap: 0.06, dim: 1 },
        { at: [-0.3, 2.5, 0.4], yaw: 0.06, pitch: 0.06, fit: [3.0, 3.3], rect: [0.5, 0.06, 0.95, 0.8], ap: 0.06, dim: 1, arc: 0.2 },
        { at: [0.35, 2.35, 0.1], yaw: 0.02, pitch: 0.06, fit: [4.4, 3.3], rect: [0.36, 0.06, 0.98, 0.72], ap: 0.035, dim: 1, arc: 0.3 },
        { at: [card.x - 0.3, card.y, card.z], yaw: -0.06, pitch: 0.05, fit: [2.6, 2.2], rect: [0.5, 0.06, 0.95, 0.78], ap: 0.06, dim: 1 },
        { at: [0.35, 2.35, 0.15], yaw: -0.04, pitch: 0.06, fit: [4.4, 3.3], rect: [0.36, 0.06, 0.98, 0.72], ap: 0.035, dim: 1, arc: 0.3 },
        { at: [0.3, 2.4, -1.5], yaw: -0.2, pitch: 0.3, fit: [10, 6], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.55, arc: 0.8 },
      ] as Shot[],
    };
  }
  const phone = P(0, 2.2, 0, 0.02);
  const ring = P(0, 4.0, 0.25, 0);
  const list = P(0, 3.55, 0.6, 0);
  const card = P(0, 2.4, 0.9, 0);
  const record = P(0, 4.0, 0.65, 0);
  return {
    phone,
    ring,
    list,
    card,
    record,
    shots: [
      { at: [0, 2.6, -1], yaw: 0.12, pitch: 0.14, fit: [5, 9], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
      { at: [0, 2.45, 0.1], yaw: 0.06, pitch: 0.06, fit: [1.8, 3.7], rect: [0.04, 0.12, 0.96, 0.63], ap: 0.06, dim: 1 },
      { at: [0, 2.45, 0.1], yaw: 0.03, pitch: 0.06, fit: [1.8, 3.7], rect: [0.04, 0.12, 0.96, 0.63], ap: 0.06, dim: 1, arc: 0.2 },
      { at: [0, 2.72, 0.3], yaw: 0.02, pitch: 0.06, fit: [2.4, 3.75], rect: [0.04, 0.1, 0.96, 0.63], ap: 0.035, dim: 1, arc: 0.3 },
      { at: [card.x, card.y, card.z], yaw: -0.03, pitch: 0.05, fit: [CW, CH], rect: [0.04, 0.12, 0.96, 0.6], ap: 0.065, dim: 1 },
      { at: [0, 2.9, 0.3], yaw: -0.02, pitch: 0.06, fit: [2.4, 4.05], rect: [0.04, 0.1, 0.96, 0.63], ap: 0.035, dim: 1, arc: 0.3 },
      { at: [0, 2.6, -1.5], yaw: -0.2, pitch: 0.3, fit: [6, 10], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.55, arc: 0.8 },
    ] as Shot[],
  };
}
type Layout = ReturnType<typeof layout>;

export function createWorld(s: Shared): World<ReaiApi> {
  const ground = floor(s);
  const tex = s.tex;

  const blank: PhoneState = { burst: 0, reply: 0, checked: false, ask: false, handed: false, sent: false };
  let phoneKey = "";
  const phoneTex = tex(PHONE_PX.w, PHONE_PX.h, drawPhone(blank));
  const phone = glassPane(s, phoneTex, PW, PH, 0.16);
  const clockGlow = glow(s, "#ffc58a");
  let ringKey = "";
  const ringTex = tex(RING_PX.w, RING_PX.h, drawRing(0, false));
  const ring = glassPane(s, ringTex, RW, RH, 0.05);
  let listKey = "";
  const listTex = tex(LIST_PX.w, LIST_PX.h, drawListing(false));
  const list = glassPane(s, listTex, LW, LH, 0.06);
  const lamp = glow(s, "#dcf59b");
  let cardKey = "";
  const cardTex = tex(CARD_PX.w, CARD_PX.h, drawCard(false));
  const card = glassPane(s, cardTex, CW, CH, 0.07);
  const ripple = seal(card.g);
  const streak = glow(s, "#dcf59b");
  let recordShown = -1;
  const recordTex = tex(RECORD_PX.w, RECORD_PX.h, drawRecord(0));
  const rec = glassPane(s, recordTex, KW, KH, 0.06);
  const threads = facts.map(() => thread(s));

  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const fly = new THREE.Vector3();
  let L: Layout = layout(s.view.tall);
  let pressed = false;
  let pressedAt = -10;

  const place = (p: number) => {
    const now = s.view.now;
    const tall = s.view.tall;
    ground.place(lerp(0.45, 0.85, tw(p, 0, 0.8)));

    // ---------- the phone: what it shows at this p ----------
    const st: PhoneState = {
      burst: MSG.filter((m) => p >= m).length,
      reply: Math.floor(seg(p, 2.35, 2.75) * reply.length + 1e-4),
      checked: p >= 2.85,
      ask: p >= 3.15,
      handed: p >= 3.35,
      sent: p >= 4.3,
    };
    const key = `${st.burst}${st.reply}${st.checked}${st.ask}${st.handed}${st.sent}`;
    if (key !== phoneKey) {
      phoneKey = key;
      phoneTex.redraw(drawPhone(st));
    }
    const kPhone = tw(p, 0.1, 0.55, E.out);
    apply(phone.g, mix({ ...L.phone, z: L.phone.z - 1.4, s: 0.85 }, L.phone, kPhone));
    // the phone steps back while the handover is the visitor's (a veil on the phone)
    const back = tw(p, 3.35, 3.7) * (1 - tw(p, 4.05, 4.35));
    const phoneFace = lerp(1, tall ? 0.12 : 0.45, back);
    const msgFlash = MSG.reduce((a, m) => a + Math.exp(-Math.abs(p - m) * 16) * (p >= m ? 1 : 0), 0);
    lightPane(phone, {
      gain: 1.2 * phoneFace,
      opacity: seg(p, 0.1, 0.3),
      rim: st.sent ? LIME : AMBER,
      rimK: 0.55 + 0.8 * msgFlash + 1.0 * Math.exp(-Math.abs(p - 4.3) * 12),
      now,
    });
    onPane(phone, PHONE_PX.w, PHONE_PX.h, PHONE_PX.w / 2, 90, A);
    clockGlow.set(A.x, A.y, A.z + 0.04, 1.6, 0.32 * seg(p, 0.2, 0.6) * (1 - 0.6 * tw(p, 2.0, 2.4)) * phoneFace);

    // ---------- Wait: the ring fills, and starts again at each message ----------
    const last = MSG.filter((m) => p >= m).pop();
    const fill = last === undefined ? 0 : clamp((p - last) / WAIT);
    const done = p >= MSG[2] + WAIT;
    const rk = done ? "d" : String(Math.round(fill * 60));
    if (rk !== ringKey) {
      ringKey = rk;
      ringTex.redraw(drawRing(fill, done));
    }
    const kRing = tw(p, 0.55, 0.75);
    apply(ring.g, mix({ ...L.ring, y: L.ring.y - 0.3, s: 0.8 }, L.ring, kRing));
    lightPane(ring, {
      gain: 1.3,
      opacity: seg(kRing, 0, 0.4) * (1 - tw(p, 2.1, 2.4)),
      rim: done ? LIME : AMBER,
      rimK: 0.5 + 1.2 * msgFlash + 1.2 * Math.exp(-Math.abs(p - (MSG[2] + WAIT)) * 14),
      now,
      seed: 1,
    });

    // ---------- Answer: the listing, the reply, a thread for each fact, the lamp ----------
    const kList = tw(p, 2.05, 2.4);
    apply(list.g, mix({ ...L.list, z: L.list.z - 1.2, s: 0.85 }, L.list, kList));
    const lk = String(p >= 2.4);
    if (lk !== listKey) {
      listKey = lk;
      listTex.redraw(drawListing(p >= 2.4));
    }
    // it goes once the question it cannot answer comes (the card would show it through the glass)
    lightPane(list, { gain: 1.2, opacity: seg(kList, 0, 0.3) * (1 - tw(p, 3.2, 3.45)), rimK: 0.5, now, seed: 2 });
    const tone = st.checked ? LIME : AMBER;
    facts.forEach((f, j) => {
      const k = tw(p, 2.45 + 0.1 * j, 2.65 + 0.1 * j) * (1 - tw(p, 3.15, 3.4));
      const a = listAnchors[f.fact];
      const b = factAnchors[f.fact];
      if (!a || !b || st.reply <= f.part) return threads[j].set(A, A, 0, 0, tone);
      onPane(list, LIST_PX.w, LIST_PX.h, a.x, a.y, A);
      onPane(phone, PHONE_PX.w, PHONE_PX.h, b.x, b.y, B);
      threads[j].set(A, B, k, 0.95, tone, new THREE.Vector3(0, 0.15, 0.45));
    });
    onPane(phone, PHONE_PX.w, PHONE_PX.h, phoneAnchors.reply.x, phoneAnchors.reply.y, A);
    lamp.set(A.x, A.y, A.z + 0.06, 2.4, st.checked ? (0.22 + 0.9 * Math.exp(-(p - 2.85) * 9)) * (1 - tw(p, 3.1, 3.4)) : 0);

    // ---------- Your step: the commission question, handed to the agent on a card ----------
    const ck = String(pressed && p > 3.5);
    if (ck !== cardKey) {
      cardKey = ck;
      cardTex.redraw(drawCard(pressed && p > 3.5));
    }
    const kCard = tw(p, 3.35, 3.75, E.io);
    onPane(phone, PHONE_PX.w, PHONE_PX.h, phoneAnchors.ask.x, phoneAnchors.ask.y, A);
    const from = { ...L.card, x: A.x, y: A.y, z: A.z + 0.02, s: 0.3 };
    apply(card.g, kCard < 1 ? flyPose(from, L.card, kCard, 0.4, fly) : L.card);
    // Out: the agent's reply goes into the phone
    const kGo = tw(p, 4.05, 4.35, E.io);
    onPane(phone, PHONE_PX.w, PHONE_PX.h, PHONE_PX.w * 0.62, PHONE_PX.h - 220, B);
    if (kGo > 0) apply(card.g, flyPose(L.card, { ...L.card, x: B.x, y: B.y, z: B.z + 0.02, s: 0.25 }, kGo, 0.3, fly));
    const since = now - pressedAt;
    const showPressed = pressed && p > 3.5;
    lightPane(card, {
      gain: 1.25,
      opacity: seg(kCard, 0, 0.35) * (1 - seg(kGo, 0.6, 1)),
      rim: showPressed ? LIME : WINE,
      rimK: 0.7 + (showPressed ? 0.3 : 0) + (since < 1.2 ? Math.exp(-since * 2.2) * 1.4 : 0) + kGo,
      now,
      seed: 3,
    });
    ripple(showPressed && kGo === 0 ? since : -1, 4.2);
    streak.set(card.g.position.x, card.g.position.y, card.g.position.z, 2.2 * (1 - kGo) + 0.4, kGo > 0 && kGo < 1 ? 1.1 * Math.sin(kGo * Math.PI) : 0);

    // ---------- Out: the record ----------
    const kRec = tw(p, 4.3, 4.65);
    apply(rec.g, mix({ ...L.record, z: L.record.z - 1.0, s: 0.85 }, L.record, kRec));
    const shown = Math.floor(seg(p, 4.45, 4.9) * 4 + 1e-4);
    if (shown !== recordShown) {
      recordShown = shown;
      recordTex.redraw(drawRecord(shown));
    }
    lightPane(rec, { gain: 1.2, opacity: seg(kRec, 0, 0.3), rim: LIME, rimK: 0.5, now, seed: 4 });
  };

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
      pressRect: (out: Rect) => s.rectOf(card.g, CW, CH, out),
      setPressed: (x) => {
        if (x && !pressed) pressedAt = s.view.now;
        pressed = x;
      },
    },
  };
}
