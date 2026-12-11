"use client";

// The work reel: the lobby's short cut of projects (lib/lobby.ts), one in focus at a time. A section of the page, never the whole page:
// the wheel always scrolls the page; while the section passes, its stage is pinned and the scroll drives
// it, then it lets go. The picture in focus sits flat and whole at its own shape and is a link to its page
// (a case study, or on /work a film), and drifts a few pixels while it is held. The ones before and after pass as tilted cards, flying
// in from above on the right, flattening into focus, then tilting away to rest in a pile beside the big
// counter, two deep. Their lane keeps clear of the title, the facts and the names. On a phone
// they pass level with the picture, in from the right edge and out by the left. When the scroll stops,
// the reel comes to rest on one project (the scroll itself is never moved). After the last one, "All
// work" leads to /work.
//
// On /work (components/work/work-view.tsx) the same reel carries chips under its title. A press swaps the
// entries for that department's: the counter's total, the names, the cards and the length of the pinned
// scroll follow, and a visitor inside the reel is put back on its first entry (the one time the reel moves
// the scroll). There the reel's last link, "All work as a list", is on show from the first entry, and the
// page's list below is the plain list, so the reel draws none. The list is also what a screen reader and the
// keyboard meet: the reel's names are hidden from assistive technology and out of the Tab order there, as
// its cards are, so each entry is met once (open items B, PR #71's review).
//
// Rendered on the server as a plain list of links in the page's own order, which is what a visitor
// without JavaScript or with reduced motion gets. With motion allowed the same list becomes the moving
// list of names, and the cards and the counter are drawn beside it. Only transforms and opacity change in
// the frame loop. Only the pictures near focus are fetched.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { ReelProject } from "@/lib/lobby";
import { motionAllowed, onMotionChange, onServer } from "@/lib/motion";
import { pictureAt, srcSetOf } from "@/lib/pictures";
import styles from "./lobby.module.css";

type Pose = { x: number; y: number; s: number; rx: number; ry: number; rz: number; z: number };

/** Where a card sits at d = 0, 1, 2, 3 (coming) and -1, -2, -3 (gone), as shares of the stage. */
// Wide: in from above, right of the middle, between the title (top left) and the names (right); out to
// a pile at the foot of the stage, right of the counter and under the picture in focus, where the last
// two rest at a tilt (the third fades as it sinks into the pile).
const WIDE: Record<number, Pose> = {
  3: { x: 0.2, y: -1.25, s: 0.38, rx: 26, ry: -30, rz: -12, z: -300 },
  2: { x: 0.16, y: -1.02, s: 0.44, rx: 24, ry: -28, rz: -10, z: -220 },
  1: { x: 0.12, y: -0.8, s: 0.5, rx: 20, ry: -24, rz: -8, z: -120 },
  0: { x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0, z: 0 },
  [-1]: { x: -0.1, y: 0.37, s: 0.5, rx: -16, ry: 26, rz: 7, z: -80 },
  [-2]: { x: -0.01, y: 0.44, s: 0.46, rx: -14, ry: 20, rz: -5, z: -160 },
  [-3]: { x: 0.06, y: 0.52, s: 0.42, rx: -12, ry: 16, rz: -9, z: -240 },
};
// Tall (a phone): level with the picture, in from the right edge, out by the left one.
const TALL: Record<number, Pose> = {
  3: { x: 1.3, y: 0, s: 0.4, rx: 4, ry: -40, rz: -4, z: -300 },
  2: { x: 1.05, y: 0, s: 0.48, rx: 4, ry: -38, rz: -4, z: -220 },
  1: { x: 0.8, y: 0, s: 0.6, rx: 4, ry: -34, rz: -3, z: -120 },
  0: { x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0, z: 0 },
  [-1]: { x: -0.8, y: 0, s: 0.6, rx: -4, ry: 34, rz: 3, z: -80 },
  [-2]: { x: -1.05, y: 0, s: 0.48, rx: -4, ry: 38, rz: 4, z: -160 },
  [-3]: { x: -1.3, y: 0, s: 0.4, rx: -4, ry: 40, rz: 4, z: -240 },
};
const mixPose = (keys: Record<number, Pose>, d: number): Pose => {
  const c = Math.max(-3, Math.min(3, d));
  const a = Math.floor(c);
  const b = Math.min(3, a + 1);
  const t = c - a;
  const A = keys[a];
  const B = keys[b];
  const m = (u: number, v: number) => u + (v - u) * t;
  return { x: m(A.x, B.x), y: m(A.y, B.y), s: m(A.s, B.s), rx: m(A.rx, B.rx), ry: m(A.ry, B.ry), rz: m(A.rz, B.rz), z: m(A.z, B.z) };
};
/** A step of the scroll holds still at each end and moves in the middle, so each project rests a moment. */
const hold = (r: number) => {
  const base = Math.floor(r);
  const f = r - base;
  const t = Math.min(1, Math.max(0, (f - 0.18) / 0.64));
  return base + t * t * (3 - 2 * t);
};

