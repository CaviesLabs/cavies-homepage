import type { Rect } from "./types";

/** Places a button over a thing in the scene each frame: at its rectangle on the screen, the nearer on
 * top, or hidden when it is not shown or not found. */
export function ride(button: HTMLElement | null, shown: boolean, found: (r: Rect) => boolean, rect: Rect) {
  if (!button) return;
  if (shown && found(rect)) {
    button.style.transform = `translate(${rect.x}px, ${rect.y}px)`;
    button.style.width = `${rect.w}px`;
    button.style.height = `${rect.h}px`;
    button.style.zIndex = String(Math.round((1 - (rect.z ?? 0)) * 1000));
    button.hidden = false;
  } else button.hidden = true;
}
