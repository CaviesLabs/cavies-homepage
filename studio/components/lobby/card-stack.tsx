"use client";

// The department cards stack as the page scrolls: each is sticky (CSS), and as the next one slides over
// it, it sinks back a little and dims. This script only sets each card's --cover (0 to 1) from the next
// card's place; the transform and the shade's opacity read it. None with reduced motion.
import { useEffect, useRef } from "react";
import styles from "./lobby.module.css";

export function CardStack({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const cards = [...root.querySelectorAll<HTMLElement>("[data-card]")];
    let frame = 0;
    const last: number[] = cards.map(() => -1);
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      for (let i = 0; i < cards.length - 1; i++) {
        const top = cards[i].getBoundingClientRect().top;
        const next = cards[i + 1].getBoundingClientRect().top;
        // how far the next card has come up over this one: 0 when it is a screen below, 1 when it is home
        const cover = Math.min(1, Math.max(0, 1 - (next - top) / (vh * 0.85)));
        const rounded = Math.round(cover * 1000) / 1000;
        if (rounded !== last[i]) {
          last[i] = rounded;
          cards[i].style.setProperty("--cover", String(rounded));
          cards[i].toggleAttribute("data-covered", rounded > 0.97);
        }
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return (
    <section ref={ref} className={styles.stack} aria-label="The departments">
      {children}
    </section>
  );
}
