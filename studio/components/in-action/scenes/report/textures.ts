// Scene "A report comes back checked": everything drawn on a canvas, light on dark until Out, where the
// report is ink on paper. Every name, number and address is made up (lib/in-action/report.ts).
import {
  brief,
  checks,
  drawings,
  email,
  engineer,
  figures,
  firm,
  fixedLine,
  found,
  foundLine,
  handBack,
  job,
  listRows,
  missing,
  question,
  sample,
} from "@/lib/in-action/report";
import { C, cross, tick, type Ctx } from "../../kit";
import { L, dashed, font, rr, tagPill, txt, wrap } from "../common";

type Pt = { x: number; y: number };
const black = (ctx: Ctx, w: number, h: number) => {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
};
const rule = (ctx: Ctx, x: number, y: number, w: number) => {
  ctx.fillStyle = L.faint;
  ctx.fillRect(x, y, w, 2);
};
function docIcon(ctx: Ctx, x: number, y: number, tone: string) {
  ctx.strokeStyle = tone;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 20, y);
  ctx.lineTo(x + 30, y + 10);
  ctx.lineTo(x + 30, y + 38);
  ctx.lineTo(x, y + 38);
  ctx.closePath();
  ctx.stroke();
}

// ---------- In: the email ----------
export const EMAIL_PX = { w: 1024, h: 860 };
export function drawEmail(ctx: Ctx, w: number, h: number) {
  black(ctx, w, h);
  txt(ctx, "Email", 48, 72, font(800, 38), L.muted);
  txt(ctx, "From", 48, 140, font(700, 36), L.muted);
  txt(ctx, `${email.from}, ${email.business}`, 170, 140, font(800, 38), L.text);
  txt(ctx, "To", 48, 192, font(700, 36), L.muted);
  txt(ctx, firm, 170, 192, font(800, 38), L.text);
  const subj = wrap(ctx, email.subject, font(800, 42), w - 96);
  subj.forEach((line, i) => txt(ctx, line, 48, 264 + i * 52, font(800, 42), L.text));
  let y = 264 + subj.length * 52;
  rule(ctx, 48, y - 14, w - 96);
  y += 44;
  email.body.forEach((para) => {
    wrap(ctx, para, font(600, 36), w - 96).forEach((line) => {
      txt(ctx, line, 48, y, font(600, 36), L.text);
      y += 46;
    });
    y += 6;
  });
  // three attachments: the fourth drawing it names is not there
  drawings.forEach((d, i) => {
    if (i === missing) return;
    const x = 48 + i * 316;
    const ay = h - 100;
    rr(ctx, x, ay, 296, 72, 14);
    ctx.strokeStyle = L.faint;
    ctx.lineWidth = 3;
    ctx.stroke();
    docIcon(ctx, x + 20, ay + 17, L.amber);
    txt(ctx, `${d.no}.pdf`, x + 66, ay + 48, font(800, 34), L.text);
  });
}

/** The job: the short brief, and the row it takes in the list. stage: 0 asked, 1 waiting, 2 drafting. */
export const JOB_PX = { w: 900, h: 760 };
export function drawJob(stage: number) {
  return (ctx: Ctx, w: number, h: number) => {
    black(ctx, w, h);
    txt(ctx, job.number, 44, 84, font(800, 50), L.text);
    const tone = stage === 1 ? L.wine : L.amber;
    tagPill(ctx, stage === 0 ? "Asked for" : stage === 1 ? "Waiting" : "Going on", w - 44, 32, tone, 38);
    txt(ctx, "Brief", 44, 160, font(700, 36), L.muted);
    brief.forEach((b, i) => txt(ctx, b, 44, 214 + i * 50, font(800, 38), L.text));
    rule(ctx, 44, 406, w - 88);
    txt(ctx, "Jobs list", 44, 466, font(700, 36), L.muted);
    [...listRows, { number: job.number, site: "Penmoor Street offices", stage: stage === 1 ? "Waiting" : "New" }].forEach((r, i) => {
      const y = 528 + i * 64;
      const mine = i === listRows.length;
      if (mine) {
        ctx.fillStyle = "rgba(255,197,126,0.14)";
        rr(ctx, 30, y - 44, w - 60, 62, 12);
        ctx.fill();
      }
      const c = mine ? (stage === 1 ? L.wine : L.amber) : L.text;
      txt(ctx, r.number, 44, y, font(800, 36), c);
      txt(ctx, r.site, 330, y, font(700, 36), c);
    });
  };
}

