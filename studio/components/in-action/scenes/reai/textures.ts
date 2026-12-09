// Scene "Customers get an answer at midnight": everything drawn on a canvas, light on dark on panes of
// glass. No messaging service's look: plain outlined boxes, no avatars, no ticks, no brand colours. All
// of it made up (lib/in-action/reai.ts).
import { agent, ask, burst, checkWords, clock, customer, handedWords, handoverWhy, listing, record, reply, suggested } from "@/lib/in-action/reai";
import type { Ctx } from "../../kit";
import { L, font, rr, tagPill, txt, wrap } from "../common";

type Pt = { x: number; y: number };
const TONE = { amber: L.amber, lime: L.lime, wine: L.wine } as const;

// ---------- the phone ----------
export const PHONE_PX = { w: 800, h: 1500 };
const HEAD = 250; // the header: the clock and who writes
const PAD = 40;
const MAXW = 600;
const F = 44;
const LH = 56;
const GAP = 26;

/** What the phone shows. */
export type PhoneState = {
  /** How many of the customer's first messages show (0 to 3). */
  burst: number;
  /** How many parts of the reply show (0: none). */
  reply: number;
  checked: boolean;
  /** The commission question, and the note that it was handed over. */
  ask: boolean;
  handed: boolean;
  /** The agent's own reply, sent. */
  sent: boolean;
};

type Word = { w: string; fact?: number; tail?: string };
type Placed = { lines: { words: (Word & { x: number })[] }[]; w: number; h: number };
/** Lays words out into lines no wider than MAXW, keeping each word's fact. */
function layWords(ctx: Ctx, words: Word[]): Placed {
  ctx.font = font(600, F);
  const space = ctx.measureText(" ").width;
  const lines: Placed["lines"] = [];
  let line: (Word & { x: number })[] = [];
  let x = 0;
  let widest = 0;
  for (const word of words) {
    ctx.font = font(word.fact !== undefined ? 800 : 600, F);
    let ww = ctx.measureText(word.w).width;
    ctx.font = font(600, F);
    if (word.tail) ww += ctx.measureText(word.tail).width;
    if (line.length && x + ww > MAXW) {
      lines.push({ words: line });
      widest = Math.max(widest, x - space);
      line = [];
      x = 0;
    }
    line.push({ ...word, x });
    x += ww + space;
  }
  if (line.length) {
    lines.push({ words: line });
    widest = Math.max(widest, x - space);
  }
  return { lines, w: widest, h: lines.length * LH };
}
const plain = (s: string): Word[] => s.split(" ").map((w) => ({ w }));
/** The reply's words; punctuation that follows a fact stays on its word, in plain light. */
const replyWords = (parts: number): Word[] => {
  const out: Word[] = [];
  for (const r of reply.slice(0, parts)) {
    r.t.split(" ").forEach((tok, j) => {
      if (!tok) return;
      if (j === 0 && out.length && r.fact === undefined) out[out.length - 1].tail = (out[out.length - 1].tail ?? "") + tok;
      else out.push({ w: tok, fact: r.fact });
    });
  }
  return out;
};

/** Where each tied fact's thread arrives on the phone (canvas pixels): the reply box's right edge, at
 * the line the fact starts on, so the thread never crosses the reply's words. Set when the phone is drawn. */
export const factAnchors: Record<number, Pt> = {};
/** Where the reply's box and the newest box sit, for the lamp and the ring. */
export const phoneAnchors = { reply: { x: 0, y: 0 } as Pt, last: { x: 0, y: 0 } as Pt, ask: { x: 0, y: 0 } as Pt };

