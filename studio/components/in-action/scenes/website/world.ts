// Scene "And the website it all sits behind": its 3D. Its own p runs from 0 to 6; steps 1 to 5. The
// thing followed is the made-up Fernhill & Co's home page.
//
// In: the priorities, a short list of light, row by row. Built: a laptop pane and a phone pane of the same
// page, side by side, built section by section (each lands with a flare of its rim). Reviewed: a thread runs
// the visitor's path down the page's margin, home to the enquiry form, and each stop lights. Your step: the
// owner's Launch press; the page goes live. Out: the site large on both panes; then a card, the change asked
// for the month after, flies into the services and becomes a changed section.
//
// On a phone the phone's page is the subject and the laptop's stands far behind it, out of focus: both
// panes side by side would put the words under 12 px.
import * as THREE from "three";
import { journey, priorities } from "@/lib/in-action/website";
import { tw } from "../../kit";
import type { Rect, Shared, Shot, SoundCue, World } from "../../types";
import type { PressApi } from "../one-press";
import { AMBER, E, LIME, P, apply, ending, flyPose, floor, glassPane, glow, lerp, lightPane, mix, onPane, seal, seg, thread, type Pose } from "../common";
import {
  CHANGE_PX,
  LAP_PX,
  PHONE_PX,
  PRI_PX,
  drawChange,
  drawLaptop,
  drawPhone,
  drawPriorities,
  lapStops,
  phoneStops,
  type SiteState,
} from "./textures";

const STEPS = 5; // agree, build, review, launch, out
const DURATION = [0, 2.6, 2.6, 3.4, 2.2, 3.6, 2.4];
const FLIGHT: [number, number][] = [
  [0, 1],
  [0, 0.75],
  [0, 0.4],
  [0, 0.4],
  [0, 0.5],
  [0, 0.7],
  [0, 0.9],
];
export const LAUNCH = 4;
export type WebsiteApi = PressApi;

const size = (w: number, px: { w: number; h: number }) => [w, (w * px.h) / px.w] as const;
const [RW, RH] = size(2.0, PRI_PX);
const [LW, LH] = size(3.2, LAP_PX);
const [FW, FH] = size(1.0, PHONE_PX);
const [CW, CH] = size(1.6, CHANGE_PX);

// the times things happen, on p
const ROW_AT = (i: number) => 0.4 + i * 0.12;
const BUILD_AT = (i: number) => 1.3 + i * 0.16;
const STOP_AT = (i: number) => 2.2 + i * 0.15;
const CHANGE_IN = 4.2;
const CHANGE_LAND = 4.82;

const span = (a: Pose, aw: number, ah: number, b: Pose, bw: number, bh: number) => {
  const x0 = Math.min(a.x - aw / 2, b.x - bw / 2);
  const x1 = Math.max(a.x + aw / 2, b.x + bw / 2);
  const y0 = Math.min(a.y - ah / 2, b.y - bh / 2);
  const y1 = Math.max(a.y + ah / 2, b.y + bh / 2);
  return { at: [(x0 + x1) / 2, (y0 + y1) / 2, (a.z + b.z) / 2] as [number, number, number], fit: [x1 - x0, y1 - y0] as [number, number] };
};
const one = (a: Pose, w: number, h: number, rect: Shot["rect"], o: Partial<Shot> = {}): Shot => ({ at: [a.x, a.y, a.z], yaw: a.ry, pitch: 0.04, fit: [w, h], rect, ap: 0.06, dim: 1, ...o });
const two = (a: Pose, b: Pose, rect: Shot["rect"], o: Partial<Shot> = {}): Shot => {
  const g = span(a, LW, LH, b, FW, FH);
  return { at: g.at, yaw: (a.ry + b.ry) / 2, pitch: 0.04, fit: g.fit, rect, ap: 0.06, dim: 1, ...o };
};

