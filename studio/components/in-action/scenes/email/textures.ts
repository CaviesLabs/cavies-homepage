// Scene "An email becomes a job": everything drawn on a canvas, light on dark (the glass shader takes
// the canvas as light). Every name, business, address and number is made up (lib/in-action/email.ts).
import { email, firm, folders, jobFolder, listRows, newRow, proposed, templateFolder, templates } from "@/lib/in-action/email";
import { L, dashed, font, rr, tagPill, txt, wrap } from "../common";
import type { Ctx } from "../../kit";

type Pt = { x: number; y: number };

// ---------- the email ----------
export const EMAIL_PX = { w: 1024, h: 800 };
/** Where a thread leaves each word the system reads: the word's right end, where nothing follows it on
 * its line (filled by the first draw). */
export const emailAnchors = { address: { x: 0, y: 0 } as Pt, client: { x: 0, y: 0 } as Pt, att: [{ x: 0, y: 0 }, { x: 0, y: 0 }] as Pt[] };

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

/** read: 0 nothing marked, 1 the address lit, 2 the client lit too. */
export function drawEmail(read: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Email", 48, 72, font(800, 38), L.muted);
    txt(ctx, email.time, w - 48, 72, font(700, 38), L.muted, "right");
    txt(ctx, "From", 48, 140, font(700, 36), L.muted);
    txt(ctx, `${email.from}, ${email.business}`, 170, 140, font(800, 38), L.text);
    txt(ctx, "To", 48, 192, font(700, 36), L.muted);
    txt(ctx, email.to, 170, 192, font(800, 38), L.text);
    // the subject, with the address the system reads
    const subjectFont = font(800, 46);
    const head = "Fee proposal: ";
    ctx.font = subjectFont;
    const hw = ctx.measureText(head).width;
    const addr = email.subject.slice(head.length);
    const aw = ctx.measureText(addr).width;
    txt(ctx, head, 48, 272, subjectFont, L.text);
    if (read >= 1) {
      ctx.fillStyle = "rgba(255,197,126,0.16)";
      rr(ctx, 48 + hw - 8, 228, aw + 16, 60, 10);
      ctx.fill();
    }
    txt(ctx, addr, 48 + hw, 272, subjectFont, read >= 1 ? L.amber : L.text);
    if (read >= 1) {
      ctx.fillStyle = L.amber;
      ctx.fillRect(48 + hw, 284, aw, 3);
    }
    emailAnchors.address = { x: 48 + hw + aw + 10, y: 256 };
    ctx.fillStyle = L.faint;
    ctx.fillRect(48, 316, w - 96, 2);
    let y = 378;
    const bodyFont = font(600, 36);
    email.body.forEach((para, i) => {
      wrap(ctx, para, bodyFont, w - 96).forEach((line) => {
        txt(ctx, line, 48, y, bodyFont, L.text);
        y += 46;
      });
      if (i === 0) y += 8;
    });
    y += 14;
    txt(ctx, email.sign[0], 48, y, bodyFont, L.muted);
    txt(ctx, email.sign[1], 48, y + 46, bodyFont, L.text);
    // the business the system reads as the client
    ctx.font = font(800, 36);
    const cw = ctx.measureText(email.sign[2]).width;
    if (read >= 2) {
      ctx.fillStyle = "rgba(255,197,126,0.16)";
      rr(ctx, 40, y + 62, cw + 16, 54, 10);
      ctx.fill();
    }
    txt(ctx, email.sign[2], 48, y + 100, font(800, 36), read >= 2 ? L.amber : L.text);
    if (read >= 2) {
      ctx.fillStyle = L.amber;
      ctx.fillRect(48, y + 110, cw, 3);
    }
    emailAnchors.client = { x: 48 + cw + 10, y: y + 88 };
    // the two attachments
    email.attachments.forEach((a, i) => {
      const x = 48 + i * 470;
      const ay = h - 104;
      rr(ctx, x, ay, 440, 72, 14);
      ctx.strokeStyle = L.faint;
      ctx.lineWidth = 3;
      ctx.stroke();
      docIcon(ctx, x + 22, ay + 17, L.amber);
      txt(ctx, a, x + 74, ay + 48, font(800, 34), L.text);
      emailAnchors.att[i] = { x: x + 220, y: ay + 36 };
    });
  };
}

/** One attachment on its own, as it flies into the folder. */
export const ATT_PX = { w: 440, h: 72 };
export function drawAttachment(name: string) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    docIcon(ctx, 22, 17, L.amber);
    txt(ctx, name, 74, 48, font(800, 34), L.text);
  };
}

// ---------- the proposed job ----------
const CARD_W = 900;
export const CARD_PX = { w: CARD_W, h: 800 };
/** Where each proposed value's thread arrives: the card's edge, on the value's line (the number from the
 * list, on the right; the address and the client from the email, on the left). */
