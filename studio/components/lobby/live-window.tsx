"use client";

// The consulting card's window: the real stage of /in-action (its engine and its menu scene, the floor
// plan with each field's markups lighting in turn), drawn live in a dark pane, with a slow camera and a
// lean with the pointer. The whole pane is one link to /in-action. No sound.
//
// three.js and the scene are fetched only when the card nears the screen; drawing stops when the pane
// leaves the screen, when the next card covers it, or when the tab is hidden. With reduced motion, no
// WebGL 2 or no JavaScript the pane shows a still of the same view.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { srcSetOf } from "@/lib/lobby";
import type { EngineHandle } from "@/components/in-action/engine";
import styles from "./lobby.module.css";

type Still = { src: string; width: number; height: number; alt: string };

export function LiveWindow({ still }: { still: Still }) {
  const paneRef = useRef<HTMLAnchorElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const pane = paneRef.current;
    const host = hostRef.current;
    if (!pane || !host) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const probe = document.createElement("canvas").getContext("webgl2");
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
    if (!probe) return;

    let disposed = false;
    let engine: EngineHandle | null = null;
    let started = false;
    let visible = false;
    let frame = 0;
    let last = 0;
    let shown = false;
    let fields: number[] = [];
    let tick = -1;
    const lean = { x: 0, y: 0, on: false };
    const card = pane.closest<HTMLElement>("[data-card]");

    const fail = () => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      try {
        engine?.dispose();
      } catch {}
      engine = null;
      setReady(false);
    };
    const loop = (now: number) => {
      frame = 0;
      if (!engine || disposed || !visible || document.hidden) return;
      // under the next card: nothing to draw, but keep listening for it to come back
      if (!card?.hasAttribute("data-covered")) {
        try {
          const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
          last = now;
          const t = now / 1000;
          // the slow camera: a wide, slow sway; the pointer, when it is over the pane, leans it further
          const sx = Math.sin(t * 0.21) * 0.7;
          const sy = Math.cos(t * 0.16) * 0.45;
          engine.setPointer(lean.on ? lean.x : sx, lean.on ? lean.y : sy);
          // each drawing field's markups light on the plan in turn
          const k = Math.floor(t / 3.2);
          if (fields.length && k !== tick) {
            tick = k;
            engine.setPreview(fields[k % fields.length]);
          }
          engine.frame(dt, t);
          if (!shown && engine.menu()) {
            shown = true;
            // a frame later, so the first drawn frame is on the canvas before it fades in
            requestAnimationFrame(() => !disposed && setReady(true));
          }
        } catch {
          fail();
          return;
        }
      } else last = 0;
      frame = requestAnimationFrame(loop);
    };
    const run = () => {
      if (!frame && !disposed && engine) {
        last = 0;
        frame = requestAnimationFrame(loop);
      }
    };
    const start = async () => {
      if (started) return;
      started = true;
      try {
        await Promise.race([
          Promise.all([
            document.fonts.load('800 40px "Manrope Variable"'),
            document.fonts.load('italic 400 40px "DM Serif Display"'),
          ]),
          new Promise((resolve) => setTimeout(resolve, 2500)),
        ]);
        const [{ createEngine }, { navFields }] = await Promise.all([
          import("@/components/in-action/engine"),
          import("@/lib/in-action"),
        ]);
        if (disposed) return;
        fields = navFields.flatMap((f, k) => (f.things ? [k] : []));
        engine = createEngine(host, () => import("@/components/in-action/scenes/menu/world"), [], fail);
        // the plan floats in the room with a margin above (the tag) and below (the press)
        engine.setCeiling(0.1);
        engine.setFloor(0.86);
        engine.go({ field: null, scene: null, stop: 0 });
        run();
      } catch {
        fail();
      }
    };

    // fetch when the card is within half a screen of the view; draw only while the pane is on screen
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          near.disconnect();
          void start();
        }
      },
      { rootMargin: "50% 0px" },
    );
    near.observe(pane);
    const seen = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) run();
      },
      { threshold: 0.01 },
    );
    seen.observe(pane);
    const ro = new ResizeObserver(() => engine?.resize());
    ro.observe(host);
    const onVisibility = () => {
      if (!document.hidden) run();
    };
    const onMotion = () => motion.matches && fail();
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const b = pane.getBoundingClientRect();
      lean.x = ((e.clientX - b.left) / b.width - 0.5) * 2;
      lean.y = ((e.clientY - b.top) / b.height - 0.5) * 2;
      lean.on = true;
    };
    const onLeave = () => {
      lean.on = false;
    };
    pane.addEventListener("pointermove", onMove, { passive: true });
    pane.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotion);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      near.disconnect();
      seen.disconnect();
      ro.disconnect();
      pane.removeEventListener("pointermove", onMove);
      pane.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      engine?.dispose();
      engine = null;
    };
  }, []);

  return (
    <Link
      prefetch={false}
      href="/in-action"
      ref={paneRef}
      className={styles.livePane}
      data-ready={ready ? "" : undefined}
      aria-label="In action: the studio's work drawn live, on made-up data"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.liveStill}
        src={`/_img${still.src.replace(/\.[a-z]+$/i, "")}-1080.webp`}
        srcSet={srcSetOf(still.src)}
        sizes="(max-width: 700px) 92vw, 56vw"
        width={still.width}
        height={still.height}
        alt=""
        loading="lazy"
        decoding="async"
      />
      <div ref={hostRef} className={styles.liveHost} />
      <span className={styles.liveTag} aria-hidden="true">
        <span className={styles.liveDot} />
        {ready ? "Live" : "In action"} · Sample data
      </span>
      <span className={styles.liveGo} aria-hidden="true">
        Step inside <ArrowUpRight size={18} />
      </span>
    </Link>
  );
}