function layout(tall: boolean) {
  if (!tall) {
    const W: Shot["rect"] = [0.3, 0.05, 0.97, 0.7];
    const pri = P(0, 2.5, 0, 0.08);
    const lap = P(4.6, 2.55, -0.5, 0.04);
    const phone = P(4.6 + LW / 2 + 0.3 + FW / 2, 2.5, -0.35, -0.12);
    return {
      pri,
      lap,
      phone,
      shots: [
        { at: [2.5, 2.5, -1], yaw: 0.1, pitch: 0.12, fit: [8, 4.5], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
        one(pri, RW, RH, [0.5, 0.05, 0.92, 0.72]),
        two(lap, phone, W, { arc: 0.5 }),
        two(lap, phone, W, { arc: 0.3 }),
        two(lap, phone, [0.32, 0.05, 0.96, 0.66], { arc: 0.3, ap: 0.07 }),
        two(lap, phone, [0.06, 0.05, 0.97, 0.68], { yaw: -0.04, arc: 0.4 }),
        { at: [5.4, 2.5, -2.4], yaw: -0.1, pitch: 0.26, fit: [8, 4.5], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
      ] as Shot[],
    };
  }
  const T: Shot["rect"] = [0.03, 0.11, 0.97, 0.7];
  const pri = P(0, 2.6, 0, 0);
  const phone = P(4.4, 2.55, 0, 0);
  const lap = P(2.6, 2.7, -3.4, 0.35);
  return {
    pri,
    lap,
    phone,
    shots: [
      { at: [1.5, 2.6, -1], yaw: 0.1, pitch: 0.12, fit: [4.5, 8], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
      one(pri, RW, RH, T),
      one(phone, FW, FH, T, { arc: 0.5 }),
      one(phone, FW, FH, T, { yaw: 0.1, arc: 0.3 }),
      one(phone, FW, FH, [0.03, 0.1, 0.97, 0.66], { arc: 0.3, ap: 0.07 }),
      // Out: the pane's foot 24 px or more above the big line
      one(phone, FW, FH, [0.03, 0.11, 0.97, 0.685], { yaw: -0.06, arc: 0.4 }),
      { at: [4.0, 2.6, -1.8], yaw: -0.16, pitch: 0.28, fit: [5, 9], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
    ] as Shot[],
  };
}
type Layout = ReturnType<typeof layout>;

export function createWorld(s: Shared): World<WebsiteApi> {
  const ground = floor(s);
  const tex = s.tex;

  let priShown = -1;
  const priTex = tex(PRI_PX.w, PRI_PX.h, drawPriorities(0));
  const pri = glassPane(s, priTex, RW, RH, 0.07);
  const site: SiteState = { built: 0, lit: 0, live: false, changed: false };
  let siteKey = "";
  const lapTex = tex(LAP_PX.w, LAP_PX.h, drawLaptop(site));
  const lap = glassPane(s, lapTex, LW, LH, 0.07);
  const phoneTex = tex(PHONE_PX.w, PHONE_PX.h, drawPhone(site));
  const phone = glassPane(s, phoneTex, FW, FH, 0.08);
  const card = glassPane(s, tex(CHANGE_PX.w, CHANGE_PX.h, drawChange), CW, CH, 0.05);
  const rippleLap = seal(lap.g);
  const ripplePhone = seal(phone.g);
  const pool = glow(s, "#ffb978", true);
  const path = [0, 1, 2, 3].map(() => thread(s));

  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const fly = new THREE.Vector3();
  const out = new THREE.Vector3(-0.2, 0, 0.1);
  const outTall = new THREE.Vector3(-0.1, 0, 0.06);
  let L: Layout = layout(s.view.tall);
  let pressed = false;
  let pressedAt = -10;

  const place = (p: number) => {
    const now = s.view.now;
    const end = ending(p, STEPS);
    const tall = s.view.tall;
    ground.place(lerp(0.5, 0.9, tw(p, 0, 0.8)) * lerp(1, 0.5, 1 - end));

    // ---------- In: the priorities ----------
    const kPri = tw(p, 0.1, 0.5, E.out);
    apply(pri.g, mix({ ...L.pri, z: L.pri.z - 1.2, s: 0.75 }, L.pri, kPri));
    const shown = priorities.filter((_, i) => p >= ROW_AT(i)).length;
    if (shown !== priShown) {
      priShown = shown;
      priTex.redraw(drawPriorities(shown));
    }
    lightPane(pri, { fade: end, gain: p < 1.25 ? 1 : 0.14, opacity: seg(kPri, 0, 0.4), rim: shown >= priorities.length ? LIME : AMBER, rimK: 0.55, now });
    pool.set(L.pri.x, 0.01, L.pri.z, 5, (tall ? 0.35 : 0.8) * Math.exp(-Math.abs(p - 0.6) * 10) * kPri);

    // ---------- the page, on both panes ----------
    const built = [0, 1, 2, 3].filter((i) => p >= BUILD_AT(i)).length;
    const lit = journey.filter((_, i) => p >= STOP_AT(i)).length;
    const live = pressed && p > LAUNCH - 0.5;
    const changed = live && p >= CHANGE_LAND;
    // the path's stops stay lit through the review, then the page is clean again
    Object.assign(site, { built, lit: p < 3.3 ? lit : 0, live, changed });
    const key = `${site.built}.${site.lit}.${site.live}.${site.changed}`;
    if (key !== siteKey) {
      siteKey = key;
      lapTex.redraw(drawLaptop(site));
      phoneTex.redraw(drawPhone(site));
    }
    const kSite = tw(p, 1.0, 1.35, E.out);
    // a flare of the rim as each section lands
    const landed = Math.max(0, ...[0, 1, 2, 3].map((i) => (p >= BUILD_AT(i) ? Math.exp(-(p - BUILD_AT(i)) * 14) : 0)));
    const since = now - pressedAt;
    const showPressed = pressed && p > LAUNCH - 0.5;
    const rimOf = showPressed ? LIME : AMBER;
    const pulse = since < 1.2 && showPressed ? Math.exp(-since * 2.2) * 0.6 : 0;
    apply(lap.g, mix({ ...L.lap, z: L.lap.z - 1, s: 0.85 }, L.lap, kSite));
    lightPane(lap, {
      fade: end,
      gain: tall ? 0.22 : 1,
      opacity: seg(kSite, 0, 0.4),
      rim: rimOf,
      rimK: 0.5 + landed * 0.9 + (tall ? 0 : pulse),
      now,
      seed: 1,
    });
    apply(phone.g, mix({ ...L.phone, z: L.phone.z - 1, s: 0.85 }, L.phone, tw(p, 1.08, 1.42, E.out)));
    lightPane(phone, {
      fade: end,
      gain: 1,
      opacity: seg(kSite, 0.1, 0.5),
      rim: rimOf,
      // no flare on a phone: the address sits close under the top rim
      rimK: 0.5 + landed * 0.9,
      now,
      seed: 2,
    });
    rippleLap(showPressed && !tall ? since : -1, 4.6);
    ripplePhone(showPressed && tall ? since : -1, 3.2);

    // ---------- Reviewed: the visitor's path, down the page's margin ----------
    const on = tall ? phone : lap;
    const px = tall ? PHONE_PX : LAP_PX;
    const stops = tall ? phoneStops : lapStops;
    const gone = 1 - tw(p, 3.05, 3.3);
    path.forEach((t, i) => {
      onPane(on, px.w, px.h, stops[i].x, stops[i].y, A);
      onPane(on, px.w, px.h, stops[i + 1].x, stops[i + 1].y, B);
      t.set(A, B, tw(p, STOP_AT(i), STOP_AT(i + 1)) * gone, 0.7, AMBER, tall ? outTall : out);
    });

    // ---------- Out: the change asked for the month after ----------
    const kIn = tw(p, CHANGE_IN, CHANGE_IN + 0.25, E.out);
    const kFly = tw(p, CHANGE_IN + 0.38, CHANGE_LAND);
    // where it lands: the services section, on the subject's page
    if (tall) onPane(phone, PHONE_PX.w, PHONE_PX.h, PHONE_PX.w / 2, 500, A);
    else onPane(lap, LAP_PX.w, LAP_PX.h, LAP_PX.w / 2, 368, A);
    const shown0: Pose = tall
      ? { ...L.phone, z: L.phone.z + 0.7, y: L.phone.y + 0.2, s: 0.62 }
      : { ...L.lap, x: L.lap.x + 0.9, y: L.lap.y + 0.55, z: L.lap.z + 0.9, s: 1 };
    const from: Pose = { ...shown0, y: shown0.y + 0.5, z: shown0.z - 0.6, s: shown0.s * 0.8 };
    const at = kFly > 0 ? flyPose(shown0, { ...shown0, x: A.x, y: A.y, z: A.z + 0.05, s: 0.25 }, kFly, 0.2, fly) : mix(from, shown0, kIn);
    apply(card.g, at);
    lightPane(card, { gain: 1, opacity: live ? seg(kIn, 0, 0.5) * (1 - seg(kFly, 0.75, 1)) : 0, rimK: 0.7, now, seed: 3 });
  };

  const pressRect = (r: Rect) => (s.view.tall ? s.rectOf(phone.g, FW, FH, r) : s.rectOf(lap.g, LW, LH, r));

  const sounds: SoundCue[] = [
    ...priorities.map((_, i): SoundCue => ({ at: ROW_AT(i), name: "pass" })),
    ...[0, 1, 2, 3].map((i): SoundCue => ({ at: BUILD_AT(i), name: "pass" })),
    ...journey.map((_, i): SoundCue => ({ at: STOP_AT(i), name: "pass" })),
    { at: CHANGE_LAND, name: "paper" },
  ];

  return {
    steps: STEPS,
    duration: DURATION,
    flight: FLIGHT,
    shots: (tall) => (tall === s.view.tall ? L.shots : layout(tall).shots),
    resize: () => {
      L = layout(s.view.tall);
    },
    place,
    sounds,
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