// ---------- Complete? ----------
export const CHECK_PX = { w: 1000, h: 760 };
/** Where the drafted question's thread leaves: the missing row's right end. */
export const checkAnchors = { missing: { x: 0, y: 0 } as Pt };
/** shown: rows lit so far (0 to 4); arrived: PD-213 came in. */
export function drawComplete(shown: number, arrived: boolean) {
  return (ctx: Ctx, w: number, h: number) => {
    black(ctx, w, h);
    txt(ctx, "Complete?", 44, 84, font(800, 52), L.text);
    txt(ctx, "4 named", w - 44, 84, font(700, 44), L.muted, "right");
    rule(ctx, 44, 116, w - 88);
    drawings.forEach((d, i) => {
      const y = 196 + i * 112;
      const lit = i < shown;
      const miss = i === missing && !arrived;
      const tone = !lit ? L.faint : miss ? L.wine : L.lime;
      if (lit) (miss ? cross : tick)(ctx, 72, y - 14, 34, tone, 6);
      else dashed(ctx, 50, y - 42, 46, 46, 10);
      txt(ctx, d.no, 128, y, font(800, 48), lit ? (miss ? L.wine : L.text) : L.muted);
      const note = !lit ? "" : miss ? "not attached" : i === missing ? "arrived" : "attached";
      if (note) txt(ctx, note, w - 44, y, font(800, 44), miss ? L.wine : L.lime, "right");
      if (i === missing) checkAnchors.missing = { x: w - 10, y: y - 14 };
    });
    rule(ctx, 44, 650, w - 88);
    txt(ctx, arrived ? "All four here. It goes on." : shown >= 4 ? "Three of four. It waits." : "What this report needs", 44, 716, font(800, 44), arrived ? L.lime : shown >= 4 ? L.wine : L.muted);
  };
}

/** The question drafted to the sender, in plain words. */
export const ASK_PX = { w: 820, h: 720 };
export const askAnchors = { left: { x: 0, y: 92 } };
export function drawAsk(ctx: Ctx, w: number, h: number) {
  black(ctx, w, h);
  txt(ctx, "Question, drafted", 44, 84, font(800, 48), L.text);
  rule(ctx, 44, 118, w - 88);
  let y = 186;
  question.lines.forEach((para) => {
    wrap(ctx, para, font(600, 46), w - 88).forEach((line) => {
      txt(ctx, line, 44, y, font(600, 46), L.text);
      y += 58;
    });
    y += 8;
  });
  txt(ctx, question.status, 44, h - 44, font(800, 46), L.wine);
}

// ---------- Draft ----------
export const DRAFT_PX = { w: 900, h: 1120 };
/** Where each figure's thread leaves the draft: the end of the value. */
export const draftAnchors = { figures: [] as Pt[], head: { x: 0, y: 90 } as Pt };
export function drawDraft(lit: number) {
  return (ctx: Ctx, w: number, h: number) => {
    black(ctx, w, h);
    txt(ctx, "Draft", 44, 80, font(700, 34), L.muted);
    tagPill(ctx, `Follows ${sample.number}`, w - 44, 28, L.muted, 34);
    txt(ctx, "Review report", 44, 152, font(800, 52), L.text);
    txt(ctx, "Penmoor Street offices, level 1", 44, 206, font(700, 38), L.text);
    rule(ctx, 44, 240, w - 88);
    txt(ctx, "3  The building", 44, 304, font(800, 38), L.text);
    const bars = (y: number, n: number) => {
      ctx.fillStyle = "rgba(243,230,210,0.14)";
      for (let i = 0; i < n; i++) {
        rr(ctx, 44, y + i * 34, i === n - 1 ? 420 : w - 88, 12, 6);
        ctx.fill();
      }
    };
    bars(336, 3);
    draftAnchors.figures = [];
    figures.forEach((f, i) => {
      const y = 476 + i * 150;
      txt(ctx, f.label, 44, y, font(700, 36), L.muted);
      txt(ctx, f.value, w - 44, y + 4, font(800, 52), i < lit ? L.amber : L.text, "right");
      txt(ctx, `${f.from}, ${f.cell}`, 44, y + 56, font(700, 34), i < lit ? L.amber : L.muted);
      draftAnchors.figures.push({ x: w - 4, y: y - 14 });
    });
    txt(ctx, "4  What was found", 44, 958, font(800, 38), L.text);
    bars(990, 2);
    txt(ctx, "Numbers from workbooks and scripts", 44, h - 40, font(800, 36), L.amber);
  };
}