export function drawPhone(st: PhoneState) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    // the boxes, laid out from the top, then scrolled so the newest is in view
    type Box = { who: "them" | "reai" | "agent"; label?: string; words: Word[]; tone: string; pill?: { s: string; tone: string }; isAsk?: boolean };
    const boxes: Box[] = burst.slice(0, st.burst).map((m) => ({ who: "them" as const, words: plain(m), tone: L.faint }));
    if (st.reply > 0)
      boxes.push({ who: "reai", label: `Reai, for ${agent}`, words: replyWords(st.reply), tone: L.amber, pill: st.checked ? { s: checkWords, tone: L.lime } : undefined });
    if (st.ask) boxes.push({ who: "them", words: plain(ask), tone: L.faint, isAsk: true, pill: st.handed ? { s: handedWords, tone: L.wine } : undefined });
    if (st.sent) boxes.push({ who: "agent", label: agent, words: plain(suggested), tone: L.lime });
    const placed = boxes.map((b) => layWords(ctx, b.words));
    const tops: number[] = [];
    const starts: number[] = [];
    let y = HEAD + 30;
    boxes.forEach((b, i) => {
      starts.push(y);
      if (b.label) y += 58;
      tops.push(y);
      y += placed[i].h + 44 + GAP + (b.pill ? 96 : 0);
    });
    // scrolled by whole messages: the first one shown starts just under the header, none is cut by it
    const over = Math.max(0, y - (h - 20));
    const first = starts.findIndex((s0) => s0 - starts[0] >= over);
    const scroll = first < 0 ? 0 : starts[first] - starts[0];
    const seen: Record<number, boolean> = {};
    for (const k in factAnchors) delete factAnchors[k];
    ctx.save();
    ctx.translate(0, -scroll);
    boxes.forEach((b, i) => {
      if (i < first) return;
      const p = placed[i];
      const bw = p.w + 56;
      const bh = p.h + 44;
      const top = tops[i];
      const left = b.who === "them";
      const x0 = left ? PAD : w - PAD - bw;
      if (b.label) txt(ctx, b.label, left ? x0 : x0 + bw, top - 16, font(800, 44), b.tone, left ? "left" : "right");
      rr(ctx, x0, top, bw, bh, 26);
      ctx.strokeStyle = b.tone;
      ctx.lineWidth = left ? 3 : 4;
      ctx.stroke();
      if (!left) {
        ctx.fillStyle = b.who === "agent" ? "rgba(220,245,155,0.08)" : "rgba(255,197,126,0.08)";
        ctx.fill();
      }
      p.lines.forEach((ln, li) => {
        const by = top + 22 + (li + 1) * LH - 14;
        ln.words.forEach((wd) => {
          const isFact = wd.fact !== undefined;
          txt(ctx, wd.w, x0 + 28 + wd.x, by, font(isFact ? 800 : 600, F), isFact ? L.amber : L.text);
          ctx.font = font(isFact ? 800 : 600, F);
          if (wd.tail) txt(ctx, wd.tail, x0 + 28 + wd.x + ctx.measureText(wd.w).width, by, font(600, F), L.text);
          // the thread for a fact arrives at the box's right edge, at the line the fact starts on
          if (isFact && !(wd.fact! in seen)) {
            seen[wd.fact!] = true;
            factAnchors[wd.fact!] = { x: x0 + bw, y: by - 16 - scroll };
          }
        });
      });
      if (b.who === "reai") phoneAnchors.reply = { x: x0 + bw / 2, y: top + bh / 2 - scroll };
      if (b.isAsk) phoneAnchors.ask = { x: x0 + bw / 2, y: top + bh / 2 - scroll };
      if (b.pill) tagPill(ctx, b.pill.s, left ? PAD : w - PAD, top + bh + 18, b.pill.tone, 44, left ? "left" : "right");
      phoneAnchors.last = { x: x0 + bw, y: top - scroll };
    });
    ctx.restore();
    // the header over everything that scrolls under it
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, HEAD);
    txt(ctx, clock, w / 2, 104, font(800, 76), "#ffdcae", "center"); // a paler amber, so it reads through the glass
    txt(ctx, customer, w / 2, 166, font(800, 46), L.text, "center");
    txt(ctx, "Sample conversation, made up", w / 2, 220, font(700, 44), L.muted, "center");
    ctx.fillStyle = L.faint;
    ctx.fillRect(PAD, HEAD - 4, w - 2 * PAD, 2);
  };
}

// ---------- the ring: it fills while it waits, and starts again at each message ----------
export const RING_PX = { w: 900, h: 220 };
/** fill 0 to 1; done: no more came, it answers. */
export function drawRing(fill: number, done: boolean) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    const cx = 108;
    const cy = h / 2;
    const r = 72;
    ctx.lineWidth = 14;
    ctx.strokeStyle = L.faint;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = done ? L.lime : L.amber;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, done ? 1 : fill));
    ctx.stroke();
    ctx.lineCap = "butt";
    txt(ctx, done ? "No more came" : "Waiting for more", 220, 100, font(800, 54), done ? L.lime : L.text);
    txt(ctx, done ? "Answering all three" : "Starts again at each message", 220, 164, font(700, 42), L.muted);
  };
}

