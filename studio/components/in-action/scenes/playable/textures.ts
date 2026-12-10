// Scene "A game becomes an ad you can play": everything drawn on a canvas. Before Out it is light on dark
// (the glass shader takes the canvas as light): the demo's own art, taken from its running file
// (public/in-action/playable-game.webp, 720 x 1440), the store link and the phone. At Out the sheets are ink
// on paper, one for each network the public page names, with the size of our demo's build.
import { demo, kb, networks } from "@/lib/in-action/playable";
import { C, type Ctx } from "../../kit";
import { L, font, rr, tagPill, txt } from "../common";

/** The demo's art: the still, once loaded (null until then). */
export type Art = HTMLImageElement | null;
const ART = { w: 720, h: 1440 };

/** The pieces of art that come in at In, as crops of the still: two jars and the sea. */
export const pieces = [
  { x: 90, y: 236, w: 200, h: 500 },
  { x: 428, y: 236, w: 200, h: 500 },
  { x: 0, y: 860, w: 720, h: 420 },
];

export function drawPiece(art: Art, k: number) {
  const c = pieces[k];
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    if (art) ctx.drawImage(art, c.x, c.y, c.w, c.h, 0, 0, w, h);
  };
}

// ---------- the store link ----------
export const LINK_PX = { w: 900, h: 300 };
export const linkAnchor = { x: 0, y: 200 };
export function drawLink(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  txt(ctx, "Store link", 48, 84, font(800, 44), L.text);
  tagPill(ctx, "From the game", w - 48, 34, L.amber, 32);
  txt(ctx, demo.storeLink, 48, 196, font(800, 58), L.amber);
  txt(ctx, "Where its last button goes", 48, 262, font(700, 36), L.muted);
}
/** The same card on a phone, where it is small: no pill, and the words larger. */
export function drawLinkTall(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  txt(ctx, "Store link", 48, 82, font(800, 50), L.text);
  txt(ctx, demo.storeLink, 48, 180, font(800, 58), L.amber);
  txt(ctx, "Where its last button goes", 48, 262, font(700, 50), L.muted);
}

// ---------- the phone ----------
export const PHONE_PX = { w: 600, h: 1300 };
/** The screen inside the phone, in its canvas's pixels: 1 to 2, as the demo is. */
export const SCREEN = { x: 40, y: 110, w: 520, h: 1040 };
/** Where the thread from the store link arrives: the right end of the store button. */
export const phoneAnchors = { button: { x: 540, y: 1222 } };
/** built: 0 only the art, 1 the phone's words too. */
export function drawPhone(art: Art, built: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    // the bezel's inner line and the speaker
    ctx.strokeStyle = L.faint;
    ctx.lineWidth = 3;
    rr(ctx, 14, 14, w - 28, h - 28, 64);
    ctx.stroke();
    ctx.fillStyle = L.faint;
    rr(ctx, w / 2 - 60, 48, 120, 14, 7);
    ctx.fill();
    if (art) ctx.drawImage(art, 0, 0, ART.w, ART.h, SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h);
    if (built < 1) return;
    // under the screen: the one button the ad ends on, in lime, and where it goes
    ctx.strokeStyle = L.lime;
    ctx.lineWidth = 4;
    rr(ctx, 50, 1180, w - 100, 84, 42);
    ctx.stroke();
    txt(ctx, "Ends on: the store page", w / 2, 1236, font(800, 38), L.lime, "center");
  };
}

// ---------- Out: a sheet for each network ----------
/** A strip of paper: the network, the file, and the size of our demo's build in this site's files. */
export const SHEET_PX = { w: 1000, h: 220 };
export function drawSheet(k: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = C.white;
    ctx.fillRect(0, 0, w, h);
    txt(ctx, networks[k], 44, 92, font(900, 54), C.inkDeep);
    txt(ctx, "index.html, one file", 44, 164, font(700, 40), C.inkDeep);
    txt(ctx, kb(demo.bytes), w - 44, 104, font(900, 72), C.inkDeep, "right");
    txt(ctx, "our demo's build", w - 44, 164, font(700, 38), C.inkDeep, "right");
  };
}
