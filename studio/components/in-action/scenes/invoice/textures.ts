// Scene "The invoice is ready when it is due": everything drawn on a canvas. Light on dark on the panes
// of glass; ink on paper for the invoice itself, the first paper in the scene. All of it made up
// (lib/in-action/invoice.ts).
import {
  client,
  draftEmail,
  due,
  firm,
  invoiceLine,
  invoiceNumber,
  nextDate,
  parts,
  pdfName,
  registerRows,
  sheetRows,
  today,
} from "@/lib/in-action/invoice";
import { C, serif } from "../../kit";
import type { Ctx } from "../../kit";
import { L, dashed, font, rr, tagPill, txt } from "../common";

type Pt = { x: number; y: number };

// ---------- the sheet of clients ----------
export const SHEET_PX = { w: 1200, h: 720 };
const rowY = (i: number) => 262 + i * 100;
/** Where the threads leave the due row: the left edge of its band for the code, the right edge for the
 * date (so they cross no word of the sheet on the way out), and the row's middle. */
export const sheetAnchors = { code: { x: 30, y: rowY(due) - 18 } as Pt, date: { x: SHEET_PX.w - 30, y: rowY(due) - 18 } as Pt, row: { x: 600, y: rowY(due) - 16 } as Pt };
const HEAD_F = font(800, 40);
const ROW_F = font(800, 48);
const PILL_PX = 40; // 12 px on a phone
/** moved: the due row shows its next date. The columns are measured, and "Due" has a column of its own
 * after the date, so it never sits on a value. */
export function drawSheet(rowsShown: number, moved: boolean) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Clients", 44, 84, font(800, 54), L.text);
    txt(ctx, `Today: ${today}`, w - 44, 84, font(700, 40), L.muted, "right");
    const heads = ["Code", "How often", "Amount", "Next date"];
    const cells = sheetRows.map((r) => [r.code, r.often, r.amount, r.next]);
    const width = (s: string, f: string) => {
      ctx.font = f;
      return ctx.measureText(s).width;
    };
    const colW = heads.map((hd, i) => Math.max(width(hd, HEAD_F), ...cells.map((c) => width(c[i], ROW_F)), width(nextDate, ROW_F) * (i === 3 ? 1 : 0)));
    ctx.font = font(800, PILL_PX);
    const pillW = ctx.measureText("Due").width + PILL_PX * 1.3;
    // the space left over goes between the columns, evenly
    const spare = (w - 88 - pillW - colW.reduce((a, b) => a + b, 0)) / 4;
    const xs = [44];
    for (let i = 1; i < 4; i++) xs.push(xs[i - 1] + colW[i - 1] + spare);
    heads.forEach((s, i) => txt(ctx, s, xs[i], 168, HEAD_F, L.muted));
    ctx.fillStyle = L.faint;
    ctx.fillRect(36, 190, w - 72, 2);
    sheetRows.slice(0, rowsShown).forEach((r, i) => {
      const y = rowY(i);
      const isDue = i === due && !moved;
      if (i === due) {
        ctx.fillStyle = moved ? "rgba(220,245,155,0.12)" : "rgba(255,197,126,0.16)";
        rr(ctx, 30, y - 64, w - 60, 90, 14);
        ctx.fill();
      }
      const tone = i === due ? (moved ? L.lime : L.amber) : L.text;
      const f = font(i === due ? 800 : 700, 48);
      txt(ctx, r.code, xs[0], y, f, tone);
      txt(ctx, r.often, xs[1], y, f, tone);
      txt(ctx, r.amount, xs[2], y, f, tone);
      txt(ctx, i === due && moved ? nextDate : r.next, xs[3], y, f, tone);
      if (isDue) tagPill(ctx, "Due", w - 44, y - 50, L.amber, PILL_PX);
    });
  };
}

// ---------- the invoice number, part by part ----------
export const NUMBER_PX = { w: 1200, h: 280 };
/** Where each part's thread arrives: the strip's bottom edge, under the part. */
export const partAnchors: Pt[] = parts.map(() => ({ x: 0, y: 0 }));
export function drawNumber(shown: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Invoice number", 44, 72, font(800, 42), L.muted);
    const f = font(800, 96);
    ctx.font = f;
    const dash = ctx.measureText("-").width;
    const widths = parts.map((p) => ctx.measureText(p.text).width);
    const total = widths.reduce((a, b) => a + b, 0) + dash * (parts.length - 1);
    let x = (w - total) / 2;
    parts.forEach((p, i) => {
      if (i < shown) {
        txt(ctx, p.text, x, 200, f, i === 0 ? L.text : L.amber);
        if (i < parts.length - 1 && i + 1 < shown) txt(ctx, "-", x + widths[i], 200, f, L.muted);
      } else dashed(ctx, x - 4, 112, widths[i] + 8, 108, 12);
      partAnchors[i] = { x: x + widths[i] / 2, y: h };
      x += widths[i] + dash;
    });
  };
}

