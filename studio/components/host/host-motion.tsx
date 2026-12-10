"use client";

// The host's motion. The line draws itself in once, when the host first comes into view: the CSS runs the
// draw-in from the page's load (so a host on the first screen draws in without waiting for this script, and
// one without JavaScript is whole once it has run); a host that is off screen when this script starts is held
// back (data-state="wait") and drawn when it first comes into view. Then, only while it is in view: the eye
// follows the pointer a little, and a blink and an ear flick come slow and rare. With reduced motion it is the
// still drawing and none of this runs.
import { useEffect, useRef, type ReactNode } from "react";

const BLINK = [6000, 12000];
const FLICK = [12000, 24000];
const REACH = 1.8; // the eye moves at most this far, in the drawing's units

export function HostMotion({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const eyes = [...el.querySelectorAll<SVGGElement>(".gz")];
    const hasEye = el.querySelector(".eye") !== null;
    const hasEar = el.querySelector(".ear") !== null;
    let seen = false;
    let visible = false;
    let raf = 0;
    let px = 0;
    let py = 0;
    const timers = new Set<number>(); // pending only: each id is dropped when it fires
    const rnd = ([a, b]: number[]) => a + Math.random() * (b - a);

    // off screen at the start: hold the drawing back until it is first seen
    const box = el.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) el.dataset.state = "wait";

    const later = (fn: () => void, ms: number) => {
      const t = window.setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
    };
    const once = (attr: "blink" | "flick", ms: number) => {
      el.removeAttribute(`data-${attr}`);
      void el.getBoundingClientRect();
      el.setAttribute(`data-${attr}`, "");
      later(() => el.removeAttribute(`data-${attr}`), ms);
    };
    const loop = (attr: "blink" | "flick", range: number[], ms: number) => {
      later(() => {
        if (!visible) return;
        once(attr, ms);
        loop(attr, range, ms);
      }, rnd(range));
    };
    const look = () => {
      raf = 0;
      for (const g of eyes) {
        const r = g.getBoundingClientRect();
        const dx = px - (r.x + r.width / 2);
        const dy = py - (r.y + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        const m = Math.min(1, d / 260) * REACH;
        g.style.transform = `translate(${((dx / d) * m).toFixed(2)}px, ${((dy / d) * m).toFixed(2)}px)`;
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(look);
    };
    const start = () => {
      if (eyes.length) window.addEventListener("pointermove", onMove, { passive: true });
      if (hasEye) loop("blink", BLINK, 260);
      if (hasEar) loop("flick", FLICK, 650);
    };
    const stop = () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
      raf = 0;
      for (const t of timers) window.clearTimeout(t);
      timers.clear();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !seen) {
          seen = true;
          delete el.dataset.state; // the draw-in runs now
        }
        if (visible) start();
        else stop();
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    const onMotion = () => {
      if (!motion.matches) return;
      io.disconnect();
      stop();
      delete el.dataset.state;
      for (const g of eyes) g.style.transform = "";
    };
    motion.addEventListener("change", onMotion);
    return () => {
      io.disconnect();
      stop();
      motion.removeEventListener("change", onMotion);
    };
  }, []);

  return (
    <span ref={ref} className={className} aria-hidden="true">
      {children}
    </span>
  );
}