/** The firm's own earlier report: the sample the draft follows. */
export const SAMPLE_PX = { w: 760, h: 940 };
export function drawSample(ctx: Ctx, w: number, h: number) {
  black(ctx, w, h);
  txt(ctx, "Sample", 40, 76, font(700, 34), L.muted);
  txt(ctx, sample.number, 40, 140, font(800, 48), L.text);
  txt(ctx, "The firm's own report", 40, 196, font(700, 36), L.text);
  ctx.fillStyle = "rgba(243,230,210,0.14)";
  for (let i = 0; i < 12; i++) {
    rr(ctx, 40, 260 + i * 52, i % 4 === 3 ? 300 : w - 80, 14, 7);
    ctx.fill();
  }
}

/** Where the numbers come from: the workbook's cells and the script's result. */
export const BOOK_PX = { w: 860, h: 760 };
export const bookAnchors = { cells: [] as Pt[] };
export function drawBook(lit: number) {
  return (ctx: Ctx, w: number, h: number) => {
    black(ctx, w, h);
    txt(ctx, "Sources", 40, 76, font(800, 44), L.text);
    rule(ctx, 40, 108, w - 80);
    bookAnchors.cells = [];
    figures.forEach((f, i) => {
      const y = 196 + i * 190;
      const on = i < lit;
      txt(ctx, f.from, 40, y, font(700, 36), L.muted);
      rr(ctx, 40, y + 22, w - 80, 86, 12);
      ctx.strokeStyle = on ? L.amber : L.faint;
      ctx.lineWidth = 3;
      ctx.stroke();
      txt(ctx, f.cell, 64, y + 80, font(800, 38), on ? L.amber : L.text);
      txt(ctx, f.value, w - 64, y + 80, font(800, 42), on ? L.amber : L.text, "right");
      bookAnchors.cells.push({ x: 0, y: y + 65 });
    });
  };
}

// ---------- Checked ----------
export const CHECKS_PX = { w: 1100, h: 1000 };
/** shown: rows run so far (0 to 10); state of the found one: 0 not yet, 1 found, 2 fixed and passed. */
export function drawChecks(shown: number, state: number) {
  return (ctx: Ctx, w: number, h: number) => {
    black(ctx, w, h);
    txt(ctx, "Script: ten listed faults", 44, 78, font(800, 46), L.text);
    txt(ctx, "The first half", w - 44, 78, font(700, 38), L.muted, "right");
    rule(ctx, 44, 106, w - 88);
    checks.forEach((c, i) => {
      const y = 166 + i * 64;
      const run = i < shown;
      const bad = i === found && state === 1;
      const tone = !run ? L.faint : bad ? L.wine : L.lime;
      if (run) (bad ? cross : tick)(ctx, 66, y - 12, 26, tone, 5);
      else dashed(ctx, 48, y - 34, 36, 36, 8);
      txt(ctx, c, 112, y, font(700, 39), run ? (bad ? L.wine : L.text) : L.muted);
    });
    rule(ctx, 44, 820, w - 88);
    const line = state === 1 ? foundLine : state === 2 ? `${fixedLine} Run again: passes.` : "";
    if (line) wrap(ctx, line, font(800, 38), w - 88).forEach((l, i) => txt(ctx, l, 44, 876 + i * 50, font(800, 38), state === 1 ? L.wine : L.lime));
    else txt(ctx, "Then a person reads every page", 44, 876, font(800, 38), L.muted);
  };
}

