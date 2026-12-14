// The studio's mark N1, inline, so it takes the colour of the words around it (`currentColor`): the
// header's and the footer's text role in light and in dark. An <img> could not: the page's colour does not
// reach into an image file. The viewBox and every path come unchanged from lib/brand-mark.ts, which
// tests/brand-mark.test.mjs holds equal to the kit's files in public/brand/. No colour, stroke, shadow or
// filter is set here (studio-os growth/brand/mark-2026-12/KIT-RULES.md, sections 3 and 7).
import type { CSSProperties } from "react";
import { lockup, symbol } from "@/lib/brand-mark";

const [, , lockupW, lockupH] = lockup.viewBox.split(" ").map(Number);

/** The lockup (the symbol and "cavies studio"), `height` px tall: 34 in the header, 27 in the footer, never
    less. A fixed width and height, so nothing shifts while the page loads. Hidden from assistive tech: the
    link around it carries the name. */
export function CaviesLockup({ height, className }: { height: number; className?: string }) {
  // CSS may set another height (the header on a phone); the viewBox keeps the shape
  return (
    <svg
      viewBox={lockup.viewBox}
      width={Math.round((height * lockupW) / lockupH)}
      height={height}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {lockup.paths.map((p, k) => (
        <path key={k} transform={p.transform} d={p.d} />
      ))}
    </svg>
  );
}

// The symbol's ink inside the kit's 64 unit square: x 4 to 60, y 6 to 56 (measured from the kit file). The
// symbol alone is drawn on this box, so the size given is the ink's own size; its paths are the kit's.
const symbolInk = { viewBox: "4 6 56 50", w: 56, h: 50 };

/** The symbol alone, its ink `height` px tall (never under 20 on a page). Hidden from assistive tech. */
export function CaviesSymbol({ height, className, style }: { height: number; className?: string; style?: CSSProperties }) {
  return (
    <svg
      viewBox={symbolInk.viewBox}
      width={Math.round((height * symbolInk.w) / symbolInk.h)}
      height={height}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
    >
      {symbol.paths.map((p, k) => (
        <path key={k} d={p.d} />
      ))}
    </svg>
  );
}