// ---------- the listing ----------
export const LIST_PX = { w: 1200, h: 940 };
const VX = 400;
const lineY = (i: number) => 300 + i * 96;
/** Where each line's thread leaves: the left edge of its row, so it crosses no label on the way. */
export const listAnchors: Pt[] = listing.lines.map(() => ({ x: 0, y: 0 }));
/** tied: the lines a thread leaves from glow. */
export function drawListing(tied: boolean) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Listing", 48, 72, font(800, 40), L.muted);
    tagPill(ctx, `Agent: ${agent}`, w - 48, 26, L.muted, 34);
    txt(ctx, listing.title, 48, 146, font(800, 58), L.text);
    txt(ctx, listing.kind, 48, 200, font(700, 38), L.muted);
    ctx.fillStyle = L.faint;
    ctx.fillRect(40, 226, w - 80, 2);
    const facts = new Set(reply.filter((r) => r.fact !== undefined).map((r) => r.fact));
    listing.lines.forEach((ln, i) => {
      const y = lineY(i);
      const hot = tied && facts.has(i);
      if (hot) {
        ctx.fillStyle = "rgba(255,197,126,0.14)";
        rr(ctx, 30, y - 60, w - 60, 84, 14);
        ctx.fill();
      }
      txt(ctx, ln.label, 48, y, font(700, 40), L.muted);
      txt(ctx, ln.value, VX, y, font(800, 44), hot ? L.amber : L.text);
      listAnchors[i] = { x: 30, y: y - 18 };
    });
    txt(ctx, "Sample listing, made up", 48, h - 40, font(700, 36), L.muted);
  };
}

// ---------- the handover card ----------
export const CARD_PX = { w: 1000, h: 860 };
/** taken: the agent took it, and the reply is theirs. */
export function drawCard(taken: boolean) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    tagPill(ctx, taken ? `Taken by ${agent}` : handedWords, 48, 36, taken ? L.lime : L.wine, 38, "left");
    txt(ctx, `From ${customer}`, w - 48, 96, font(700, 38), L.muted, "right");
    let y = 196;
    for (const line of wrap(ctx, `"${ask}"`, font(800, 46), w - 96)) {
      txt(ctx, line, 48, y, font(800, 46), L.text);
      y += 60;
    }
    y += 16;
    txt(ctx, "Why it came to you", 48, y, font(700, 38), L.muted);
    y += 50;
    for (const line of wrap(ctx, handoverWhy, font(700, 40), w - 96)) {
      txt(ctx, line, 48, y, font(700, 40), L.text);
      y += 48;
    }
    y += 8;
    ctx.fillStyle = L.faint;
    ctx.fillRect(40, y, w - 80, 2);
    y += 62;
    txt(ctx, taken ? "Your reply, sent" : "Suggested reply", 48, y, font(700, 38), taken ? L.lime : L.muted);
    y += 56;
    for (const line of wrap(ctx, suggested, font(700, 40), w - 96)) {
      txt(ctx, line, 48, y, font(700, 40), taken ? L.lime : L.amber);
      y += 54;
    }
  };
}

// ---------- the record ----------
export const RECORD_PX = { w: 1000, h: 820 };
/** shown: how many of the record's lines show. */
export function drawRecord(shown: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Record", 48, 84, font(800, 54), L.text);
    txt(ctx, `${customer}, ${clock}`, w - 48, 84, font(700, 40), L.muted, "right");
    ctx.fillStyle = L.faint;
    ctx.fillRect(40, 116, w - 80, 2);
    let y = 196;
    record.slice(0, shown).forEach((r) => {
      const tone = TONE[r.tone];
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.arc(64, y - 14, 10, 0, Math.PI * 2);
      ctx.fill();
      for (const line of wrap(ctx, r.text, font(700, 40), w - 150)) {
        txt(ctx, line, 96, y, font(700, 40), L.text);
        y += 52;
      }
      y += 34;
    });
  };
}
