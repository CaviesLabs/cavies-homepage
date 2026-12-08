// Scene "The invoice is ready when it is due": its 3D. A scene module (see docs/in-action.md). Its own
// p runs from 0 (before its first step) to 6 (after its last); steps 1 to 5. The visitor's press is
// the only other state.
//
// The world: a sheet of clients hangs in the dark as lines of light; one row is due and glows. Number,
// the invoice number builds part by part on a strip of glass, each part tied by a thread to its source:
// the row's code and date, the register's last number. Made, the template fills and becomes a page of
// paper, the invoice; a Draft row joins the register; an email is drafted and the PDF flies into it.
// Your step, the camera closes on the draft. Out, the email goes, the register's row turns to Sent and
// the sheet's row moves on to its next date.
import * as THREE from "three";
import { parts } from "@/lib/in-action/invoice";
import { glowPaperMaterial } from "../../fx";
import { rrPlane, tw } from "../../kit";
import type { Rect, Shared, Shot, World } from "../../types";
import type { PressApi } from "../one-press";
import { AMBER, E, LIME, P, apply, flyPose, floor, glassPane, glow, lerp, lightPane, mix, onPane, seal, seg, thread } from "../common";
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
  [0, 0.5],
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

function layout(tall: boolean) {
  if (!tall) {
    const sheet = P(0, 2.3, 0, 0.05);
    const strip = P(0.65, 3.75, 0.9, -0.03);
    const reg = P(3.05, 2.55, -1.1, -0.28);
    const page = P(-2.55, 2.5, -0.5, 0.28);
    const draft = P(0.75, 2.35, 1.4, -0.08);
    const away = P(5.5, 5.5, -6, -0.4, 0.2);
    return {
      sheet,
      strip,
      reg,
      page,
      draft,
      away,
      shots: [
        { at: [0, 2.4, -1], yaw: 0.15, pitch: 0.14, fit: [9, 5], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
        { at: [sheet.x, sheet.y, sheet.z], yaw: 0.1, pitch: 0.06, fit: [SW, SH], rect: [0.48, 0.08, 0.95, 0.72], ap: 0.06, dim: 1 },
        { at: [1.3, 3.0, 0.1], yaw: 0.02, pitch: 0.06, fit: [5.2, 2.4], rect: [0.36, 0.05, 0.97, 0.7], ap: 0.04, dim: 1, arc: 0.3 },
        { at: [0.15, 2.5, 0.1], yaw: 0.04, pitch: 0.06, fit: [6.6, 2.5], rect: [0.34, 0.06, 0.98, 0.7], ap: 0.035, dim: 1, arc: 0.4 },
        { at: [draft.x, draft.y, draft.z], yaw: -0.08, pitch: 0.05, fit: [DW, DH], rect: [0.55, 0.06, 0.93, 0.78], ap: 0.065, dim: 1 },
        { at: [1.45, 2.45, -0.5], yaw: 0.0, pitch: 0.07, fit: [5.4, 2.2], rect: [0.36, 0.08, 0.97, 0.7], ap: 0.035, dim: 1, arc: 0.4 },
        { at: [0, 2.4, -1.5], yaw: -0.2, pitch: 0.3, fit: [10, 6], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.55, arc: 0.8 },
      ] as Shot[],
    };
  }
  const sheet = P(0, 1.85, 0, 0.03);
  const strip = P(0, 3.3, 0.7, 0);
  const reg = P(0, 4.6, -0.9, -0.03);
  const page = P(-0.05, 4.2, 0.2, 0.06);
  const draft = P(0, 1.95, 1.3, -0.02);
  const away = P(1.8, 8, -6, -0.2, 0.2);
  return {
    sheet,
    strip,
    reg,
    page,
    draft,
    away,
    shots: [
      { at: [0, 2.6, -1], yaw: 0.12, pitch: 0.14, fit: [5, 9], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
      { at: [sheet.x, sheet.y, sheet.z], yaw: 0.06, pitch: 0.06, fit: [SW, SH], rect: [0.04, 0.14, 0.96, 0.6], ap: 0.06, dim: 1 },
      { at: [0, 3.2, 0], yaw: 0.02, pitch: 0.06, fit: [2.65, 4.2], rect: [0.04, 0.1, 0.96, 0.63], ap: 0.04, dim: 1, arc: 0.3 },
      { at: [0, 3.1, 0.7], yaw: 0.02, pitch: 0.06, fit: [2.2, 4.1], rect: [0.04, 0.1, 0.96, 0.63], ap: 0.035, dim: 1, arc: 0.4 },
      { at: [draft.x, draft.y, draft.z], yaw: -0.03, pitch: 0.05, fit: [DW, DH], rect: [0.04, 0.12, 0.96, 0.6], ap: 0.065, dim: 1 },
      { at: [0, 3.25, -0.45], yaw: 0.0, pitch: 0.06, fit: [2.7, 4.1], rect: [0.04, 0.1, 0.96, 0.63], ap: 0.035, dim: 1, arc: 0.4 },
      { at: [0, 2.6, -1.5], yaw: -0.2, pitch: 0.3, fit: [6, 10], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.55, arc: 0.8 },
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
  let L: Layout = layout(s.view.tall);
  let pressed = false;
  let pressedAt = -10;

  const place = (p: number) => {
    const now = s.view.now;
    const tall = s.view.tall;
    ground.place(lerp(0.5, 0.9, tw(p, 0, 0.8)));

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
    // the sheet is the subject at In and Out; a source at Number; quiet while the invoice is made
    const sheetFace = p < 2.15 ? 1 : p < 4.3 ? (tall ? 0.06 : 0.25) : 1;
    lightPane(sheet, { gain: 1.2 * sheetFace, opacity: seg(p, 0.1, 0.3), rimK: 0.5, now });
    onPane(sheet, SHEET_PX.w, SHEET_PX.h, sheetAnchors.row.x, sheetAnchors.row.y, A);
    const pulse = 0.85 + 0.15 * Math.sin(now * 3);
    rowGlow.set(A.x, A.y, A.z + 0.05, 2.8, (0.3 * tw(p, 0.7, 0.95) * pulse) * (p < 2.15 ? 1 : 0.25) + 0.4 * Math.exp(-Math.abs(p - 4.65) * 14));

    // ---------- Number: part by part, each tied to its source ----------
    const kStrip = tw(p, 1.05, 1.35);
    apply(strip.g, mix({ ...L.strip, y: L.strip.y - 0.4, s: 0.8 }, L.strip, kStrip));
    const shown = p < 1.3 ? 0 : Math.min(parts.length, 1 + Math.floor((p - 1.3) / 0.1));
    if (shown !== shownParts) {
      shownParts = shown;
      numberTex.redraw(drawNumber(shown));
    }
    const stripFace = p < 2.3 ? 1 : 0.3;
    lightPane(strip, { gain: 1.25 * stripFace, opacity: seg(kStrip, 0, 0.3) * (1 - tw(p, 3.6, 4.0)), rimK: 0.55, now, seed: 1 });
    const kReg = tw(p, 1.05, 1.45);
    apply(reg.g, mix({ ...L.reg, z: L.reg.z - 1.2, s: 0.85 }, L.reg, kReg));
    const state = p >= 4.45 ? 2 : p >= 2.68 ? 1 : 0;
    if (state !== regState) {
      regState = state;
      regTex.redraw(drawRegister(state));
    }
    const regFace = p < 2.15 ? 1 : p < 3.0 ? 1 : p < 4.3 ? (tall ? 0.06 : 0.3) : 1;
    lightPane(reg, { gain: 1.2 * regFace, opacity: seg(kReg, 0, 0.3), rim: state === 2 && p > 4.5 ? LIME : AMBER, rimK: 0.5 + 1.2 * Math.exp(-Math.abs(p - 4.5) * 10), now, seed: 2 });
    onPane(reg, REG_PX.w, REG_PX.h, regAnchors.made.x, regAnchors.made.y, A);
    regGlow.set(A.x, A.y, A.z + 0.05, 2.6, 0.3 * tw(p, 2.66, 2.8) * regFace);
    // the threads: the code and the date from the row, the sequence from the register
    const sources = [null, sheetAnchors.code, sheetAnchors.date, sheetAnchors.date, regAnchors.last];
    parts.forEach((_, i) => {
      const src = sources[i];
      const k = tw(p, 1.3 + i * 0.1, 1.45 + i * 0.1) * (1 - tw(p, 2.1, 2.4));
      if (!src) return threads[i].set(A, A, 0, 0, AMBER);
      if (i === 4) onPane(reg, REG_PX.w, REG_PX.h, src.x, src.y, A);
      else onPane(sheet, SHEET_PX.w, SHEET_PX.h, src.x, src.y, A);
      onPane(strip, NUMBER_PX.w, NUMBER_PX.h, partAnchors[i].x, partAnchors[i].y, B);
      threads[i].set(A, B, k, 0.9, AMBER, new THREE.Vector3(0, 0, 0.4));
    });

    // ---------- Made: the template fills and becomes the invoice; the draft email ----------
    const kTpl = tw(p, 2.05, 2.3);
    const kPage = tw(p, 2.3, 2.65);
    apply(tpl.g, mix({ ...L.page, z: L.page.z - 0.8, s: 0.8 }, L.page, kTpl));
    lightPane(tpl, { gain: 1.15, opacity: seg(kTpl, 0, 0.4) * (1 - seg(kPage, 0.6, 1)), rimK: 0.5, now, seed: 3 });
    apply(page, { ...L.page, z: L.page.z + 0.01 });
    // on the phone the page sits over the register: it goes once the email is sent
    page.visible = kPage > 0.001 && p < 5.6 && !(tall && p > 4.1);
    pageMat.uniforms.reveal.value = kPage;
    const pageFace = p < 3.0 ? 1 : p < 4.3 ? (tall ? 0.1 : 0.35) : tall ? 0.1 : 0.6;
    pageMat.uniforms.gain.value = 0.95 * pageFace;
    pageMat.uniforms.rimK.value = 0.18 + (1 - kPage) * 1.4;
    // a thread from the number to the page's number field as it fills
    onPane(strip, NUMBER_PX.w, NUMBER_PX.h, NUMBER_PX.w / 2, NUMBER_PX.h - 20, A);
    page.updateMatrix();
    B.set(-IW * 0.2, IH * 0.22, 0.01).applyMatrix4(page.matrix);
    pageThread.set(A, B, tw(p, 2.1, 2.35) * (1 - tw(p, 2.7, 3.0)), 0.8, AMBER, new THREE.Vector3(0, 0.3, 0.3));
    const kDraft = tw(p, 2.55, 2.85);
    apply(draft.g, mix({ ...L.draft, z: L.draft.z - 1.0, s: 0.8 }, L.draft, kDraft));
    // Out: the email goes
    const kGo = tw(p, 4.05, 4.45, E.io);
    if (kGo > 0) apply(draft.g, flyPose(L.draft, L.away, kGo, 1.2, fly));
    const ds = p >= 4.05 ? "sent" : p >= 2.9 ? "draft" : "forming";
    if (ds !== draftState) {
      draftState = ds;
      draftTex.redraw(drawDraft(ds as "forming" | "draft" | "sent"));
    }
    const since = now - pressedAt;
    const showPressed = pressed && p > 3.5;
    lightPane(draft, {
      gain: 1.25,
      opacity: seg(kDraft, 0, 0.3) * (1 - seg(kGo, 0.7, 1)),
      rim: showPressed ? LIME : AMBER,
      rimK: 0.6 + (showPressed ? 0.3 : 0) + (since < 1.2 ? Math.exp(-since * 2.2) * 1.4 : 0) + kGo * 1.5,
      now,
      seed: 4,
    });
    ripple(showPressed ? since : -1, 4.4);
    streak.set(draft.g.position.x, draft.g.position.y, draft.g.position.z, 2.5 * (1 - kGo) + 0.4, kGo > 0 && kGo < 1 ? 1.2 * Math.sin(kGo * Math.PI) : 0);
    // the PDF flies from the page into the email
    const kChip = tw(p, 2.66, 2.9);
    page.updateMatrix();
    A.set(0, -IH * 0.3, 0.02).applyMatrix4(page.matrix);
    onPane(draft, DRAFT_PX.w, DRAFT_PX.h, draftAnchors.att.x, draftAnchors.att.y, B);
    apply(chip.g, flyPose({ ...L.page, x: A.x, y: A.y, z: A.z, s: 1 }, { ...L.draft, x: B.x, y: B.y, z: B.z + 0.02, s: 1 }, kChip, 0.6, fly));
    lightPane(chip, { gain: 1.4, opacity: kChip > 0 && kChip < 1 ? 1 - seg(kChip, 0.85, 1) : 0, rimK: 1, now, seed: 5 });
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
      pressRect: (out: Rect) => s.rectOf(draft.g, DW, DH, out),
      setPressed: (x) => {
        if (x && !pressed) pressedAt = s.view.now;
        pressed = x;
      },
    },
  };
}
