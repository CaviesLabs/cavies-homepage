"use client";

// The site's menu, the same on every page: the mark, the three departments (each to its page, the
// current one marked), Work and "Let's talk". On a phone the departments and Work fold into a menu. The menu is a <details>, so it opens without JavaScript; the script only closes it
// on a press of a link, Escape or a press outside.
import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { contactHref } from "@/lib/contact";
import { menuLinks } from "@/lib/menu";
import { themeSwitchIn } from "@/lib/theme";
import { ThemeSwitch } from "./theme-switch";
import styles from "./navigation.module.css";

/** `current`: the address of the page in view, when the menu links it (a department page). */
export function Navigation({ current }: { current?: string } = {}) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const details = menu.current;
    if (!details) return;
    const close = (focus: boolean) => {
      if (!details.open) return;
      details.open = false;
      if (focus) details.querySelector("summary")?.focus();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    const onPress = (e: PointerEvent) => {
      if (!details.contains(e.target as Node)) close(false);
    };
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("a")) close(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    details.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
      details.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className={styles.header}>
        <Link prefetch={false} href="/" className={styles.mark} aria-label="Cavies Studio home">
          <Image src="/brand/cavies-mark.png" width={34} height={30} alt="" priority />
          <span>
            cavies<span className={styles.markStudio}>studio</span>
          </span>
        </Link>
        <nav className={styles.nav} aria-label="Main navigation">
          {menuLinks.map((l) => (
            <Link
              prefetch={false}
              key={l.href}
              href={l.href}
              className={l.number ? styles.navDept : undefined}
              aria-current={l.href === current ? "page" : undefined}
            >
              {l.number && <span className={styles.navNum}>{l.number}</span>}
              {l.label}
            </Link>
          ))}
        </nav>
        {themeSwitchIn.header && <ThemeSwitch place="header" />}
        <Link prefetch={false} href={contactHref} className={`button button-small ${styles.talk}`}>
          Let’s talk <ArrowUpRight size={17} />
        </Link>
        <details ref={menu} className={styles.menu}>
          <summary className={styles.toggle} aria-label="Menu">
            <Menu className={styles.iconOpen} aria-hidden="true" />
            <X className={styles.iconClose} aria-hidden="true" />
          </summary>
          <nav className={styles.panel} aria-label="Mobile navigation">
            {menuLinks.map((l) => (
              <Link prefetch={false} key={l.href} href={l.href} aria-current={l.href === current ? "page" : undefined}>
                <span className={styles.panelNum}>{l.number ?? ""}</span>
                {l.label}
                <ArrowUpRight aria-hidden="true" />
              </Link>
            ))}
            <Link prefetch={false} href={contactHref} className={styles.panelTalk}>
              Let’s talk <ArrowUpRight aria-hidden="true" />
            </Link>
            {themeSwitchIn.header && <ThemeSwitch place="menu" />}
          </nav>
        </details>
      </header>
    </>
  );
}