export const cardAnchors = { number: { x: CARD_W, y: 232 }, address: { x: 0, y: 412 }, client: { x: 0, y: 578 } };
export function drawCard(confirmed: boolean) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Proposed job", 44, 84, font(800, 46), L.text);
    tagPill(ctx, confirmed ? "Confirmed" : "Proposed", w - 44, 32, confirmed ? L.lime : L.amber, 40);
    const figure = confirmed ? L.lime : L.amber;
    const row = (label: string, value: string, source: string, y: number, px: number) => {
      txt(ctx, label, 44, y, font(700, 34), L.muted);
      txt(ctx, value, 44, y + px + 6, font(800, px), figure);
      txt(ctx, source, w - 44, y, font(600, 34), L.muted, "right");
    };
    row("Proposal number", proposed.number, "next in the list", 180, 72);
    row("Address", proposed.address, "from the subject", 372, 54);
    row("Client", proposed.client, "from the signature", 538, 54);
    ctx.fillStyle = L.faint;
    ctx.fillRect(44, 680, w - 88, 2);
    txt(
      ctx,
      confirmed ? "Confirmed. The job is made on Next." : "Nothing is made until you confirm.",
      44,
      738,
      font(800, 34),
      confirmed ? L.lime : L.muted,
    );
  };
}

// ---------- where the job lives ----------
export const TILE_PX = { w: 760, h: 200 };
/** A folder: empty (an outline: not made), made, or made with what went into it. */
export function drawTile(k: number, state: "empty" | "made" | "full") {
  const root = k < 0;
  const name = root ? jobFolder : folders[k];
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    if (state === "empty") {
      dashed(ctx, 8, 8, w - 16, h - 16, 22);
      return;
    }
    // the folder's shape in light
    ctx.strokeStyle = state === "full" ? L.amber : L.muted;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(34, 62);
    ctx.lineTo(70, 62);
    ctx.lineTo(82, 76);
    ctx.lineTo(126, 76);
    ctx.lineTo(126, 132);
    ctx.lineTo(34, 132);
    ctx.closePath();
    ctx.stroke();
    txt(ctx, name, 156, root ? 96 : 112, font(800, root ? 40 : 58), L.text);
    if (root) txt(ctx, "Shared folders", 156, 154, font(700, 36), L.muted);
    else if (state === "full")
      txt(ctx, k === templateFolder ? templates.join(", ") : "The email and its two files", 156, 166, font(700, 36), L.amber);
  };
}

export const LIST_PX = { w: 1180, h: 640 };
const COLS = [40, 350, 740]; // the longest client ends inside the new row's band
/** The list of jobs: three rows already there, and the row the new job takes (an outline until made). */
export const listAnchors = { last: { x: COLS[0] + 130, y: 372 } as Pt, made: { x: COLS[0], y: 470 } as Pt };
export function drawList(made: boolean) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Jobs list", 44, 82, font(800, 52), L.text);
    txt(ctx, firm, w - 44, 82, font(700, 40), L.muted, "right");
    ["Number", "Address", "Client"].forEach((s, i) => txt(ctx, s, COLS[i], 160, font(800, 40), L.muted));
    ctx.fillStyle = L.faint;
    ctx.fillRect(36, 182, w - 72, 2);
    const street = (a: string) => a.split(",")[0];
    listRows.forEach((r, i) => {
      const y = 254 + i * 92;
      txt(ctx, r.number, COLS[0], y, font(700, 46), L.text);
      txt(ctx, street(r.address), COLS[1], y, font(700, 46), L.text);
      txt(ctx, r.client, COLS[2], y, font(700, 46), L.text);
    });
    const y = 254 + 3 * 92;
    if (!made) dashed(ctx, 30, y - 62, w - 60, 86, 14);
    else {
      ctx.fillStyle = "rgba(255,197,126,0.14)";
      rr(ctx, 30, y - 62, w - 60, 86, 14);
      ctx.fill();
      txt(ctx, newRow.number, COLS[0], y, font(800, 46), L.amber);
      txt(ctx, street(newRow.address), COLS[1], y, font(800, 46), L.amber);
      txt(ctx, newRow.client, COLS[2], y, font(800, 46), L.amber);
    }
    listAnchors.made = { x: 40, y: y - 18 };
    // the last row's right edge: the thread for the next number leaves from there, crossing nothing
    listAnchors.last = { x: w - 30, y: y - 92 - 16 };
  };
}

export const TPL_PX = { w: 640, h: 300 };
export function drawTemplates(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  txt(ctx, "Templates", 40, 80, font(800, 52), L.text);
  templates.forEach((t, i) => {
    docIcon(ctx, 40, 122 + i * 80, L.amber);
    txt(ctx, t, 94, 156 + i * 80, font(700, 42), L.text);
  });
}
export const TCHIP_PX = { w: 520, h: 80 };
export function drawTemplateChip(name: string) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    docIcon(ctx, 22, 21, L.amber);
    txt(ctx, name, 74, 54, font(800, 40), L.text);
  };
}
