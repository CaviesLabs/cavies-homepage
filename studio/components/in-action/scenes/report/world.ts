// Scene "A report comes back checked": its 3D. Its own p runs from 0 to 7; steps 1 to 6. The report is the
// thing followed. Each step has its own place on a line going right, and the camera flies from one to the
// next; what was is left behind, dim.
//
// In: the email lands, and the job's card forms beside it (the brief, and its row in the list). Complete?:
// the four drawings the email names light one by one; PD-213 is not attached and turns wine, and a question
// to the sender forms beside it; the job card says it waits. Draft: PD-213 flies in, and the draft forms from
// the firm's own sample (behind it), each of its three numbers tied by a thread to the cell or script it came
// from. Checked: the script's ten listed faults run one by one; the tenth is found in wine, fixed, and passes
// on the second run. Your step: the hand-back note, signed by the visitor's press. Out: the report as paper,
// signed, and the reply drafted in the sender's thread.
import * as THREE from "three";
import { checks, found, missing } from "@/lib/in-action/report";
import { glowPaperMaterial } from "../../fx";
import { rrPlane, tw } from "../../kit";
import type { Rect, Shared, Shot, SoundCue, Subject, World } from "../../types";
import type { PressApi } from "../one-press";
import { AMBER, E, LIME, P, WINE, apply, ending, flyPose, floor, glassPane, glow, lerp, lightPane, mix, onPane, seal, seg, thread, type Pose } from "../common";
import {
  ASK_PX,
  BOOK_PX,
  CHECKS_PX,
  CHECK_PX,
  DRAFT_PX,
  EMAIL_PX,
  JOB_PX,
  NOTE_PX,
  PAPER_PX,
  REPLY_PX,
  SAMPLE_PX,
  bookAnchors,
  checkAnchors,
  draftAnchors,
  drawAsk,
  drawBook,
  drawChecks,
  drawComplete,
  drawDraft,
  drawEmail,
  drawJob,
  drawNote,
  drawPaper,
  drawReply,
  drawSample,
} from "./textures";

const STEPS = 6; // in, complete?, draft, checked, sign, out
const DURATION = [0, 2.8, 3.4, 3.4, 4.2, 2.2, 3.0, 2.4];
const FLIGHT: [number, number][] = [
  [0, 1],
  [0, 0.75],
  [0, 0.4],
  [0, 0.45],
  [0, 0.3],
  [0, 0.8],
  [0, 0.7],
  [0, 0.9],
];
export const SIGN = 5;
export type ReportApi = PressApi;

// ---------- sizes, in metres ----------
const size = (w: number, px: { w: number; h: number }) => [w, (w * px.h) / px.w] as const;
const [EW, EH] = size(2.2, EMAIL_PX);
const [JW, JH] = size(1.5, JOB_PX);
const [CW, CH] = size(1.9, CHECK_PX);
const [QW, QH] = size(1.5, ASK_PX);
const [DW, DH] = size(1.6, DRAFT_PX);
const [SW, SH] = size(1.3, SAMPLE_PX);
const [BW, BH] = size(1.45, BOOK_PX);
const [XW, XH] = size(2.2, CHECKS_PX);
const [HW, HH] = size(1.9, NOTE_PX);
const [RW, RH] = size(1.45, PAPER_PX);
const [YW, YH] = size(1.6, REPLY_PX);

const span = (a: Pose, aw: number, ah: number, b: Pose, bw: number, bh: number) => {
  const x0 = Math.min(a.x - aw / 2, b.x - bw / 2);
  const x1 = Math.max(a.x + aw / 2, b.x + bw / 2);
  const y0 = Math.min(a.y - ah / 2, b.y - bh / 2);
  const y1 = Math.max(a.y + ah / 2, b.y + bh / 2);
  return { at: [(x0 + x1) / 2, (y0 + y1) / 2, (a.z + b.z) / 2] as [number, number, number], fit: [x1 - x0, y1 - y0] as [number, number] };
};
const shot = (a: Pose, aw: number, ah: number, b: Pose | null, bw: number, bh: number, rect: Shot["rect"], o: Partial<Shot> = {}): Shot => {
  const g = b ? span(a, aw, ah, b, bw, bh) : { at: [a.x, a.y, a.z] as [number, number, number], fit: [aw * a.s, ah * a.s] as [number, number] };
  return { at: g.at, yaw: b ? (a.ry + b.ry) / 2 : a.ry, pitch: 0.04, fit: g.fit, rect, ap: 0.06, dim: 1, ...o };
};

