// Scene "And the website it all sits behind": everything drawn on a canvas, light on dark. The site is the
// made-up Fernhill & Co's home page (lib/in-action/website.ts), drawn twice: as a laptop's page and as a
// phone's. No real site, no client's picture: every shape here is drawn by this file.
import { address, business, change, priorities, sectors, servicesBefore } from "@/lib/in-action/website";
import type { Ctx } from "../../kit";
import { L, dashed, font, rr, tagPill, txt, wrap } from "../common";

type Pt = { x: number; y: number };
const black = (ctx: Ctx, w: number, h: number) => {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
};
const outline = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, tone: string, lw = 3) => {
  rr(ctx, x, y, w, h, r);
  ctx.strokeStyle = tone;
  ctx.lineWidth = lw;
  ctx.stroke();
};

/** What the page shows: how many of its four sections are built, how many of the five stops of the
 *  visitor's path are lit, whether it is live, and whether the month-after change has landed. */
export type SiteState = { built: number; lit: number; live: boolean; changed: boolean };
const servicesNow = (changed: boolean) => (changed ? [...servicesBefore, change.added] : servicesBefore);

// ---------- In: the priorities ----------
export const PRI_PX = { w: 900, h: 760 };
export function drawPriorities(shown: number) {
  return (ctx: Ctx, w: number, h: number) => {
    black(ctx, w, h);
    txt(ctx, "Priorities", 48, 84, font(800, 48), L.text);
    if (shown >= priorities.length) tagPill(ctx, "Agreed", w - 44, 36, L.lime, 34);
    priorities.forEach((r, i) => {
      const y = 170 + i * 146;
      if (i >= shown) {
        dashed(ctx, 40, y - 8, w - 80, 120, 16);
        return;
      }
      txt(ctx, r.k, 64, y + 40, font(700, 34), L.muted);
      txt(ctx, r.v, 64, y + 94, font(800, 40), L.text);
    });
  };
}

// ---------- the page on a laptop ----------
export const LAP_PX = { w: 1200, h: 800 };
const LAP = [
  { y: 84, h: 196 }, // home
  { y: 292, h: 152 }, // services
  { y: 456, h: 160 }, // projects
  { y: 628, h: 160 }, // contact, with the enquiry form
];
/** The five stops of the visitor's path, at the page's left margin (a thread between two of them bows out
 *  past the edge, so it crosses no word): home, services, projects, contact, the enquiry form. */
export const lapStops: Pt[] = [
  { x: 20, y: LAP[0].y + 98 },
  { x: 20, y: LAP[1].y + 76 },
  { x: 20, y: LAP[2].y + 80 },
  { x: 20, y: LAP[3].y + 40 },
  { x: 20, y: LAP[3].y + 112 },
];
export const lapPress = { x: 1200 / 2, y: 800 };

export function drawLaptop(st: SiteState) {
  return (ctx: Ctx, w: number, h: number) => {
    black(ctx, w, h);
    // the browser's bar: the address, and whether the page is live
    outline(ctx, 40, 16, w - 80, 54, 27, L.faint);
    [0, 1, 2].forEach((i) => {
      ctx.beginPath();
      ctx.arc(76 + i * 24, 43, 7, 0, Math.PI * 2);
      ctx.fillStyle = L.faint;
      ctx.fill();
    });
    txt(ctx, address, 160, 54, font(700, 30), L.muted);
    tagPill(ctx, st.live ? "Live" : "Preview", w - 54, 20, st.live ? L.lime : L.muted, 25);
    LAP.forEach((s, i) => {
      if (i >= st.built) {
        dashed(ctx, 40, s.y, w - 80, s.h, 18);
        return;
      }
      const lit = st.lit > i + (i === 3 ? 0 : 0);
      outline(ctx, 40, s.y, w - 80, s.h, 18, lit ? L.amber : L.faint, lit ? 4 : 2);
      const x = 72;
      if (i === 0) {
        txt(ctx, business, x, s.y + 78, font(800, 54), L.text);
        txt(ctx, "Review reports for designers", x, s.y + 128, font(600, 32), L.muted);
        txt(ctx, "and building owners.", x, s.y + 168, font(600, 32), L.muted);
        tagPill(ctx, "Get in touch", w - 80, s.y + 72, L.lime, 32);
      } else if (i === 1) {
        txt(ctx, "Services", x, s.y + 48, font(800, 30), L.muted);
        const list = servicesNow(st.changed);
        let cx = x;
        list.forEach((name, k) => {
          const added = st.changed && k === list.length - 1;
          ctx.font = font(800, 32);
          const cw = ctx.measureText(name).width + 48;
          outline(ctx, cx, s.y + 70, cw, 62, 31, added ? L.lime : L.amber);
          txt(ctx, name, cx + 24, s.y + 112, font(800, 32), added ? L.lime : L.text);
          // the diagram's arrow to the next service
          if (k < list.length - 1) {
            const ax = cx + cw + 10;
            ctx.strokeStyle = L.muted;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(ax, s.y + 101);
            ctx.lineTo(ax + 34, s.y + 101);
            ctx.moveTo(ax + 24, s.y + 91);
            ctx.lineTo(ax + 34, s.y + 101);
            ctx.lineTo(ax + 24, s.y + 111);
            ctx.stroke();
          }
          cx += cw + 54;
        });
      } else if (i === 2) {
        txt(ctx, "Projects, by sector", x, s.y + 48, font(800, 30), L.muted);
        let tx = x;
        sectors.forEach((sec, k) => {
          ctx.font = font(800, 30);
          const tw = ctx.measureText(sec.name).width + 40;
          outline(ctx, tx, s.y + 76, tw, 58, 29, k === 0 ? L.amber : L.faint);
          txt(ctx, sec.name, tx + 20, s.y + 115, font(800, 30), k === 0 ? L.text : L.muted);
          tx += tw + 14;
        });
        // the project shown for the sector picked, in a card at the right
        ctx.font = font(800, 32);
        const pw = ctx.measureText(sectors[0].project).width + 52;
        const px = w - 64 - pw;
        outline(ctx, px, s.y + 22, pw, 116, 14, L.faint, 2);
        txt(ctx, sectors[0].project, px + 26, s.y + 72, font(800, 32), L.text);
        txt(ctx, sectors[0].name, px + 26, s.y + 114, font(700, 30), L.muted);
      } else {
        txt(ctx, "Contact", x, s.y + 48, font(800, 30), L.muted);
        outline(ctx, x, s.y + 74, 300, 62, 12, L.faint);
        txt(ctx, "Name", x + 22, s.y + 115, font(700, 30), L.muted);
        outline(ctx, x + 320, s.y + 74, 300, 62, 12, L.faint);
        txt(ctx, "Email", x + 342, s.y + 115, font(700, 30), L.muted);
        tagPill(ctx, "Send enquiry", w - 80, s.y + 76, st.lit >= 5 ? L.lime : L.amber, 30);
      }
    });
  };
}