// ---------- the register ----------
export const REG_PX = { w: 1100, h: 560 };
/** state: 0 the two rows there, 1 the new row as Draft, 2 the new row Sent. */
export const regAnchors = { last: { x: 0, y: 0 } as Pt, made: { x: 0, y: 0 } as Pt };
export function drawRegister(state: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Register", 44, 84, font(800, 54), L.text);
    txt(ctx, "Invoices", w - 44, 84, font(700, 40), L.muted, "right");
    txt(ctx, "Number", 44, 166, font(800, 40), L.muted);
    txt(ctx, "Status", 820, 166, font(800, 40), L.muted);
    ctx.fillStyle = L.faint;
    ctx.fillRect(36, 188, w - 72, 2);
    registerRows.forEach((r, i) => {
      const y = 262 + i * 96;
      txt(ctx, r.number, 44, y, font(700, 50), L.text);
      txt(ctx, r.status, 820, y, font(700, 46), L.muted);
    });
    // the last number used is where the next one comes from: its thread leaves the row's left edge
    regAnchors.last = { x: 30, y: 262 + 96 - 18 };
    ctx.fillStyle = "rgba(255,197,126,0.10)";
    rr(ctx, 30, 262 + 96 - 66, w - 60, 94, 14);
    ctx.fill();
    const y = 262 + 2 * 96;
    regAnchors.made = { x: w / 2, y: y - 18 };
    if (state === 0) {
      dashed(ctx, 30, y - 66, w - 60, 94, 14);
      return;
    }
    const sent = state === 2;
    ctx.fillStyle = sent ? "rgba(220,245,155,0.13)" : "rgba(255,197,126,0.15)";
    rr(ctx, 30, y - 66, w - 60, 94, 14);
    ctx.fill();
    txt(ctx, invoiceNumber, 44, y, font(800, 50), sent ? L.lime : L.amber);
    tagPill(ctx, sent ? "Sent" : "Draft", 820, y - 56, sent ? L.lime : L.amber, 38, "left");
  };
}

// ---------- the invoice: the template (an outline in light) and the page (ink on paper) ----------
export const PAGE_PX = { w: 760, h: 1000 };
export function drawInvoice(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = C.white;
  ctx.fillRect(0, 0, w, h);
  txt(ctx, firm, 56, 110, serif(64), C.ink);
  // heavier and larger than the labels, so it keeps its contrast through the bloom off the white page
  txt(ctx, "INVOICE", w - 56, 106, font(900, 46), C.inkDeep, "right");
  ctx.fillStyle = C.line;
  ctx.fillRect(50, 140, w - 100, 3);
  const kv = (k: string, v: string, y: number) => {
    txt(ctx, k, 56, y, font(700, 32), C.ink);
    txt(ctx, v, 56, y + 46, font(800, 40), C.ink);
  };
  kv("Number", invoiceNumber, 210);
  kv("Date", today, 320);
  kv("Bill to", client.name, 430);
  ctx.fillStyle = C.line;
  ctx.fillRect(50, 540, w - 100, 3);
  txt(ctx, invoiceLine.item, 56, 600, font(700, 34), C.ink);
  txt(ctx, invoiceLine.amount, w - 56, 600, font(800, 36), C.ink, "right");
  ctx.fillStyle = C.line;
  ctx.fillRect(50, 640, w - 100, 3);
  txt(ctx, "Total", 56, 710, font(800, 40), C.ink);
  txt(ctx, invoiceLine.amount, w - 56, 710, font(800, 44), C.ink, "right");
  txt(ctx, pdfName, 56, h - 110, font(800, 32), C.ink);
  txt(ctx, "Sample invoice, made-up data", 56, h - 60, font(800, 32), C.ink);
}
/** The template before it fills: the same page as an outline in light, its fields empty. */
export function drawTemplate(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  txt(ctx, "Invoice template", 56, 110, font(800, 48), L.text);
  ctx.fillStyle = L.faint;
  ctx.fillRect(50, 140, w - 100, 2);
  ["Number", "Date", "Bill to"].forEach((k, i) => {
    txt(ctx, k, 56, 210 + i * 110, font(700, 30), L.muted);
    dashed(ctx, 56, 228 + i * 110, 420, 50, 10);
  });
  txt(ctx, "Item", 56, 600, font(700, 30), L.muted);
  dashed(ctx, 56, 620, w - 112, 50, 10);
  txt(ctx, "Total", 56, 740, font(700, 30), L.muted);
  dashed(ctx, w - 280, 702, 224, 56, 10);
}

// ---------- the draft email ----------
export const DRAFT_PX = { w: 1000, h: 760 };
export function drawDraft(state: "forming" | "draft" | "sent") {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Email", 52, 94, font(800, 40), "#fff8ec");
    const sent = state === "sent";
    tagPill(ctx, sent ? "Sent" : "Draft: not sent", w - 48, 26, sent ? L.lime : L.amber, 36);
    txt(ctx, "To", 48, 160, font(700, 38), L.text);
    txt(ctx, draftEmail.to, 150, 160, font(800, 40), L.text);
    txt(ctx, "Subject", 48, 226, font(700, 38), L.text);
    txt(ctx, draftEmail.subject, 232, 226, font(800, 40), L.text);
    ctx.fillStyle = L.faint;
    ctx.fillRect(48, 262, w - 96, 2);
    draftEmail.body.forEach((line, i) => txt(ctx, line, 48, 334 + i * 56, font(600, 40), L.text));
    // the PDF, attached
    const ay = h - 150;
    rr(ctx, 48, ay, 620, 84, 14);
    ctx.strokeStyle = state === "forming" ? L.faint : L.amber;
    ctx.lineWidth = 3;
    if (state === "forming") {
      ctx.setLineDash([14, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.stroke();
      txt(ctx, pdfName, 76, ay + 56, font(800, 36), L.text);
    }
  };
}
export const draftAnchors = { att: { x: 358, y: DRAFT_PX.h - 108 } as Pt };

/** The PDF on its own, as it flies into the email. */
export const CHIP_PX = { w: 620, h: 84 };
export function drawPdfChip(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  txt(ctx, pdfName, 28, 56, font(800, 36), L.amber);
}