function layout(tall: boolean) {
  if (!tall) {
    const W: Shot["rect"] = [0.3, 0.05, 0.97, 0.7];
    const em = P(0, 2.45, 0, 0.06);
    // the job card in the email's focus plane, facing the camera (the shot's yaw is -0.03): it read soft
    // when it stood 0.35 m nearer and turned
    const job = P(2.15, 2.5, 0.07, -0.03);
    const chk = P(5.3, 2.5, -0.5, 0.02);
    const ask = P(7.35, 2.45, -0.35, -0.1);
    const sample = P(9.3, 2.45, -1.6, 0.32);
    const draft = P(10.9, 2.5, -0.6, 0.06);
    const book = P(12.75, 2.45, -0.45, -0.08);
    const checks = P(16.2, 2.55, -0.8, 0);
    const note = P(19.9, 2.5, -0.4, -0.03);
    // Out: the signed report square on, in the middle, its reply beside it in the same plane
    const paper = P(23.1, 2.45, -0.8, 0);
    const reply = P(24.95, 2.15, -0.8, 0);
    const out = span(paper, RW, RH, reply, YW, YH);
    return {
      em,
      job,
      chk,
      ask,
      sample,
      draft,
      book,
      checks,
      note,
      paper,
      reply,
      shots: [
        { at: [0.5, 2.5, -1], yaw: 0.12, pitch: 0.12, fit: [8, 4.5], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
        shot(em, EW, EH, job, JW, JH, W),
        shot(chk, CW, CH, ask, QW, QH, W, { arc: 0.5 }),
        shot(draft, DW, DH, book, BW, BH, [0.3, 0.05, 0.97, 0.62], { arc: 0.5 }),
        shot(checks, XW, XH, null, 0, 0, [0.5, 0.05, 0.93, 0.76], { arc: 0.5 }),
        shot(note, HW, HH, null, 0, 0, [0.52, 0.05, 0.92, 0.72], { arc: 0.4, ap: 0.07 }),
        { ...out, at: [paper.x, out.at[1], paper.z], fit: [2 * (reply.x + YW / 2 - paper.x), out.fit[1]], yaw: 0, pitch: 0, rect: W, ap: 0.06, dim: 1, flat: true },
        { at: [23.6, 2.5, -2.4], yaw: -0.12, pitch: 0.26, fit: [8, 4.5], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
      ] as Shot[],
    };
  }
  // a phone: one subject a rest, or two stacked where the step needs both
  const T: Shot["rect"] = [0.03, 0.11, 0.97, 0.7];
  const em = P(0, 2.5, 0, 0);
  const job = P(2.3, 2.5, -0.6, -0.2);
  const chk = P(5.3, 3.25, -0.5, 0);
  const ask = P(5.3, 3.25 - CH / 2 - 0.1 - QH / 2, -0.4, 0);
  const sample = P(3.9, 3.0, -2.2, 0.3);
  const draft = P(9.6, 2.5, -0.6, 0);
  const book = P(11.6, 2.5, -1.4, -0.3);
  const checks = P(14.6, 2.55, -0.8, 0);
  const note = P(18.2, 2.5, -0.4, 0);
  const paper = P(21.6, 2.85, -0.8, 0);
  const reply = P(21.6, 2.85 - RH / 2 - 0.12 - YH / 2, -0.6, 0);
  return {
    em,
    job,
    chk,
    ask,
    sample,
    draft,
    book,
    checks,
    note,
    paper,
    reply,
    shots: [
      { at: [0, 2.6, -1], yaw: 0.1, pitch: 0.12, fit: [4.5, 8], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
      shot(em, EW, EH, null, 0, 0, T),
      shot(chk, CW, CH, ask, QW, QH, T, { arc: 0.5 }),
      shot(draft, DW, DH, null, 0, 0, T, { arc: 0.5 }),
      shot(checks, XW, XH, null, 0, 0, T, { arc: 0.5 }),
      shot(note, HW, HH, null, 0, 0, T, { arc: 0.4, ap: 0.07 }),
      shot(paper, RW, RH, reply, YW, YH, T, { pitch: 0, flat: true }),
      { at: [21.6, 2.6, -1.8], yaw: -0.16, pitch: 0.28, fit: [5, 9], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
    ] as Shot[],
  };
}
type Layout = ReturnType<typeof layout>;

/** A pane's face: full while it is the subject (from a to b of p), quiet before and after. */
const face = (p: number, a: number, b: number, before = 0.25, after = 0.12) => (p < a ? before : p < b ? 1 : after);

export function createWorld(s: Shared): World<ReportApi> {
  const ground = floor(s);
  const tex = s.tex;

  const em = glassPane(s, tex(EMAIL_PX.w, EMAIL_PX.h, drawEmail), EW, EH, 0.07);
  let jobState = -1;
  const jobTex = tex(JOB_PX.w, JOB_PX.h, drawJob(0));
  const job = glassPane(s, jobTex, JW, JH, 0.06);
  let chkState = "";
  const chkTex = tex(CHECK_PX.w, CHECK_PX.h, drawComplete(0, false));
  const chk = glassPane(s, chkTex, CW, CH, 0.06);
  const ask = glassPane(s, tex(ASK_PX.w, ASK_PX.h, drawAsk), QW, QH, 0.06);
  const chip = glassPane(s, tex(440, 72, (ctx, w, h) => drawChip(ctx, w, h)), 0.95, 0.155, 0.03);
  const sample = glassPane(s, tex(SAMPLE_PX.w, SAMPLE_PX.h, drawSample), SW, SH, 0.05);
  let draftLit = -1;
  const draftTex = tex(DRAFT_PX.w, DRAFT_PX.h, drawDraft(0));
  const draft = glassPane(s, draftTex, DW, DH, 0.06);
  let bookLit = -1;
  const bookTex = tex(BOOK_PX.w, BOOK_PX.h, drawBook(0));
  const book = glassPane(s, bookTex, BW, BH, 0.06);
  let checksState = "";
  const checksTex = tex(CHECKS_PX.w, CHECKS_PX.h, drawChecks(0, 0));
  const checksPane = glassPane(s, checksTex, XW, XH, 0.07);
  let noteSigned: boolean | null = null;
  const noteTex = tex(NOTE_PX.w, NOTE_PX.h, drawNote(false));
  const note = glassPane(s, noteTex, HW, HH, 0.07);
  const ripple = seal(note.g);
  const paperMat = glowPaperMaterial(tex(PAPER_PX.w, PAPER_PX.h, drawPaper), RW, RH);
  const paper = new THREE.Group();
  paper.add(new THREE.Mesh(rrPlane(RW, RH, 0.03), paperMat));
  s.root.add(paper);
  const reply = glassPane(s, tex(REPLY_PX.w, REPLY_PX.h, drawReply), YW, YH, 0.05);
  const pool = glow(s, "#ffb978", true);
  const askThread = thread(s);
  const figThreads = [thread(s), thread(s), thread(s)];

  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const fly = new THREE.Vector3();
  const right = new THREE.Vector3(0.45, 0, 0.2);
  const left = new THREE.Vector3(-0.45, 0, 0.2);
  let L: Layout = layout(s.view.tall);
  let pressed = false;
  let pressedAt = -10;

  const place = (p: number) => {
    const now = s.view.now;
    const end = ending(p, STEPS);
    const tall = s.view.tall;
    ground.place(lerp(0.5, 0.9, tw(p, 0, 0.8)) * lerp(1, 0.5, 1 - end));

    // ---------- In ----------
    const kLand = tw(p, 0.15, 0.8, E.out);
    apply(em.g, mix({ ...L.em, y: L.em.y + 3, z: L.em.z - 6, s: 0.55 }, L.em, kLand));
    lightPane(em, { fade: end, gain: face(p, 0, 1.25, 1, 0.12), opacity: seg(p, 0.1, 0.3), rimK: 0.55 + (1 - kLand) * 1.5, now });
    pool.set(L.em.x, 0.01, L.em.z, 5, (tall ? 0.35 : 0.8) * Math.exp(-Math.abs(p - 0.8) * 10) * kLand);
    const kJob = tw(p, 0.5, 0.95);
    apply(job.g, mix({ ...L.job, z: L.job.z - 0.6, s: 0.7 }, L.job, kJob));
    const js = p < 1.6 ? 0 : p < 2.15 ? 1 : 2;
    if (js !== jobState) {
      jobState = js;
      jobTex.redraw(drawJob(js));
    }
    lightPane(job, { fade: end, gain: face(p, 0, 1.25, 1, 0.12), opacity: seg(kJob, 0, 0.4), rim: js === 1 ? WINE : AMBER, rimK: 0.5, now, seed: 1 });

    // ---------- Complete? ----------
    const shown = p < 1.3 ? 0 : Math.min(4, Math.floor(seg(p, 1.3, 1.62) * 4 + 0.001) + (p >= 1.62 ? 1 : 0));
    const arrived = p >= 2.28;
    const cs = `${Math.min(shown, 4)}${arrived}`;
    if (cs !== chkState) {
      chkState = cs;
      chkTex.redraw(drawComplete(Math.min(shown, 4), arrived));
    }
    const kChk = tw(p, 1.05, 1.35);
    apply(chk.g, mix({ ...L.chk, z: L.chk.z - 0.8, s: 0.8 }, L.chk, kChk));
    lightPane(chk, { fade: end, gain: face(p, 1.0, 2.4), opacity: seg(kChk, 0, 0.4), rim: shown >= 4 && !arrived ? WINE : AMBER, rimK: 0.55, now, seed: 2 });
    const kAsk = tw(p, 1.7, 1.95);
    apply(ask.g, mix({ ...L.ask, x: L.ask.x - 0.3, z: L.ask.z - 0.4, s: 0.8 }, L.ask, kAsk));
    lightPane(ask, { fade: end, gain: face(p, 1.0, 2.2, 1, 0.1), opacity: seg(kAsk, 0, 0.4), rim: WINE, rimK: 0.6, now, seed: 3 });
    // the question's thread: from the missing row to the question
    onPane(chk, CHECK_PX.w, CHECK_PX.h, checkAnchors.missing.x, checkAnchors.missing.y, A);
    if (tall) onPane(ask, ASK_PX.w, ASK_PX.h, ASK_PX.w, 70, B);
    else onPane(ask, ASK_PX.w, ASK_PX.h, 0, 70, B);
    askThread.set(A.clone(), B, tw(p, 1.72, 1.92) * (1 - tw(p, 2.05, 2.3)), 0.8, WINE, tall ? new THREE.Vector3(0.6, 0, 0.3) : right, tall ? new THREE.Vector3(0.6, 0, 0.3) : left);
    // PD-213 arrives: a chip flies to its row
    const kChip = tw(p, 2.05, 2.3);
    onPane(chk, CHECK_PX.w, CHECK_PX.h, CHECK_PX.w * 0.4, 196 + missing * 112 - 14, A);
    const from = { ...L.chk, x: L.chk.x - 2.5, y: L.chk.y + 1.5, z: L.chk.z - 1, s: 1 };
    apply(chip.g, flyPose(from, { ...L.chk, x: A.x, y: A.y, z: A.z + 0.05, s: 0.6 }, kChip, 0.5, fly));
    lightPane(chip, { gain: 1, opacity: kChip > 0 && kChip < 1 ? 1 - seg(kChip, 0.85, 1) : 0, rimK: 0.9, now, seed: 4 });

    // ---------- Draft ----------
    const kSample = tw(p, 2.2, 2.5);
    apply(sample.g, mix({ ...L.sample, z: L.sample.z - 0.6 }, L.sample, kSample));
    lightPane(sample, { fade: end, gain: p < 3.2 ? 0.4 : 0.1, opacity: seg(kSample, 0, 0.5), rimK: 0.4, now, seed: 5 });
    const kDraft = tw(p, 2.35, 2.75);
    apply(draft.g, mix({ ...L.sample, s: 0.9 }, L.draft, kDraft));
    const lit = p < 2.7 ? 0 : Math.min(3, Math.floor(seg(p, 2.7, 2.95) * 3) + (p >= 2.95 ? 1 : 0));
    if (lit !== draftLit) {
      draftLit = lit;
      draftTex.redraw(drawDraft(lit));
    }
    lightPane(draft, { fade: end, gain: face(p, 2.2, 3.3), opacity: seg(kDraft, 0, 0.4), rimK: 0.55 + (1 - kDraft) * 1.2, now, seed: 6 });
    const kBook = tw(p, 2.4, 2.7);
    apply(book.g, mix({ ...L.book, z: L.book.z - 0.6, s: 0.8 }, L.book, kBook));
    if (lit !== bookLit) {
      bookLit = lit;
      bookTex.redraw(drawBook(lit));
    }
    lightPane(book, { fade: end, gain: tall ? 0.3 * face(p, 2.2, 3.3) : face(p, 2.2, 3.3), opacity: seg(kBook, 0, 0.4), rimK: 0.5, now, seed: 7 });
    figThreads.forEach((t, i) => {
      const f = draftAnchors.figures[i];
      const c = bookAnchors.cells[i];
      if (!f || !c || tall) {
        t.set(A, B, 0, 0, AMBER);
        return;
      }
      onPane(draft, DRAFT_PX.w, DRAFT_PX.h, f.x, f.y, A);
      onPane(book, BOOK_PX.w, BOOK_PX.h, c.x, c.y, B);
      t.set(A.clone(), B, tw(p, 2.7 + i * 0.08, 2.9 + i * 0.08) * (1 - tw(p, 3.05, 3.3)), 0.85, AMBER, right, left);
    });

    // ---------- Checked ----------
    const run = p < 3.3 ? 0 : Math.min(checks.length, Math.floor(seg(p, 3.3, 3.72) * checks.length) + (p >= 3.72 ? 1 : 0));
    const state = run <= found ? 0 : p < 3.84 ? 1 : 2;
    const xs = `${run}.${state}`;
    if (xs !== checksState) {
      checksState = xs;
      checksTex.redraw(drawChecks(run, state));
    }
    const kX = tw(p, 3.05, 3.35);
    apply(checksPane.g, mix({ ...L.checks, z: L.checks.z - 0.8, s: 0.85 }, L.checks, kX));
    lightPane(checksPane, { fade: end, gain: face(p, 3.0, 4.3), opacity: seg(kX, 0, 0.4), rim: state === 1 ? WINE : state === 2 ? LIME : AMBER, rimK: 0.6, now, seed: 8 });

    // ---------- Your step: the note, signed ----------
    const kN = tw(p, 4.2, 4.6);
    apply(note.g, mix({ ...L.note, z: L.note.z - 0.8, s: 0.85 }, L.note, kN));
    if (noteSigned !== pressed) {
      noteSigned = pressed;
      noteTex.redraw(drawNote(pressed));
    }
    const since = now - pressedAt;
    const showPressed = pressed && p > 4.5;
    // at Out the note is left: on a wide screen it would hang cut at the frame's left edge, so it goes out
    // as the camera arrives at the report
    lightPane(note, {
      fade: end,
      gain: face(p, 4.1, 5.3),
      opacity: seg(kN, 0, 0.4) * (1 - tw(p, 5.3, 5.7)),
      rim: showPressed ? LIME : AMBER,
      rimK: 0.6 + (since < 1.2 ? Math.exp(-since * 2.2) * 0.6 : 0),
      now,
      seed: 9,
    });
    ripple(showPressed ? since : -1, 4.2);

    // ---------- Out: the report as paper, and the reply drafted ----------
    const kP = tw(p, 5.25, 5.75);
    apply(paper, { ...L.paper, y: L.paper.y - (1 - E.out(kP)) * 0.2 });
    paper.visible = kP > 0.001 && p < STEPS + 0.6;
    paperMat.uniforms.reveal.value = kP;
    paperMat.uniforms.gain.value = 0.95 * end;
    paperMat.uniforms.rimK.value = 0.18 + (1 - kP) * 1.4;
    const kY = tw(p, 5.55, 5.9);
    apply(reply.g, mix({ ...L.reply, z: L.reply.z - 0.6, s: 0.85 }, L.reply, kY));
    lightPane(reply, { fade: end, gain: 1, opacity: seg(kY, 0, 0.4), rim: LIME, rimK: 0.5, now, seed: 10 });
  };

  const pressRect = (out: Rect) => s.rectOf(note.g, HW, HH, out);

  // The sounds: a pass for each drawing that is there, an ask for the missing one; a pass for each fault
  // checked, an ask for the one found and a pass when it passes on the second run; paper at Out.
  const sounds: SoundCue[] = [
    ...[0, 1, 2].map((i): SoundCue => ({ at: 1.3 + (0.32 * (i + 0.5)) / 4, name: "pass" })),
    { at: 1.62, name: "ask" },
    { at: 2.3, name: "pass" },
    ...checks.map((_, i): SoundCue => ({ at: 3.3 + (0.42 * (i + 0.5)) / checks.length, name: i === found ? "ask" : "pass" })),
    { at: 3.85, name: "pass" },
    { at: 5.3, name: "paper" },
  ];

  return {
    steps: STEPS,
    duration: DURATION,
    flight: FLIGHT,
    shots: (tall) => (tall === s.view.tall ? L.shots : layout(tall).shots),
    // the drawing in focus, for the layout check: the signed report at Out
    subject: (stop): Subject | null => (stop === STEPS ? { o: paper, x: 0, y: 0, w: RW, h: RH } : null),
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

/** The drawing that arrives: PD-213, as a chip that flies to its row. */
function drawChip(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  ctx.font = "800 34px \"Manrope Variable\", Manrope, Arial, sans-serif";
  ctx.fillStyle = "#ffc57e";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("PD-213.pdf, arrived", 24, 48);
}
