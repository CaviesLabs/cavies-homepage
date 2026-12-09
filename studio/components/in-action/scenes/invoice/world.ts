// Scene "The invoice is ready when it is due": its 3D. A scene module (see docs/in-action.md). Its own
// p runs from 0 (before its first step) to 6 (after its last); steps 1 to 5. The visitor's press is
// the only other state.
//
// The world: a sheet of clients hangs in the dark as lines of light; one row is due and glows. Number,
// the camera rises close on the invoice number as it builds part by part on a strip of glass above the
// sheet, each part tied by a thread that runs off the frame to its source: the row's code and date, the
// register's last number. Made, the camera goes back and to the left, close on the template as it fills
// and becomes a page of paper, the invoice; a Draft row joins the register and an email is drafted with
// the PDF in it, out of view. Your step, the camera comes forward, close on the draft. Out, the email
// goes, and the camera goes deep to the right, close on the register's row as it turns to Sent.
//
// One subject at each rest, large: the sheet, the number, the invoice, the draft, the register. What is
// not the subject is dim and soft. A face with words stays under the bloom; the light is on rims.
import * as THREE from "three";
import { parts } from "@/lib/in-action/invoice";
import { glowPaperMaterial } from "../../fx";
import { rrPlane, tw } from "../../kit";
import type { Rect, Shared, Shot, SoundCue, World } from "../../types";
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
import {
  CHIP_PX,
  DRAFT_PX,
  NUMBER_PX,
  PAGE_PX,
  REG_PX,
  SHEET_PX,
  draftAnchors,
  drawDraft,
  drawInvoice,
  drawPdfChip,
  drawNumber,
  drawRegister,
  drawSheet,
  drawTemplate,
  partAnchors,
  regAnchors,
  sheetAnchors,
} from "./textures";

const STEPS = 5; // in, number, made, your step, out
const DURATION = [0, 2.8, 3.4, 3.4, 1.8, 3.0, 2.4];
const FLIGHT: [number, number][] = [
  [0, 1],
  [0, 0.75],
  [0, 0.4],
  [0, 0.4],
  [0, 0.8],
  [0.15, 0.6],
  [0, 0.9],
];
export const SEND = 4;
export type InvoiceApi = PressApi;

