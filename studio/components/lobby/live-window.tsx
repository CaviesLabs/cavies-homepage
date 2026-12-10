"use client";

// The consulting card's window: the real stage of /in-action (its engine), drawn live in a dark pane, on a
// shot composed for a window (./plan-world.ts: the floor plan cropped to the building, five room names,
// a lamp walking the rooms), with a slow camera and a lean with the pointer. The whole pane is one link
// to /in-action. No sound.
//
// three.js and the scene are fetched only when the card nears the screen; drawing stops when the pane
// leaves the screen, when the next card covers it, or when the tab is hidden. With reduced motion, no
// WebGL 2 or no JavaScript the pane shows a still of the same view.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { pictureAt, srcSetOf } from "@/lib/pictures";
import type { EngineHandle } from "@/components/in-action/engine";
import styles from "./lobby.module.css";

type Still = { src: string; width: number; height: number; alt: string };

/** `eager`: the still is the first screen's largest picture, so it is fetched at once (the Business systems
 * page). `keyboard={false}`: the page has its own link to /in-action beside the window, so the pane is
 * not a second keyboard stop to the same place (the pointer still presses it). The lobby keeps both as
 * they were. */
export function LiveWindow({
  still,
  phoneStill,
  eager = false,
  keyboard = true,
}: {
  still: Still;
  phoneStill: Still;
  eager?: boolean;
  keyboard?: boolean;
}) {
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
        const { createEngine } = await import("@/components/in-action/engine");
        if (disposed) return;
        // the window's own shot keeps the plan clear of the tag (top) and the press (bottom)
        engine = createEngine(host, () => import("./plan-world"), [], fail);
        // a field is named (the window has one shot whatever it is) so the stage keeps its dust out of
        // the plan's way: no mote drifts in front of a word
        engine.go({ field: 0, scene: null, stop: 0 });
        run();
      } catch {
        fail();
      }
    };

    // fetch only once the pane comes into view (on the home page the card sits just under the first
    // screen, so a margin would fetch the engine with the first load); draw only while it is on screen
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          near.disconnect();
          void start();
        }
      },
      { rootMargin: "0px" },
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
      tabIndex={keyboard ? undefined : -1}
      aria-hidden={keyboard ? undefined : true}
    >
      {/* the still: the same shot, whole (never cropped), on the pane's own dark */}
      <picture>
        <source media="(max-width: 700px)" srcSet={srcSetOf(phoneStill.src)} sizes="92vw" />
        <img
          className={styles.liveStill}
          src={pictureAt(still.src, 1080)}
          srcSet={srcSetOf(still.src)}
          sizes="56vw"
          width={still.width}
          height={still.height}
          alt=""
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
          decoding="async"
        />
      </picture>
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