type ReelProps = {
  projects: ReelProject[];
  /** /work only: the chips, the one in use and what a press does. The lobby has none. */
  filters?: { id: string; label: string }[];
  filter?: string;
  onFilter?: (id: string) => void;
  /** /work only: the line a screen reader hears after a press. */
  status?: string;
  /** /work only: the reel's last link, to the page's own list, which stands in for the reel's plain list. */
  end?: { href: string; label: string };
};

// The address's hash as an id. A hash that does not decode (/work#100%) is not an address to a part of the
// page: it gives "", and nothing is done for it.
function hashId() {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return "";
  }
}

// Where the browser puts the top of a part reached by an address: under the header, by the page's scroll padding
function landingRoom(target: HTMLElement) {
  return (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
}

export function Reel({ projects, filters, filter, onFilter, status, end }: ReelProps) {
  const n = projects.length;
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  // motion allowed: the hydrating render is the plain list, as the HTML has it; a page reached by a link
  // inside the site is live from its first render (lib/motion.ts)
  const live = useSyncExternalStore(onMotionChange, motionAllowed, onServer);
  const [current, setCurrent] = useState(0);
  const jumpRef = useRef<(i: number) => void>(() => {});
  // the entries the frame loop last drew: when a chip swaps them, the reel goes back to its first entry
  const drawnRef = useRef<ReelProject[] | null>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  // /work: whether an address to a part of the page below the reel has been brought back into view
  const landedRef = useRef(false);
  // /work, for an address to a part below the reel: the browser had already landed on it when the script
  // started, the visitor has moved the page since (a wheel, a touch, a scroll key), or the page was put back
  // where it was left (the back button)
  const landedAtLoadRef = useRef(false);
  const movedRef = useRef(false);
  const restoredRef = useRef(false);
  const hasFilters = !!filters;

  useEffect(() => {
    if (!hasFilters) return;
    const target = document.getElementById(hashId());
    restoredRef.current = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "back_forward";
    const doc = document.documentElement;
    const atEnd = window.scrollY + window.innerHeight >= doc.scrollHeight - 2;
    landedAtLoadRef.current = !!target && (Math.abs(target.getBoundingClientRect().top - landingRoom(target)) <= 80 || (atEnd && target.getBoundingClientRect().top >= 0));
    const moved = () => {
      movedRef.current = true;
    };
    const key = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) moved();
    };
    window.addEventListener("wheel", moved, { passive: true });
    window.addEventListener("touchmove", moved, { passive: true });
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("wheel", moved);
      window.removeEventListener("touchmove", moved);
      window.removeEventListener("keydown", key);
    };
  }, [hasFilters]);

  // where the chips' row scrolls sideways (a narrow phone), the chip in use is kept in view
  useEffect(() => {
    const row = chipsRef.current;
    const on = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!row || !on || row.scrollWidth <= row.clientWidth) return;
    if (on.offsetLeft + on.offsetWidth > row.scrollLeft + row.clientWidth - 16) row.scrollLeft = on.offsetLeft + on.offsetWidth - row.clientWidth + 16;
    else if (on.offsetLeft < row.scrollLeft + 8) row.scrollLeft = Math.max(0, on.offsetLeft - 8);
  }, [filter]);

  // /work: the page's first-paint mark that the reel is about to go live (lib/work.ts) goes in the commit
  // that makes it live
  useLayoutEffect(() => {
    if (live && hasFilters) document.documentElement.removeAttribute("data-reel");
  }, [live, hasFilters]);

  useEffect(() => {
    if (!live) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const cards = [...stage.querySelectorAll<HTMLElement>("[data-reel-card]")];
    const items = [...stage.querySelectorAll<HTMLElement>("[data-reel-item]")];
    const ones = stage.querySelector<HTMLElement>("[data-ones]");
    const tens = stage.querySelector<HTMLElement>("[data-tens]");
    const loaded = new Set<number>();

    let W = 1;
    let H = 1;
    let tall = false;
    let step = 1;
    let pinTop = 0;
    let rowH = 40;
    let above = 30;
    let below = 120;
    let listH = 200;
    // each card's height at rest (px): on a phone the names sit just under the picture in focus
    let heights: number[] = [];
    const list = stage.querySelector<HTMLElement>("ol");
    // each name's scale to fit the column at its full size: a long name is set a little smaller
    const measure = () => {
      W = stage.clientWidth;
      H = stage.clientHeight;
      tall = W < 700;
      // the section is the stage's height and one step for each project after the first
      step = Math.max(1, (section.offsetHeight - H) / Math.max(1, n - 1));
      pinTop = parseFloat(getComputedStyle(stage).top) || 0;
      rowH = tall ? 0 : Math.max(34, Math.min(56, H * 0.06));
      above = tall ? 0 : rowH * 1.25;
      below = tall ? 0 : Math.max(110, H * 0.17);
      // on a phone the names' window is as tall as the tallest name with its line, so none is cut; the
      // picture takes what the window has left above it (lobby.module.css)
      stage.style.removeProperty("--list-h");
      if (tall) {
        const need = Math.max(0, ...items.map((it) => it.querySelector("a")?.scrollHeight ?? 0));
        if (need) stage.style.setProperty("--list-h", `${Math.ceil(need)}px`);
      }
      listH = list?.clientHeight || 200;
      heights = cards.map((c) => c.offsetHeight);
      if (!tall) {
        list?.style.removeProperty("transform");
        stage.querySelector<HTMLElement>("dl")?.style.removeProperty("transform");
      }
      for (const item of items) {
        const name = item.querySelector<HTMLElement>("[data-name]");
        if (!name) continue;
        name.style.removeProperty("--fit");
        const room = item.clientWidth;
        if (room) name.style.setProperty("--fit", String(Math.min(1, room / Math.max(1, name.scrollWidth)).toFixed(3)));
      }
    };
    measure();

    let v = -1;
    let target = 0;
    let lastScroll = 0;
    let frame = 0;
    let last = 0;
    let shown = -1;
    let near = false;

    const raw = () => {
      const top = section.getBoundingClientRect().top;
      return Math.max(0, Math.min(n - 1, (pinTop - top) / step));
    };
    const fetchNear = (at: number) => {
      for (let i = Math.max(0, Math.floor(at) - 2); i <= Math.min(n - 1, Math.ceil(at) + 3); i++) {
        if (loaded.has(i)) continue;
        loaded.add(i);
        const img = cards[i].querySelector("img");
        if (img) {
          img.sizes = tall ? "88vw" : "46vw";
          img.srcset = img.dataset.srcset ?? "";
          img.src = img.dataset.src ?? "";
        }
      }
    };
    const draw = () => {
      // only once the reel is within half a screen: the first load fetches none of its pictures
      if (near) fetchNear(v);
      const keys = tall ? TALL : WIDE;
      // on a phone the names' window sits this far under the line the pictures' tops share: the foot of the
      // picture in focus, or between two feet as one gives way to the next
      let foot = 0;
      if (tall && heights.length) {
        const a = Math.max(0, Math.min(n - 1, Math.floor(v)));
        const b = Math.min(n - 1, a + 1);
        foot = heights[a] + (heights[b] - heights[a]) * (v - a);
      }
      for (let i = 0; i < n; i++) {
        const d = i - v;
        const card = cards[i];
        const far = Math.abs(d) > 3;
        if (far) {
          if (card.style.opacity !== "0") {
            card.style.opacity = "0";
            card.style.transform = "translate(-50%, -50%) scale(0.3)";
          }
        } else if (Math.abs(d) < 1e-4) {
          card.style.transform = "translate(-50%, -50%)";
          card.style.opacity = "1";
        } else {
          const p = mixPose(keys, d);
          // a slight arc: rising into focus and dipping away
          const arc = tall ? 0 : Math.sin(Math.min(1, Math.abs(d)) * Math.PI) * (d > 0 ? -0.08 : 0.03) * H;
          let s = p.s;
          let lift = 0;
          // on a phone a passing card hangs from the pictures' top line, and is never taller than the room
          // above the names' window, so it never crosses the kind label (open items B): a taller picture
          // passing a shorter one shrinks a little more
          if (tall && foot && heights[i]) {
            s = Math.min(s, (foot + 4) / heights[i]);
            lift = -(heights[i] / 2) * (1 - s);
          }
          card.style.transform =
            `translate(-50%, -50%) translate3d(${(p.x * W).toFixed(1)}px, ${(p.y * H + arc + lift).toFixed(1)}px, ${p.z.toFixed(1)}px) ` +
            `rotateZ(${p.rz.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) rotateX(${p.rx.toFixed(2)}deg) scale(${s.toFixed(4)})`;
          card.style.opacity = String(Math.max(0, Math.min(1, 3 - Math.abs(d))).toFixed(3));
        }
        const z = String(100 - Math.round(Math.abs(d) * 10));
        if (card.style.zIndex !== z) card.style.zIndex = z;
        card.toggleAttribute("data-focus", Math.abs(d) < 0.5);

        const item = items[i];
        const a = Math.abs(d);
        if (a > 3.2) {
          if (item.style.opacity !== "0") {
            item.style.opacity = "0";
            item.style.pointerEvents = "none";
          }
          continue;
        }
        let y: number;
        let s: number;
        let o: number;
        if (tall) {
          // the phone keeps one name in a window of its own: the next rolls up into place as the last
          // rolls out, clipped by the window's edges, never faded
          y = d * listH;
          s = 1;
          o = a < 1 ? 1 : 0;
        } else {
          y = d * rowH + Math.max(-1, Math.min(1, d)) * (d < 0 ? above : below);
          s = 0.52 + 0.48 * Math.max(0, 1 - a);
          o = a <= 2 ? 1 : Math.max(0, 3 - a);
        }
        item.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
        item.style.opacity = o.toFixed(3);
        // the kind and the line belong to the one in focus: they go quickly, so none lingers half seen
        item.style.setProperty("--near", tall ? "1" : Math.max(0, 1 - a * 5).toFixed(3));
        item.style.pointerEvents = a < 2.5 ? "" : "none";
      }
      // on a phone the names and the facts follow the picture's foot, so no gap opens under a short one
      if (tall && list && heights.length) {
        // transforms on the two blocks only: a variable on the stage would restyle all of it each frame
        const t = `translate3d(0, ${foot.toFixed(1)}px, 0)`;
        list.style.transform = t;
        const facts = stage.querySelector<HTMLElement>("dl");
        if (facts) facts.style.transform = t;
      }
      // the counter rolls: the ones turn with each project, the tens with the ones' turn from 9
      const value = v + 1;
      const base = Math.floor(value);
      const f = value - base;
      if (ones) ones.style.transform = `translate3d(0, ${(-((base % 10) + f)).toFixed(4)}em, 0)`;
      if (tens) tens.style.transform = `translate3d(0, ${(-(Math.floor(base / 10) + (base % 10 === 9 ? f : 0))).toFixed(4)}em, 0)`;
      const at = Math.round(v);
      if (at !== shown) {
        shown = at;
        setCurrent(at);
      }
    };
    const loop = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const r = raw();
      const idle = now - lastScroll > 140;
      target = idle ? Math.round(r) : hold(r);
      if (v < 0) v = target;
      v += (target - v) * (1 - Math.exp(-dt * 11));
      if (Math.abs(target - v) < 0.0008) v = target;
      draw();
      if (near && (v !== target || now - lastScroll < 400)) frame = requestAnimationFrame(loop);
      else last = 0;
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    const onScroll = () => {
      lastScroll = performance.now();
      if (near) kick();
    };
    const io = new IntersectionObserver(
      // the last entry: two can come in one call (far at the top of the page, then near after a quick
      // scroll), and the first alone would leave the reel thinking it is far, never drawn again
      (entries) => {
        near = entries[entries.length - 1].isIntersecting;
        if (near) kick();
      },
      { rootMargin: "50% 0px" },
    );
    io.observe(section);
    const onResize = () => {
      measure();
      kick();
    };
    jumpRef.current = (i: number) => {
      const top = section.getBoundingClientRect().top + window.scrollY - pinTop + i * step;
      window.scrollTo({ top, behavior: "instant" });
      v = i;
      target = i;
      lastScroll = 0;
      draw();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    // the font can land after the first measure and change how the lines wrap
    let gone = false;
    document.fonts?.ready.then(() => {
      if (!gone) onResize();
    });
    const swapped = drawnRef.current !== null && drawnRef.current !== projects;
    drawnRef.current = projects;
    // a chip was pressed: the section is now its new length. A visitor inside it, or left past the end of a
    // shorter one, is put on its first entry, pinned; one above it stays where they are.
    if (swapped && section.getBoundingClientRect().top < pinTop - 0.5) jumpRef.current(0);
    // /work: where the page's first-paint mark was dropped (its scripts failed or were slow, lib/work.ts), the
    // band was only as tall as its title and chips (lobby.module.css), so going live pushes what is below it
    // down. An address to a part below it (/work#collaborations) is brought back
    // into view, once, unless the visitor has moved the page since it loaded: where the browser had already
    // landed on it, now; otherwise once the browser's own landing has ended (it comes after, and to the old place).
    let stopWatch = () => {};
    if (hasFilters && !landedRef.current) {
      landedRef.current = true;
      const target = document.getElementById(hashId());
      if (target && !movedRef.current && !restoredRef.current && section.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING && !section.contains(target)) {
        const land = () => {
          if (!movedRef.current && Math.abs(target.getBoundingClientRect().top - landingRoom(target)) > 40) target.scrollIntoView({ block: "start", behavior: "instant" });
        };
        if (landedAtLoadRef.current) land();
        else {
          let started = false;
          let timer = 0;
          const onLanding = () => {
            started = true;
            window.clearTimeout(timer);
            timer = window.setTimeout(() => {
              stopWatch();
              land();
            }, 150);
          };
          const giveUp = window.setTimeout(() => {
            if (!started) stopWatch();
          }, 1500);
          window.addEventListener("scroll", onLanding, { passive: true });
          stopWatch = () => {
            window.clearTimeout(timer);
            window.clearTimeout(giveUp);
            window.removeEventListener("scroll", onLanding);
          };
        }
      }
    }
    v = raw();
    draw();
    kick();
    return () => {
      gone = true;
      stopWatch();
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      jumpRef.current = () => {};
    };
  }, [live, n, projects, hasFilters]);

  const onFocusItem = useCallback((i: number) => jumpRef.current(i), []);
  // a press may leave the last place past the end of a shorter list until the frame loop draws again
  const at = Math.min(current, n - 1);
  const p = projects[at];
  const endLink = end ? (
    live && (
      <a href={end.href} className={styles.allWork} data-end={current === n - 1 ? "" : undefined}>
        {end.label} <ArrowDownRight size={16} />
      </a>
    )
  ) : (
    <Link prefetch={false} href="/work" className={styles.allWork} data-end={live && current === n - 1 ? "" : undefined}>
      All work <ArrowUpRight size={16} />
    </Link>
  );

  return (
    <section
      id="work"
      ref={sectionRef}
      className={styles.reel}
      data-live={live ? "" : undefined}
      data-filters={filters ? "" : undefined}
      style={{ "--count": n } as React.CSSProperties}
      aria-labelledby="work-title"
    >
      <div ref={stageRef} className={styles.reelStage}>
        <div className={styles.reelTop}>
          <h2 id="work-title" className={styles.reelTitle}>
            Selected <em>work</em>
          </h2>
          {filters && (
            <div ref={chipsRef} className={styles.filters} role="group" aria-label="Filter by department">
              {filters.map((f) => (
                <button key={f.id} type="button" data-filter={f.id} aria-pressed={f.id === filter} onClick={() => onFilter?.(f.id)}>
                  {f.label}
                </button>
              ))}
            </div>
          )}
          {status !== undefined && (
            <p role="status" className="visually-hidden">
              {status}
            </p>
          )}
        </div>

        {live && (
          <div className={styles.cards} aria-hidden="true">
            {projects.map((x) => (
              <a
                key={x.slug}
                href={x.href}
                tabIndex={-1}
                className={styles.reelCard}
                data-reel-card=""
                style={{ "--ar": x.width / x.height, opacity: 0 } as React.CSSProperties}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="" width={x.width} height={x.height} data-src={pictureAt(x.image, 1080)} data-srcset={srcSetOf(x.image)} decoding="async" />
              </a>
            ))}
          </div>
        )}

        {live && (
          <div className={styles.counter} aria-hidden="true">
            <span className={styles.digit}>
              <span data-tens="" className={styles.strip}>
                {[0, 1, 2, 3, 4].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
            <span className={styles.digit}>
              <span data-ones="" className={styles.strip}>
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, k) => (
                  <span key={k}>{d}</span>
                ))}
              </span>
            </span>
            <span className={styles.counterOf} data-total="">
              /{String(n).padStart(2, "0")}
            </span>
          </div>
        )}

        {live && (
          <dl className={styles.facts} data-kind={p.kind} aria-hidden="true">
            <div>
              <dt>Kind</dt>
              <dd>{p.kind}</dd>
            </div>
            {p.role && (
              <div data-fact="role">
                <dt>Role</dt>
                <dd>{p.role}</dd>
              </div>
            )}
            {p.status && (
              <div>
                <dt>Status</dt>
                <dd>{p.status}</dd>
              </div>
            )}
            <div>
              <dt>Picture</dt>
              <dd>{p.note}</dd>
            </div>
          </dl>
        )}

        {end && endLink}

        {(live || !end) && (
        <ol className={styles.reelList} aria-hidden={end ? "true" : undefined}>
          {projects.map((x, i) => (
            <li key={x.slug} data-reel-item="" data-current={live && i === at ? "" : undefined} style={{ "--i": i } as React.CSSProperties}>
              <Link
                prefetch={false}
                href={x.href}
                tabIndex={end ? -1 : undefined}
                onFocus={live && !end ? () => onFocusItem(i) : undefined}
              >
                {!live && (
                  <span className={styles.reelThumb}>
                    <Image src={x.image} width={x.width} height={x.height} sizes="(max-width: 700px) 30vw, 200px" alt="" />
                  </span>
                )}
                <span className={styles.reelNum}>{String(i + 1).padStart(2, "0")}</span>
                <span className={styles.reelKind}>{x.category}</span>
                <span className={styles.reelName} data-name="">
                  {x.name}
                </span>
                <span className={styles.reelLine}>{x.description}</span>
                {!live && (
                  <span className={styles.reelMeta}>
                    {[x.kind, x.status, x.note].filter(Boolean).join(" · ")}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ol>
        )}

        {!end && endLink}
      </div>
    </section>
  );
}