const SW = 2.6;
const SH = SW * (SHEET_PX.h / SHEET_PX.w);
const NW = 2.5;
const NH = NW * (NUMBER_PX.h / NUMBER_PX.w);
const RW = 2.3;
const RH = RW * (REG_PX.h / REG_PX.w);
const IW = 1.3;
const IH = IW * (PAGE_PX.h / PAGE_PX.w);
const DW = 2.0;
const DH = DW * (DRAFT_PX.h / DRAFT_PX.w);
const CHW = 0.9; // the PDF as it flies into the email
const CHH = CHW * (84 / 620);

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
    const sheet = P(0, 2.4, 0, 0.08);
    // left of the sheet: with the number framed on the right, the sheet falls right too, clear of the words
    const strip = P(-1.4, 4.05, 1.5, -0.04);
    const reg = P(3.6, 2.45, -2.4, -0.32);
    const page = P(-2.8, 2.6, -1.9, 0.34);
    const draft = P(0.9, 2.35, 1.7, -0.08);
    const away = P(6.5, 5.5, -7, -0.4, 0.2);
    return {
      sheet,
      strip,
      reg,
      page,
      draft,
      away,
      shots: [
        { at: [0, 2.4, -1], yaw: 0.15, pitch: 0.14, fit: [9, 5], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
        // right of the big line's end: its lower left corner never reaches the words
        on(sheet, SW, SH, [0.55, 0.07, 0.97, 0.8], { turn: 0.03 }),
        on(strip, NW, NH, [0.38, 0.14, 0.97, 0.5], { turn: 0.02, pitch: 0.02, ap: 0.07, arc: 0.3 }),
        on(page, IW, IH, [0.6, 0.04, 0.9, 0.96], { turn: 0.02, ap: 0.07, arc: 0.4 }),
        on(draft, DW, DH, [0.55, 0.06, 0.95, 0.84], { turn: 0, ap: 0.065 }),
        on(reg, RW, RH, [0.42, 0.06, 0.97, 0.76], { turn: 0.04, ap: 0.05, arc: 0.4 }),
        { at: [0.4, 2.4, -1.5], yaw: -0.2, pitch: 0.3, fit: [11, 6], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
      ] as Shot[],
    };
  }
  const sheet = P(0, 2.4, 0, 0.03);
  const strip = P(0, 4.0, 1.4, 0);
  const reg = P(0.4, 4.5, -2.6, -0.06);
  // off to the left and turned: the camera's line to it passes no other pane
  const page = P(-3.2, 2.7, -1.0, 0.3);
  // in front of where the camera stands for the invoice, so it is never between the lens and the page
  const draft = P(0, 2.35, 3.1, 0);
  const away = P(2.4, 8, -6, -0.2, 0.2);
  const R: Shot["rect"] = [0.03, 0.12, 0.97, 0.62];
  return {
    sheet,
    strip,
    reg,
    page,
    draft,
    away,
    shots: [
      { at: [0, 2.6, -1], yaw: 0.12, pitch: 0.14, fit: [5, 9], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
      on(sheet, SW, SH, [0.03, 0.16, 0.97, 0.6], { turn: 0.02 }),
      on(strip, NW, NH, [0.02, 0.26, 0.98, 0.46], { pitch: 0.02, ap: 0.07, arc: 0.3 }),
      on(page, IW, IH, R, { turn: 0.02, ap: 0.07, arc: 0.4 }),
      on(draft, DW, DH, R, { ap: 0.065 }),
      on(reg, RW, RH, [0.03, 0.16, 0.97, 0.6], { turn: 0.02, ap: 0.05, arc: 0.4 }),
      { at: [0, 2.6, -1.5], yaw: -0.2, pitch: 0.3, fit: [6, 10], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
    ] as Shot[],
  };
}
type Layout = ReturnType<typeof layout>;

export function createWorld(s: Shared): World<InvoiceApi> {
  const ground = floor(s);
  const tex = s.tex;

  let sheetKey = "";
  const sheetTex = tex(SHEET_PX.w, SHEET_PX.h, drawSheet(0, false));
  const sheet = glassPane(s, sheetTex, SW, SH, 0.07);
  const rowGlow = glow(s, "#ffc58a");
  let shownParts = -1;
  const numberTex = tex(NUMBER_PX.w, NUMBER_PX.h, drawNumber(0));
  const strip = glassPane(s, numberTex, NW, NH, 0.05);
  let regState = -1;
  const regTex = tex(REG_PX.w, REG_PX.h, drawRegister(0));
  const reg = glassPane(s, regTex, RW, RH, 0.06);
  const regGlow = glow(s, "#ffc58a");
  const tpl = glassPane(s, tex(PAGE_PX.w, PAGE_PX.h, drawTemplate), IW, IH, 0.04);
  // the invoice: paper, the first in the scene
  const pageMat = glowPaperMaterial(tex(PAGE_PX.w, PAGE_PX.h, drawInvoice), IW, IH);
  const page = new THREE.Group();
  page.add(new THREE.Mesh(rrPlane(IW, IH, 0.03), pageMat));
  s.root.add(page);
  let draftState = "";
  const draftTex = tex(DRAFT_PX.w, DRAFT_PX.h, drawDraft("forming"));
  const draft = glassPane(s, draftTex, DW, DH, 0.07);
  const ripple = seal(draft.g);
  const chip = glassPane(s, tex(CHIP_PX.w, CHIP_PX.h, drawPdfChip), CHW, CHH, 0.02);
  const streak = glow(s, "#dcf59b");
  const threads = parts.map(() => thread(s));
  const pageThread = thread(s);

  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const fly = new THREE.Vector3();
  const out = new THREE.Vector3();
  const up = new THREE.Vector3(0, -0.6, 0);
  let L: Layout = layout(s.view.tall);
  let pressed = false;
  let pressedAt = -10;

  const place = (p: number) => {
    const now = s.view.now;
    const end = ending(p, STEPS);
    ground.place(lerp(0.5, 0.9, tw(p, 0, 0.8)) * lerp(1, 0.5, 1 - end));

    // ---------- In: the sheet, one row due ----------
    const kIn = tw(p, 0.15, 0.6, E.out);
    apply(sheet.g, mix({ ...L.sheet, z: L.sheet.z - 1.5, s: 0.85 }, L.sheet, kIn));
    const rows = Math.floor(seg(p, 0.3, 0.7) * 4 + 1e-4);
    const moved = p >= 4.6;
    const key = `${rows}${moved}`;
    if (key !== sheetKey) {
      sheetKey = key;
      sheetTex.redraw(drawSheet(rows, moved));
    }
    // the subject at In; a source at Number; far and quiet after
    const sheetFace = p < 1.2 ? 1 : p < 2.15 ? 0.3 : 0.07;
    lightPane(sheet, { fade: end, gain: sheetFace * end, opacity: seg(p, 0.1, 0.3), rimK: 0.5, now });
    onPane(sheet, SHEET_PX.w, SHEET_PX.h, sheetAnchors.row.x, sheetAnchors.row.y, A);
    const pulse = 0.85 + 0.15 * Math.sin(now * 3);
    // the due row's glow sits behind the sheet: a halo at its edges, never on its words
    rowGlow.behind(sheet, A, 0.12, 3.4, 0.3 * tw(p, 0.7, 0.95) * pulse * (p < 1.2 ? 1 : 0.3) * end);

    // ---------- Number: part by part, each tied to its source ----------
    const kStrip = tw(p, 1.05, 1.35);
    apply(strip.g, mix({ ...L.strip, y: L.strip.y - 0.4, s: 0.8 }, L.strip, kStrip));
    const shown = p < 1.3 ? 0 : Math.min(parts.length, 1 + Math.floor((p - 1.3) / 0.1));
    if (shown !== shownParts) {
      shownParts = shown;
      numberTex.redraw(drawNumber(shown));
    }
    const stripFace = p < 2.3 ? 1 : 0.2;
    lightPane(strip, { fade: end, gain: stripFace, opacity: seg(kStrip, 0, 0.3) * (1 - tw(p, 3.0, 3.4)), rimK: 0.55, now, seed: 1 });
    const kReg = tw(p, 1.05, 1.45);
    apply(reg.g, mix({ ...L.reg, z: L.reg.z - 1.2, s: 0.85 }, L.reg, kReg));
    const state = p >= 4.45 ? 2 : p >= 2.68 ? 1 : 0;
    if (state !== regState) {
      regState = state;
      regTex.redraw(drawRegister(state));
    }
    // a source at Number, quiet while the invoice is made, the subject at Out
    const regFace = p < 2.15 ? 0.3 : p < 4.2 ? 0.14 : lerp(0.14, 1, tw(p, 4.2, 4.5));
    lightPane(reg, { fade: end, gain: regFace * end, opacity: seg(kReg, 0, 0.3), rim: state === 2 && p > 4.5 ? LIME : AMBER, rimK: 0.5 + 1.2 * Math.exp(-Math.abs(p - 4.5) * 10), now, seed: 2 });
    onPane(reg, REG_PX.w, REG_PX.h, regAnchors.made.x, regAnchors.made.y, A);
    regGlow.behind(reg, A, 0.12, 3.0, 0.3 * tw(p, 4.4, 4.6) * end);
    // the threads: the code and the date from the row, the sequence from the register. Each leaves its
    // source's edge, outward, and comes up to the strip's bottom edge under its part.
    const sources = [null, sheetAnchors.code, sheetAnchors.date, sheetAnchors.date, regAnchors.last];
    parts.forEach((_, i) => {
      const src = sources[i];
      const k = tw(p, 1.3 + i * 0.1, 1.45 + i * 0.1) * (1 - tw(p, 2.1, 2.4));
      if (!src) return threads[i].set(A, A, 0, 0, AMBER);
      if (i === 4) onPane(reg, REG_PX.w, REG_PX.h, src.x, src.y, A);
      else onPane(sheet, SHEET_PX.w, SHEET_PX.h, src.x, src.y, A);
      onPane(strip, NUMBER_PX.w, NUMBER_PX.h, partAnchors[i].x, partAnchors[i].y, B);
      // on a phone the sheet fills the width: the thread goes well out to the side, round its labels
      // on a laptop the sheet sits right of the words: the code's thread goes up its left edge, not out
      // over them
      if (s.view.tall) out.set(src.x < 100 ? -1.3 : 1.3, 0, 0.5);
      else out.set(src.x < 100 ? -0.1 : 0.6, src.x < 100 ? 0.7 : 0.2, 0.2);
      threads[i].set(A, B, k, 0.9, AMBER, out, up);
    });

    // ---------- Made: the template fills and becomes the invoice; the draft email ----------
    const kTpl = tw(p, 2.05, 2.3);
    const kPage = tw(p, 2.3, 2.65);
    apply(tpl.g, mix({ ...L.page, z: L.page.z - 0.8, s: 0.8 }, L.page, kTpl));
    lightPane(tpl, { fade: end, gain: 1, opacity: seg(kTpl, 0, 0.4) * (1 - seg(kPage, 0.6, 1)), rimK: 0.5, now, seed: 3 });
    apply(page, { ...L.page, z: L.page.z + 0.01 });
    page.visible = kPage > 0.001 && p < 5.6;
    pageMat.uniforms.reveal.value = kPage;
    const pageFace = p < 3.0 ? 1 : p < 4.3 ? 0.2 : 0.06;
    pageMat.uniforms.gain.value = 0.95 * pageFace * end;
    pageMat.uniforms.rimK.value = 0.18 + (1 - kPage) * 1.4;
    // a thread from the strip's foot to the page's left edge, on its number's line, as it fills
    onPane(strip, NUMBER_PX.w, NUMBER_PX.h, NUMBER_PX.w / 2, NUMBER_PX.h, A);
    page.updateMatrix();
    B.set(-IW / 2, IH * (0.5 - 236 / PAGE_PX.h), 0.01).applyMatrix4(page.matrix);
    pageThread.set(A, B, tw(p, 2.1, 2.35) * (1 - tw(p, 2.7, 3.0)), 0.8, AMBER, new THREE.Vector3(0, -0.6, 0), new THREE.Vector3(-0.6, 0, 0));
    const kDraft = tw(p, 2.55, 2.85);
    apply(draft.g, mix({ ...L.draft, z: L.draft.z - 1.0, s: 0.8 }, L.draft, kDraft));
    // Out: the email goes
    const kGo = tw(p, 4.05, 4.45, E.io);
    if (kGo > 0) apply(draft.g, flyPose(L.draft, L.away, kGo, 1.2, fly));
    // sent once the visitor has pressed (the press says Sent), and as it goes
    const ds = p >= 4.05 || (pressed && p > 3.5) ? "sent" : p >= 2.9 ? "draft" : "forming";
    if (ds !== draftState) {
      draftState = ds;
      draftTex.redraw(drawDraft(ds as "forming" | "draft" | "sent"));
    }
    const since = now - pressedAt;
    const showPressed = pressed && p > 3.5;
    lightPane(draft, { fade: end,
      gain: p < 3.0 ? 0.3 : 1,
      opacity: seg(kDraft, 0, 0.3) * (1 - seg(kGo, 0.7, 1)),
      rim: showPressed ? LIME : AMBER,
      rimK: 0.6 + (since < 1.2 ? Math.exp(-since * 2.2) * 0.6 : 0) + kGo * 1.5,
      now,
      seed: 4,
    });
    ripple(showPressed ? since : -1, 4.4);
    streak.set(draft.g.position.x, draft.g.position.y, draft.g.position.z - 0.1, 2.5 * (1 - kGo) + 0.4, kGo > 0 && kGo < 1 ? 1.2 * Math.sin(kGo * Math.PI) : 0);
    // the PDF flies from the page into the email
    const kChip = tw(p, 2.66, 2.9);
    page.updateMatrix();
    A.set(0, -IH * 0.3, 0.02).applyMatrix4(page.matrix);
    onPane(draft, DRAFT_PX.w, DRAFT_PX.h, draftAnchors.att.x, draftAnchors.att.y, B);
    apply(chip.g, flyPose({ ...L.page, x: A.x, y: A.y, z: A.z, s: 1 }, { ...L.draft, x: B.x, y: B.y, z: B.z + 0.02, s: 1 }, kChip, 0.6, fly));
    lightPane(chip, { fade: end, gain: 1, opacity: kChip > 0 && kChip < 1 ? 1 - seg(kChip, 0.85, 1) : 0, rimK: 1, now, seed: 5 });
  };

  // The sound: paper, as the invoice's PDF forms (kPage above)
  const sounds: SoundCue[] = [{ at: 2.3, name: "paper" }];

  return {
    steps: STEPS,
    duration: DURATION,
    sounds,
    flight: FLIGHT,
    shots: (tall) => (tall === s.view.tall ? L.shots : layout(tall).shots),
    resize: () => {
      L = layout(s.view.tall);
    },
    place,
    dispose: () => {},
    api: {
      pressRect: (out: Rect) => s.rectOf(draft.g, DW, DH, out),
      setPressed: (x) => {
        if (x && !pressed) pressedAt = s.view.now;
        pressed = x;
      },
    },
  };
}
