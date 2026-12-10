"use client";

// The department cards stack as the page scrolls: each is sticky (CSS), and as the next one slides over
// it, it sinks back a little and dims. This script sets each card's --h (its height: on a phone a card
// taller than the window sticks by its foot, lobby.module.css) and its --cover (0 to 1) from the next
// card's place; the transform and the shade's opacity read it. No --cover with reduced motion.
import { useEffect, useRef } from "react";
import styles from "./lobby.module.css";

export function CardStack({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const cards = [...root.querySelectorAll<HTMLElement>("[data-card]")];
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // where each card sticks by its head, and whether it sticks by its foot instead (taller than the window)
    let heads: number[] = cards.map(() => 0);
    let footed: boolean[] = cards.map(() => false);
    let frame = 0;
    const last: number[] = cards.map(() => -1);
    const update = () => {
      frame = 0;
      if (motion) return;
      const vh = window.innerHeight;
      for (let i = 0; i < cards.length - 1; i++) {
        // a card held by its foot has its head above the window: measure from where its head would hold
        const top = footed[i] ? heads[i] : cards[i].getBoundingClientRect().top;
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
    const measure = () => {
      cards.forEach((c) => c.style.removeProperty("--h"));
      heads = cards.map((c) => parseFloat(getComputedStyle(c).top) || 0);
      const heights = cards.map((c) => c.offsetHeight);
      cards.forEach((c, i) => c.style.setProperty("--h", `${heights[i]}px`));
      footed = cards.map((c, i) => (parseFloat(getComputedStyle(c).top) || 0) < heads[i] - 0.5);
      update();
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    measure();
    const sizes = new ResizeObserver(measure);
    cards.forEach((c) => sizes.observe(c));
    window.addEventListener("resize", measure);
    if (!motion) window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return (
    <section ref={ref} className={styles.stack} aria-label="The departments">
      {children}
    </section>
  );
}