// ---------- Your step: the hand-back note ----------
export const NOTE_PX = { w: 1000, h: 1000 };
export function drawNote(signed: boolean) {
  return (ctx: Ctx, w: number, h: number) => {
    black(ctx, w, h);
    txt(ctx, "Hand-back note", 44, 80, font(800, 48), L.text);
    tagPill(ctx, signed ? "Signed" : "To sign", w - 44, 30, signed ? L.lime : L.amber, 34);
    rule(ctx, 44, 112, w - 88);
    let y = 172;
    txt(ctx, "To decide", 44, y, font(800, 36), L.amber);
    y += 54;
    handBack.decide.forEach((d, i) => {
      wrap(ctx, `${i + 1}. ${d}`, font(600, 36), w - 88).forEach((line) => {
        txt(ctx, line, 44, y, font(600, 36), L.text);
        y += 46;
      });
      y += 10;
    });
    y += 16;
    txt(ctx, "Not checked", 44, y, font(800, 36), L.amber);
    y += 54;
    handBack.notChecked.forEach((d) => {
      wrap(ctx, d, font(600, 36), w - 88).forEach((line) => {
        txt(ctx, line, 44, y, font(600, 36), L.text);
        y += 46;
      });
      y += 10;
    });
    rule(ctx, 44, h - 120, w - 88);
    txt(ctx, signed ? `Signed: ${engineer}` : `${engineer}, engineer`, 44, h - 52, font(800, 40), signed ? L.lime : L.muted);
  };
}

// ---------- Out: the report as paper, and the reply drafted ----------
export const PAPER_PX = { w: 840, h: 1100 };
export function drawPaper(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = C.white;
  ctx.fillRect(0, 0, w, h);
  txt(ctx, firm, 56, 106, font(900, 56), C.inkDeep);
  ctx.fillStyle = C.line;
  ctx.fillRect(50, 140, w - 100, 3);
  txt(ctx, "Review report", 56, 240, font(900, 72), C.inkDeep);
  txt(ctx, "Penmoor Street offices", 56, 312, font(800, 46), C.inkDeep);
  txt(ctx, "Level 1 fit-out", 56, 370, font(800, 46), C.inkDeep);
  txt(ctx, `${job.number}, revision A`, 56, 456, font(800, 44), C.inkDeep);
  ctx.fillStyle = C.line;
  ctx.fillRect(50, 500, w - 100, 3);
  txt(ctx, `Approved: ${engineer}`, 56, 568, font(800, 44), C.inkDeep);
  // the signature, in ink
  ctx.strokeStyle = C.inkDeep;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(70, 740);
  ctx.bezierCurveTo(120, 650, 150, 770, 200, 710);
  ctx.bezierCurveTo(240, 660, 260, 750, 320, 720);
  ctx.bezierCurveTo(360, 700, 400, 730, 470, 710);
  ctx.stroke();
  ctx.fillStyle = C.line;
  ctx.fillRect(56, 780, 520, 3);
  txt(ctx, `Signed, ${engineer}`, 56, 840, font(800, 44), C.inkDeep);
  txt(ctx, "Sample report,", 56, h - 110, font(800, 44), C.inkDeep);
  txt(ctx, "made-up job", 56, h - 52, font(800, 44), C.inkDeep);
}

/** The reply, drafted in the sender's own thread: compact, so it reads beside the report on a phone. */
export const REPLY_PX = { w: 900, h: 360 };
export function drawReply(ctx: Ctx, w: number, h: number) {
  black(ctx, w, h);
  txt(ctx, `Reply to ${email.from}`, 44, 84, font(800, 50), L.text);
  tagPill(ctx, "Draft", w - 44, 30, L.amber, 42);
  txt(ctx, "In the sender's own thread", 44, 172, font(700, 44), L.muted);
  rule(ctx, 44, 214, w - 88);
  txt(ctx, "Not sent. A person sends it.", 44, 300, font(800, 46), L.lime);
}
