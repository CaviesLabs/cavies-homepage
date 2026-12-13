"use client";

// The light and dark switch (Meow, 13 Dec 2026): one round icon button. It shows the theme a press would
// give: a moon on a light page, a sun on a dark one. A press flips the page at once, the phone's bar colour
// included, and keeps the choice in the browser (lib/theme.ts, themeStoreKey); a press back to what the
// system asks for removes it again. It shows only with JavaScript and only on a page that opted in to dark
// (styles below). Where it sits: the header, and the folded menu below 375 px (components/navigation.tsx).
import { useSyncExternalStore } from "react";
import { darkGround, lightGround, themeStoreKey } from "@/lib/theme";
import styles from "./theme-switch.module.css";

type Theme = "dark" | "light";
const changed = "cavies-theme-change";
const systemQuery = "(prefers-color-scheme: dark)";

const systemTheme = (): Theme => (matchMedia(systemQuery).matches ? "dark" : "light");

/** The theme in use: the one on <html> when a choice was made, else the system's. */
function currentTheme(): Theme {
  const set = document.documentElement.getAttribute("data-theme");
  return set === "dark" || set === "light" ? set : systemTheme();
}

function subscribe(onChange: () => void) {
  const media = matchMedia(systemQuery);
  media.addEventListener("change", onChange);
  window.addEventListener(changed, onChange);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener(changed, onChange);
  };
}

function setTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const colour = theme === "dark" ? darkGround : lightGround;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", colour));
  try {
    if (theme === systemTheme()) localStorage.removeItem(themeStoreKey);
    else localStorage.setItem(themeStoreKey, theme);
  } catch {
    // storage blocked: the press still holds for this page
  }
  window.dispatchEvent(new Event(changed));
}

export function ThemeSwitch({ place }: { place: "header" | "menu" }) {
  // the server knows no theme: it renders the light page's button, and the browser corrects it at once
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "light" as Theme);
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className={`${styles.switch} ${styles[place]}`}
      aria-label={`Switch to ${next} theme`}
      onClick={() => setTheme(next)}
    >
      <svg className={styles.moon} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6Z" />
      </svg>
      <svg className={styles.sun} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </svg>
    </button>
  );
}