// ---------- the page on a phone ----------
export const PHONE_PX = { w: 480, h: 1000 };
const PH = [
  { y: 92, h: 290 },
  { y: 394, h: 214 },
  { y: 620, h: 196 },
  { y: 828, h: 140 },
];
export const phoneStops: Pt[] = [
  { x: 10, y: PH[0].y + 150 },
  { x: 10, y: PH[1].y + 110 },
  { x: 10, y: PH[2].y + 100 },
  { x: 10, y: PH[3].y + 40 },
  { x: 10, y: PH[3].y + 110 },
];
export function drawPhone(st: SiteState) {
  return (ctx: Ctx, w: number, h: number) => {
    black(ctx, w, h);
    // the address stays light: lime on the live pane's lime glow reads too low; the Live pill says it
    txt(ctx, address, w / 2, 58, font(800, 34), L.text, "center");
    PH.forEach((s, i) => {
      if (i >= st.built) {
        dashed(ctx, 22, s.y, w - 44, s.h, 16);
        return;
      }
      const lit = st.lit > i;
      outline(ctx, 22, s.y, w - 44, s.h, 16, lit ? L.amber : L.faint, lit ? 4 : 2);
      const x = 44;
      if (i === 0) {
        tagPill(ctx, st.live ? "Live" : "Preview", w - 44, s.y + 18, st.live ? L.lime : L.muted, 34);
        txt(ctx, business, x, s.y + 148, font(800, 46), L.text);
        wrap(ctx, "Review reports for designers and building owners.", font(600, 34), w - 88).forEach((line, k) =>
          txt(ctx, line, x, s.y + 196 + k * 42, font(600, 34), L.muted),
        );
      } else if (i === 1) {
        txt(ctx, "Services", x, s.y + 48, font(800, 34), L.muted);
        const list = servicesNow(st.changed);
        list.forEach((name, k) => {
          const added = st.changed && k === list.length - 1;
          txt(ctx, `${k + 1}  ${name}`, x, s.y + 100 + k * 46, font(800, 34), added ? L.lime : L.text);
        });
      } else if (i === 2) {
        txt(ctx, "Projects", x, s.y + 48, font(800, 34), L.muted);
        txt(ctx, sectors[0].name, x, s.y + 98, font(800, 34), L.amber);
        wrap(ctx, sectors[0].project, font(800, 34), w - 88).forEach((line, k) => txt(ctx, line, x, s.y + 144 + k * 42, font(800, 34), L.text));
      } else {
        txt(ctx, "Contact", x, s.y + 48, font(800, 34), L.muted);
        tagPill(ctx, "Send enquiry", x, s.y + 62, st.lit >= 5 ? L.lime : L.amber, 34, "left");
      }
    });
  };
}

// ---------- Out: the change asked for the month after ----------
export const CHANGE_PX = { w: 860, h: 300 };
export function drawChange(ctx: Ctx, w: number, h: number) {
  black(ctx, w, h);
  txt(ctx, "The month after", 44, 66, font(800, 34), L.muted);
  tagPill(ctx, "Asked", w - 40, 22, L.amber, 34);
  wrap(ctx, change.ask, font(800, 44), w - 88).forEach((line, k) => txt(ctx, line, 44, 150 + k * 54, font(800, 44), L.text));
  txt(ctx, "A small change, inside the agreed scope.", 44, 256, font(700, 34), L.muted);
}
