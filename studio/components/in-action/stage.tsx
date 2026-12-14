"use client";

import { ArrowLeft, ArrowRight, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
// The upright serif for the stage's lines (the site loads only the italic).
import "@fontsource/dm-serif-display/latin-400.css";
import {
  endCard,
  endFilm,
  examplesOf,
  fieldFilmsOf,
  madeUpNote,
  menu,
  navFields,
  scenes,
  type RecordingStep,
} from "@/lib/in-action";
import { workflowDemoMusic, workflowFilmBySlug, workflowFilmPath } from "@/lib/workflow-demo";
// Types only: a value from ./engine would put three.js in the first scripts, also for the fallback.
import type { EngineHandle, Route } from "./engine";
import { sceneParts } from "./scenes";
import { createSound, soundRemembered, type Sound } from "./sound";
import type { SoundName } from "./types";
import { sceneOrigin } from "./scenes/menu/places";
import { CaviesSymbol } from "../brand-mark";
import styles from "./stage.module.css";

// The studio's symbol, top left and in the still view: paper on this page's dark ground (the kit's colour
// rules, studio-os growth/brand/mark-2026-12/KIT-RULES.md, section 3).
const paperMark = { display: "block", color: "var(--paper)" } as const;

const START: Route = { field: null, scene: null, stop: 0 };

/** The /in-action stage: the navbar, the menu and the controls over the live scenes. Each scene's own
 * presses are its overlay (scenes/<id>/overlay.tsx). */
export function InActionStage({ recordings }: { recordings: Record<string, RecordingStep[] | null> }) {
  const stageRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<EngineHandle | null>(null);
  const pausedRef = useRef(false);
  const startRef = useRef<() => void>(() => {});
  const watchRef = useRef<HTMLButtonElement>(null);
  // the press that opened the player: focus goes back to it when the player closes
  const openerRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const nextButtonRef = useRef<HTMLButtonElement>(null);
  const endLinkRef = useRef<HTMLAnchorElement>(null);
  const navRowRef = useRef<HTMLUListElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const exampleRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // Whether focus was on one of the stage's controls when the step changed, and whether the last
  // input was a key (a mouse or a touch gets no focus moved for it, so nothing new shows).
  const focusWasInRef = useRef(false);
  const keyboardRef = useRef(true);
  // the example the visitor last left, so focus can go back to its press
  const leftRef = useRef<number | null>(null);
  // Each scene's overlay hooks into the frame loop.
  const hooksRef = useRef(scenes.map(() => new Set<(p: number, now: number) => void>()));
  // the page's sound: off until the visitor turns it on (sound.ts); made only where the live stage runs
  const soundRef = useRef<Sound | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const cue = useCallback((name: SoundName) => soundRef.current?.cue(name), []);
  const toggleSound = () => {
    const v = !soundOn;
    setSoundOn(v);
    soundRef.current?.set(v);
  };

  const [mode, setMode] = useState<"live" | "fallback">("live");
  const [ready, setReady] = useState(false);
  const [route, setRoute] = useState<Route>(START);
  const { field, scene: example, stop } = route;
  const [message, setMessage] = useState("");
  const [tone, setTone] = useState<"stopped" | undefined>(undefined);
  // each scene holds Next on its own step; only the open example holds it
  const [holds, setHolds] = useState<(string | null)[]>(() => scenes.map(() => null));
  const holdMessage = example !== null ? holds[example] : null;
  const [close, setClose] = useState(false);
  // the player: the scene's recording of the real tool, or the field's film
  const [player, setPlayer] = useState<"rec" | "film" | null>(null);
  // the film the player shows (a field may have more than one), by its slug
  const [filmSlug, setFilmSlug] = useState<string | null>(null);
  const watching = player !== null;
  const [recLabel, setRecLabel] = useState("");
  const [wordsSlot, setWordsSlot] = useState<HTMLElement | null>(null);
  // Before a pick the plan lights one drawing field's markups at a time, and its press glows with it.
  // Pointing at or focusing a press shows its field at once and ends the cycle.
  const [tick, setTick] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);

  const routeRef = useRef(route);
  // what each scene holds, as it says it: Next reads this, not the last render, so a press followed at
  // once by Next is not held by a hold already lifted
  const holdsRef = useRef<(string | null)[]>(scenes.map(() => null));

  const goTo = useCallback((next: Route) => {
    const active = document.activeElement;
    focusWasInRef.current = !!active && active !== document.body && !!stageRef.current?.contains(active);
    const now = routeRef.current;
    if (now.scene !== null && next.scene === null) leftRef.current = now.scene;
    routeRef.current = next;
    setRoute(next);
    setMessage("");
  }, []);
  /** A field from the navbar: its plan or its frame, and its examples. From inside an example too. */
  const pickField = useCallback(
    (f: number) => {
      cue("press");
      goTo({ field: f, scene: null, stop: 0 });
    },
    [goTo, cue],
  );
  const openExample = useCallback(
    (i: number) => {
      cue("press");
      goTo({ field: routeRef.current.field, scene: i, stop: 1 });
    },
    [goTo, cue],
  );
  const step = useCallback(
    (d: number) => {
      const r = routeRef.current;
      if (r.scene === null) return;
      const n = scenes[r.scene].steps.length;
      const target = Math.max(0, Math.min(n + 1, r.stop + d));
      if (target === r.stop) return;
      cue("press");
      // a scene holds Next while the visitor's step is not done; it says why
      const held = holdsRef.current[r.scene];
      if (d > 0 && held) {
        setMessage(held);
        setTone(undefined);
        return;
      }
      // Back at an example's first step returns to its field
      goTo(target === 0 ? { field: r.field, scene: null, stop: 0 } : { ...r, stop: target });
    },
    [goTo, cue],
  );
  const next = useCallback(() => step(1), [step]);
  const back = useCallback(() => step(-1), [step]);
  // More examples: back to the field's examples, or to the first frame's fields where the field holds
  // nothing else (one example and no film: Assistants, Websites, Playable ads)
  const more = useCallback(() => {
    const f = routeRef.current.field;
    const alone = f !== null && examplesOf(f).length < 2 && !fieldFilmsOf(navFields[f].id).length;
    goTo({ field: alone ? null : f, scene: null, stop: 0 });
  }, [goTo]);

  // The engine follows the route. A scene's 3D is fetched when the visitor points at its press, focuses
  // it or presses it, and kept while its field is open; opening a field fetches none of its examples.
  const [near, setNear] = useState<number[]>([]);
  const nearRef = useRef(near);
  useEffect(() => {
    nearRef.current = near;
  });
  const wantNow = (r: Route, n: number[]) => {
    const own = r.field === null ? [] : examplesOf(r.field);
    return [...n.filter((i) => own.includes(i)), ...(r.scene === null ? [] : [r.scene])];
  };
  const approach = (i: number) => setNear((n) => (n.includes(i) ? n : [...n, i]));
  const [nearField, setNearField] = useState(route.field);
  if (route.field !== nearField) {
    setNearField(route.field);
    setNear([]);
  }
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.go(route);
    engine.want(wantNow(route, near));
  }, [route, near]);

  // What the shell lends each scene's overlay (stable, so their effects run once).
  const [lend] = useState(() =>
    scenes.map((_, i) => ({
      world: () => engineRef.current?.api(i) ?? null,
      onFrame: (fn: (p: number, now: number) => void) => {
        hooksRef.current[i].add(fn);
        return () => hooksRef.current[i].delete(fn);
      },
      hold: (m: string | null) => {
        holdsRef.current[i] = m;
        setHolds((h) => (h[i] === m ? h : h.map((x, k) => (k === i ? m : x))));
      },
    })),
  );
  const say = useCallback((m: string, t?: "stopped") => {
    setMessage(m);
    setTone(t);
  }, []);
  const keyboard = useCallback(() => keyboardRef.current, []);

  // The control pressed can go with its step (an example's press, Next at the end, Back to the field,
  // More examples). Focus then goes to the new step's own control, never to the page body.
  useEffect(() => {
    const onKey = () => (keyboardRef.current = true);
    const onPointer = () => (keyboardRef.current = false);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointer, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);
  useEffect(() => {
    if (!focusWasInRef.current || !keyboardRef.current) return;
    focusWasInRef.current = false;
    const id = requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active && active !== document.body) return;
      const r = routeRef.current;
      let target: HTMLElement | null | undefined;
      if (r.scene !== null) target = r.stop > scenes[r.scene].steps.length ? endLinkRef.current : nextButtonRef.current;
      else if (r.field !== null) {
        const list = examplesOf(r.field);
        const k = leftRef.current === null ? -1 : list.indexOf(leftRef.current);
        target = exampleRefs.current[Math.max(0, k)] ?? navRowRef.current?.querySelector<HTMLElement>("[aria-current]");
      }
      target?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [route]);

  // The row shows that it scrolls: a fade at each end that has more beyond it.
  const onNavScroll = useCallback(() => {
    const row = navRowRef.current;
    if (!row) return;
    const more = row.scrollWidth > row.clientWidth + 1;
    row.dataset.left = more && row.scrollLeft > 2 ? "true" : "false";
    row.dataset.right = more && row.scrollLeft + row.clientWidth < row.scrollWidth - 2 ? "true" : "false";
  }, []);
  useEffect(() => {
    onNavScroll();
    window.addEventListener("resize", onNavScroll);
    return () => window.removeEventListener("resize", onNavScroll);
  }, [onNavScroll, field]);

  // A field's list of examples shows that it scrolls, where a short screen cannot hold it: a fade at the
  // end that has more beyond it (data-more, data-above). On a phone Fire's six scroll in their box.
  const examplesRef = useRef<HTMLDivElement | null>(null);
  const onListScroll = useCallback(() => {
    const list = examplesRef.current;
    if (!list) return;
    const more = list.scrollHeight > list.clientHeight + 1;
    list.dataset.above = more && list.scrollTop > 2 ? "true" : "false";
    list.dataset.more = more && list.scrollTop + list.clientHeight < list.scrollHeight - 2 ? "true" : "false";
  }, []);
  useEffect(() => {
    onListScroll();
    window.addEventListener("resize", onListScroll);
    return () => window.removeEventListener("resize", onListScroll);
  }, [onListScroll, field, example]);

  // The current field stays in view in the navbar (it scrolls sideways on a phone).
  useEffect(() => {
    const row = navRowRef.current;
    const button = row?.querySelector<HTMLElement>("[aria-current]");
    if (!row || !button || row.scrollWidth <= row.clientWidth) return;
    const left = button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [field]);

  // The menu's shots end above the words, so the plan and a field's pane never sit on them; at the menu
  // the words sit on the presses, whose height the styles read from --nav-h.
  const atMenu = field === null && example === null;
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const wordsEl = wordsRef.current;
    const navEl = navRef.current;
    if (!stage || !wordsEl || !navEl || mode !== "live") return;
    const measure = () => {
      const b = stage.getBoundingClientRect();
      if (atMenu) stage.style.setProperty("--nav-h", `${Math.round(navEl.getBoundingClientRect().height)}px`);
      // where the words' dark fall-off starts (at the menu, and at a field on a wide screen)
      const fall = -parseFloat(getComputedStyle(wordsEl, "::before").top);
      const centred = atMenu || (field !== null && example === null && b.width / b.height >= 0.9);
      const top = wordsEl.getBoundingClientRect().top - b.top - (centred && fall > 0 ? fall : 0);
      if (b.height > 0) engineRef.current?.setFloor(top / b.height);
      // the chrome's foot: the tag, and the menu row once a field is picked; a subject keeps 12 px
      // or more below it, with room for a pane's glow (the tag's words, not its box: measure its text)
      const tag = chromeRef.current?.querySelector("p");
      let foot = tag ? tag.getBoundingClientRect().bottom : 0;
      if (!atMenu) foot = Math.max(foot, navEl.getBoundingClientRect().bottom);
      if (b.height > 0 && foot > 0) engineRef.current?.setCeiling((foot - b.top + 22) / b.height);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    ro.observe(wordsEl);
    ro.observe(navEl);
    if (chromeRef.current) ro.observe(chromeRef.current);
    return () => ro.disconnect();
  }, [atMenu, field, example, mode, ready]);

  // The cycle: the eight drawing fields in the navbar's order, a few seconds each, until the visitor
  // points at a press. None with reduced motion (the page shows its still then; were the stage up, the
  // plan would hold Architectural's).
  const drawingIdx = navFields.flatMap((x, k) => (x.things ? [k] : []));
  const preview = chosen ?? drawingIdx[tick % drawingIdx.length];
  useEffect(() => {
    if (!atMenu || mode !== "live" || chosen !== null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 3600);
    return () => window.clearInterval(id);
  }, [atMenu, mode, chosen]);
  useEffect(() => {
    engineRef.current?.setPreview(atMenu ? preview : null);
  }, [preview, atMenu, ready]);
  const showField = (k: number) => {
    if (atMenu) setChosen(k);
  };

  // Load the stage: only with motion allowed and WebGL 2 present, and only on this page. The menu's
  // 3D comes first; a scene's 3D is fetched when the visitor opens its field.
  useEffect(() => {
    const host = hostRef.current;
    const stage = stageRef.current;
    if (!host || !stage) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const probe = motion.matches ? null : document.createElement("canvas").getContext("webgl2");
    // the probe's context is let go at once, not left for the garbage collector
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
    if (motion.matches || !probe) {
      void Promise.resolve().then(() => setMode("fallback"));
      return;
    }
    let disposed = false;
    // the sound, with the visitor's last choice; nothing is fetched or made while it is off
    const sound = createSound(soundRemembered());
    soundRef.current = sound;
    void Promise.resolve().then(() => !disposed && setSoundOn(soundRemembered()));
    let frame = 0;
    let visible = true;
    let last = 0;
    let shown = false;

    const loop = (now: number) => {
      frame = 0;
      const engine = engineRef.current;
      if (!engine || disposed || !visible || document.hidden || pausedRef.current) return;
      try {
        step(engine, now);
      } catch {
        // an error in a frame (a world, a canvas job, an overlay's hook) drops the stage to the still,
        // as a lost context does: never a frozen stage
        fail();
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    const step = (engine: EngineHandle, now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      engine.frame(dt, now / 1000);
      if (!shown && engine.menu()) {
        shown = true;
        setReady(true);
      }
      // data-settled marks a step or a flight that has finished (the screenshots wait for it)
      const settled = engine.settled() ? "true" : "false";
      if (stage.dataset.settled !== settled) stage.dataset.settled = settled;
      // data-loaded names the scenes whose 3D is in memory (the smoke test reads it)
      let loaded = "";
      for (let i = 0; i < scenes.length; i++) if (engine.api(i)) loaded += loaded ? `,${i}` : `${i}`;
      if (stage.dataset.loaded !== loaded) stage.dataset.loaded = loaded;
      hooksRef.current.forEach((hooks, i) => hooks.forEach((fn) => fn(engine.local(i), now / 1000)));
    };
    const start = () => {
      if (!frame && !disposed) {
        last = 0;
        frame = requestAnimationFrame(loop);
      }
    };
    startRef.current = start;
    const fail = () => {
      if (disposed) return;
      disposed = true;
      // the fallback has no sound
      sound.dispose();
      soundRef.current = null;
      cancelAnimationFrame(frame);
      try {
        engineRef.current?.dispose();
      } catch {}
      engineRef.current = null;
      // an open player closes with the stage, so nothing on the page stays inert under the still
      pausedRef.current = false;
      setPlayer(null);
      setMode("fallback");
    };

    (async () => {
      try {
        // The canvas text needs the site's fonts before it is drawn.
        await Promise.race([
          Promise.all([
            document.fonts.load('800 40px "Manrope Variable"'),
            document.fonts.load('italic 400 40px "DM Serif Display"'),
          ]),
          new Promise((resolve) => setTimeout(resolve, 2500)),
        ]);
        const { createEngine } = await import("./engine");
        if (disposed) return;
        const engine = createEngine(
          host,
          () => import("./scenes/menu/world"),
          scenes.map((s, i) => ({ steps: s.steps.length, load: sceneParts[s.id].load, at: sceneOrigin(i) })),
          fail,
          (name) => sound.cue(name),
        );
        engineRef.current = engine;
        const r = routeRef.current;
        engine.go(r);
        engine.want(wantNow(r, nearRef.current));
        start();
      } catch {
        fail();
      }
    })();

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
      },
      { threshold: 0.01 },
    );
    io.observe(stage);
    const ro = new ResizeObserver(() => engineRef.current?.resize());
    ro.observe(host);
    const onVisibility = () => {
      if (!document.hidden) start();
    };
    const onMotion = () => {
      if (motion.matches) fail();
    };
    // Depth that follows the pointer, or the phone's tilt where the browser gives it freely.
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const b = stage.getBoundingClientRect();
      engineRef.current?.setPointer(((e.clientX - b.left) / b.width - 0.5) * 2, ((e.clientY - b.top) / b.height - 0.5) * 2);
    };
    let tilt0: number | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      if (tilt0 === null) tilt0 = e.beta;
      engineRef.current?.setPointer(e.gamma / 25, (e.beta - tilt0) / 25);
    };
    const needsPermission =
      typeof DeviceOrientationEvent !== "undefined" &&
      typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission === "function";
    window.addEventListener("pointermove", onPointer, { passive: true });
    if (!needsPermission) window.addEventListener("deviceorientation", onTilt, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotion);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onTilt);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      engineRef.current?.dispose();
      engineRef.current = null;
      sound.dispose();
      soundRef.current = null;
    };
  }, []);

  // Arrow keys and the space bar step inside an example, while the stage fills most of the screen.
  // Space on a button presses that button, as it always does.
  useEffect(() => {
    if (mode !== "live") return;
    const onKey = (e: KeyboardEvent) => {
      if (watching || e.altKey || e.ctrlKey || e.metaKey) return;
      const r = routeRef.current;
      if (r.scene === null) return;
      const stage = stageRef.current;
      if (!stage) return;
      const b = stage.getBoundingClientRect();
      const shown = Math.min(b.bottom, window.innerHeight) - Math.max(b.top, 0);
      if (shown < Math.min(b.height, window.innerHeight) * 0.6) return;
      const el = e.target as HTMLElement;
      const typing = el.closest("input, textarea, select, [contenteditable]");
      if (typing) return;
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") back();
      else if (e.key === " " && !el.closest("button, a, video, summary")) {
        // at an example's end the space bar scrolls the page, as anywhere else
        if (r.stop > scenes[r.scene].steps.length) return;
        next();
      } else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mode, watching, next, back]);

  // A swipe across the stage steps inside an example; an up or down swipe still scrolls the page.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" || (e.target as HTMLElement).closest("button, a, video, nav, input, [data-drag]")) return;
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || watching || routeRef.current.scene === null) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) next();
      else back();
    }
  };

  // The recording: loads only when asked, never plays by itself.
  const scene = example !== null ? scenes[example] : null;
  const n = scene ? scene.steps.length : 0;
  const atEnd = !!scene && stop > n;
  const stepInfo = scene && stop >= 1 && stop <= n ? scene.steps[stop - 1] : null;
  const recording = scene?.recording && recordings[scene.id] ? scene.recording : null;
  const recSteps = scene ? recordings[scene.id] : null;
  const openPlayer = (kind: "rec" | "film", from: HTMLElement, slug: string | null = null) => {
    openerRef.current = from;
    setFilmSlug(slug);
    pausedRef.current = true;
    // the player's own sound is the visitor's; the page plays nothing while it is open
    soundRef.current?.block(true);
    setPlayer(kind);
  };
  const closeRecording = useCallback(() => {
    videoRef.current?.pause();
    pausedRef.current = false;
    soundRef.current?.block(false);
    setPlayer(null);
    setRecLabel("");
    startRef.current();
    requestAnimationFrame(() => (openerRef.current ?? watchRef.current)?.focus());
  }, []);

  useEffect(() => {
    if (!watching) return;
    closeRef.current?.focus();
    // Modal: everything but the recording is inert while it is open, so focus stays inside it.
    const made: Element[] = [];
    for (let el: Element | null = dialogRef.current; el && el !== document.body; el = el.parentElement)
      for (const other of Array.from(el.parentElement?.children ?? []))
        if (other !== el && !other.hasAttribute("inert")) {
          other.setAttribute("inert", "");
          made.push(other);
        }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRecording();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      made.forEach((el) => el.removeAttribute("inert"));
    };
  }, [watching, closeRecording]);
  const onTime = () => {
    const t = videoRef.current?.currentTime ?? 0;
    let label = "";
    for (const s of recSteps ?? []) if (t >= s.time) label = s.label;
    setRecLabel(label);
  };

  // The words at the menu: before a pick, or the field picked.
  const f = field !== null ? navFields[field] : null;
  // the open field's films, if it has any, and the one in the player
  const ownFilms = fieldFilmsOf(f?.id).flatMap((e) => {
    const w = workflowFilmBySlug(e.film);
    return w ? [{ ...e, w }] : [];
  });
  const playing = ownFilms.find((e) => e.film === filmSlug);
  const film = playing?.w;
  // what the player shows: a field's film, with its page, or the end card's film, with its own music credit
  const shown = playing && film
    ? { ...film, mark: playing.mark, music: workflowDemoMusic, page: { href: workflowFilmPath(film), label: playing.page } }
    : filmSlug === endFilm.slug
      ? { ...endFilm, page: null }
      : null;
  const examples = field !== null ? examplesOf(field) : [];
  const words = stepInfo ? stepInfo : example === null ? (f ?? menu) : null;
  const reading = f?.things ? `${f.name}, read off the plan: ${f.things.map((t) => `${t.label}, ${t.value}`).join("; ")}.` : "";
  const status = stepInfo
    ? `Step ${stop} of ${n}. ${stepInfo.name}. ${stepInfo.say.join("")}`
    : atEnd
      ? endCard.line
      : f
        ? `${f.say.join("")} ${f.detail} ${reading}`
        : `${menu.line} ${menu.detail}`;
  const tagStep = stepInfo ? (
    <>
      <b>{String(stop).padStart(2, "0")}</b> {stepInfo.name.split(":")[0]}
    </>
  ) : atEnd ? (
    "The end"
  ) : (
    menu.eyebrow
  );
  const tag = scene ? scene.tag : f ? f.tag : menu.tag;

  if (mode === "fallback")
    return (
      <section className={`${styles.stage} ${styles.still}`} aria-labelledby="in-action-line">
        <StillView id="in-action-line" />
      </section>
    );

  return (
    <section
      ref={stageRef}
      className={styles.stage}
      aria-labelledby="in-action-line"
      data-ready={ready ? "true" : undefined}
      data-field={field ?? ""}
      data-example={example ?? ""}
      data-stop={stop}
      data-settled="false"
      data-close={close || undefined}
      data-menu={atMenu ? true : undefined}
      data-pick={field !== null && example === null ? true : undefined}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipe.current = null)}
    >
      <div ref={hostRef} className={styles.canvas} />
      <noscript>
        {/* without JavaScript the stage grows with the fields and their stills, as the fallback does */}
        <style>{`.${styles.live}{display:none!important}.${styles.stage}{height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}.${styles.noscript}{display:grid!important;position:static!important;padding:40px 16px 48px}`}</style>
      </noscript>
      <div className={styles.noscript}>
        <StillView />
      </div>

      <div className={styles.live}>
        {/* a dark band at the top, so nothing bright shows behind the navbar and the tag */}
        <div className={styles.band} aria-hidden="true" />
        <h2 id="in-action-line" className="visually-hidden">
          {menu.line}
        </h2>
        <p className="visually-hidden" aria-live="polite">
          {status}
        </p>

        <div ref={chromeRef} className={styles.chrome} data-chrome>
          <Link href="/" className={styles.mark} aria-label="Cavies Studio home">
            <CaviesSymbol height={28} style={paperMark} />
          </Link>
          <p className={styles.tag} aria-hidden="true">
            <span className={styles.tagStep}>{tagStep}</span>
            <span>{tag}</span>
          </p>
        </div>

        {/* the navbar: every field with something to show, first in keyboard order after the mark. On the
            first frame it is the thing to do: every field a press in the frame, the drawing fields and then
            the other kinds of work, wrapped in rows. Once a field is picked it is a quiet row at the top. */}
        <nav ref={navRef} className={styles.fieldNav} aria-label="Fields" data-chrome={atMenu ? undefined : true}>
          <ul ref={navRowRef} className={styles.fieldRow} onScroll={onNavScroll}>
            {navFields.map((x, k) => (
              <Fragment key={x.id}>
                {k > 0 && !x.things && navFields[k - 1].things && <li className={styles.fieldBreak} role="none" aria-hidden="true" />}
                <li>
                  <button
                    type="button"
                    className={styles.fieldItem}
                    aria-current={k === field ? "true" : undefined}
                    data-glow={atMenu && k === preview ? true : undefined}
                    onClick={() => pickField(k)}
                    onPointerEnter={() => showField(k)}
                    onFocus={() => showField(k)}
                  >
                    {x.name}
                  </button>
                </li>
              </Fragment>
            ))}
          </ul>
        </nav>

        {/* the sound: off until the visitor turns it on, and remembered; top right at every size, after the navbar
            in keyboard order */}
        <button
          type="button"
          className={styles.sound}
          aria-pressed={soundOn}
          aria-label="Sound"
          data-sound
          onClick={toggleSound}
        >
          {soundOn ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
        </button>

        {atEnd && (
          <div className={styles.card} data-kind="end">
            <p className={styles.cardLine}>
              {endCard.say[0]}
              <em>{endCard.say[1]}</em>
              {endCard.say[2]}
            </p>
            <div className={styles.cardActions}>
              <a ref={endLinkRef} href="/contact" className={styles.primary}>
                {endCard.button} <ArrowRight size={18} aria-hidden="true" />
              </a>
              <button type="button" className={`${styles.ghost} ${styles.filmPress}`} onClick={(ev) => openPlayer("film", ev.currentTarget, endFilm.slug)}>
                <Play size={16} aria-hidden="true" /> {endFilm.line} ({endFilm.length})
              </button>
              <button type="button" className={styles.ghost} onClick={more}>
                <RotateCcw size={16} aria-hidden="true" /> {endCard.more}
              </button>
            </div>
            <p className={styles.cardNote}>{madeUpNote}</p>
          </div>
        )}

        {scenes.map((s, i) => {
          const { Overlay } = sceneParts[s.id];
          return (
            <Overlay
              key={s.id}
              step={i === example ? stop : 0}
              world={lend[i].world}
              onFrame={lend[i].onFrame}
              say={say}
              hold={lend[i].hold}
              setClose={setClose}
              wordsSlot={wordsSlot}
              keyboard={keyboard}
              cue={cue}
              soundOn={soundOn}
            />
          );
        })}

        {/* the recording's button; it steps aside while a paper is close */}
        {recording && stop === recording.at && !watching && !close && (
          <button ref={watchRef} type="button" className={styles.watch} data-watch onClick={(e) => openPlayer("rec", e.currentTarget)}>
            <Play size={14} aria-hidden="true" /> Watch the real tool
          </button>
        )}

        <div ref={wordsRef} className={styles.words} data-shown={words ? true : undefined}>
          {words && (
            <p key={`b${field}.${example}.${stop}`} className={styles.big} aria-hidden="true" data-big>
              {words.say[0]}
              <em>{words.say[1]}</em>
              {words.say[2]}
            </p>
          )}
          {words && (
            <p key={`d${field}.${example}.${stop}`} className={styles.small} aria-hidden="true" data-quiet={message ? true : undefined}>
              {words.detail}
            </p>
          )}
          {example === null && field === null && <p className={styles.menuNote}>{madeUpNote}</p>}
          <p className={styles.message} role="status" data-tone={tone}>
            {message}
          </p>
          {/* the field's examples: a press for each, before Back and Next */}
          {example === null && (examples.length > 0 || ownFilms.length > 0) && (
            <div key={`e${field}`} ref={examplesRef} onScroll={onListScroll} className={styles.examples} role="group" aria-label={`${f!.name}: ${menu.examples}`}>
              {examples.map((i, k) => (
                <button
                  key={scenes[i].id}
                  ref={(el) => {
                    exampleRefs.current[k] = el;
                  }}
                  type="button"
                  className={styles.example}
                  onPointerEnter={() => approach(i)}
                  onFocus={() => approach(i)}
                  onClick={() => openExample(i)}
                >
                  {scenes[i].line} <ArrowRight size={18} aria-hidden="true" />
                </button>
              ))}
              {/* the field's films: each opens in the player below; nothing of one loads before its press */}
              {ownFilms.map((e) => (
                <button key={e.film} type="button" className={`${styles.example} ${styles.filmPress}`} onClick={(ev) => openPlayer("film", ev.currentTarget, e.film)}>
                  <Play size={16} aria-hidden="true" /> {e.line}
                </button>
              ))}
            </div>
          )}
          {/* a step's own presses (a row of choices) go here, before Back and Next */}
          <div ref={setWordsSlot} />
        </div>

        {scene && (
          <nav className={styles.controls} aria-label="Example steps">
            <button type="button" className={styles.back} onClick={back} aria-label="Back">
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
            <ol className={styles.ticks} aria-hidden="true">
              {scene.steps.map((x, k) => (
                <li key={x.id} data-state={k + 1 === stop ? "now" : k + 1 < stop ? "done" : undefined} />
              ))}
            </ol>
            {!atEnd ? (
              <button
                ref={nextButtonRef}
                type="button"
                className={styles.next}
                onClick={next}
                aria-label="Next"
                aria-disabled={holdMessage ? "true" : undefined}
              >
                <span className={styles.nextLabel} aria-hidden="true">
                  Next
                </span>
                <span className={styles.nextRound}>
                  <ArrowRight size={20} aria-hidden="true" />
                </span>
              </button>
            ) : (
              <span className={styles.navSpace} />
            )}
          </nav>
        )}
      </div>

      {player === "film" && shown && (
        <div ref={dialogRef} className={styles.recording} role="dialog" aria-modal="true" aria-labelledby="in-action-film">
          <div className={styles.recPanel}>
            <div className={styles.recHead}>
              <p id="in-action-film">{shown.mark}</p>
              <button ref={closeRef} type="button" className={styles.nav} onClick={closeRecording} aria-label="Close the film">
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            {/* never plays by itself: it starts on the visitor's press, with sound, by the player's controls */}
            <video
              key={shown.src}
              ref={videoRef}
              className={styles.video}
              src={shown.src}
              poster={shown.poster}
              controls
              playsInline
              preload="none"
              width={shown.width}
              height={shown.height}
            />
            {/* each film's own music credit */}
            <p className={styles.filmCredit}>
              {shown.music.credit} Licensed under{" "}
              <a href={shown.music.licenceUrl} target="_blank" rel="license noopener noreferrer">
                {shown.music.licence}
              </a>
              .
            </p>
            {shown.page && (
              <p className={styles.filmCredit}>
                <a href={shown.page.href}>{shown.page.label}</a>
              </p>
            )}
          </div>
        </div>
      )}
      {player === "rec" && recording && (
        <div ref={dialogRef} className={styles.recording} role="dialog" aria-modal="true" aria-labelledby="in-action-rec">
          <div className={styles.recPanel}>
            <div className={styles.recHead}>
              <p id="in-action-rec">{recording.mark}</p>
              <button ref={closeRef} type="button" className={styles.nav} onClick={closeRecording} aria-label="Close the recording">
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <video
              ref={videoRef}
              className={styles.video}
              src={recording.video}
              poster={recording.poster}
              controls
              playsInline
              muted
              preload="none"
              width={1280}
              height={800}
              onTimeUpdate={onTime}
            />
            <p className={styles.recLabel} aria-live="polite">
              {recLabel || "Press play to watch the real tool on its sample project."}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

/** Reduced motion, no WebGL or no JavaScript: the fields as text, in the navbar's order; in each, a
 * drawing field's reading and the field's examples, each with its line, its still and its steps. The
 * full steps follow as text below the stage. */
function StillView({ id }: { id?: string }) {
  return (
    <div className={styles.stillView}>
      <Link href="/" className={styles.stillMark} aria-label="Cavies Studio home">
        <CaviesSymbol height={28} style={paperMark} />
      </Link>
      <h2 id={id} className={styles.stillLine}>
        {menu.line}
      </h2>
      {navFields.map((f, k) => (
        <section key={f.id} className={styles.stillField} aria-label={f.name}>
          <h3 className={styles.stillName}>{f.name}</h3>
          {f.things && (
            <>
              <p className={styles.stillHint}>{`Read off the made-up plan: ${f.things.map((t) => `${t.label}, ${t.value}`).join("; ")}.`}</p>
              <p className={styles.stillHint}>{f.detail}</p>
            </>
          )}
          {fieldFilmsOf(f.id).map((own) => {
            const ownFilm = workflowFilmBySlug(own.film);
            return ownFilm ? (
              <a key={own.film} href={workflowFilmPath(ownFilm)} className={styles.stillFilm}>
                {own.line}
              </a>
            ) : null;
          })}
          {examplesOf(k).map((i) => {
            const s = scenes[i];
            return (
              <Fragment key={s.id}>
                <h4 className={styles.stillLine}>{s.line}</h4>
                <picture>
                  <source media="(max-width: 700px)" srcSet={s.still.tall} width={780} height={940} />
                  <img src={s.still.wide} alt={s.still.alt} width={1380} height={550} loading="lazy" decoding="async" />
                </picture>
                <ol className={styles.stillSteps}>
                  {s.steps.map((x) => (
                    <li key={x.id}>{x.name}</li>
                  ))}
                </ol>
                {s.link && (
                  <a href={s.link.href} className={styles.stillFilm}>
                    {s.link.label}
                  </a>
                )}
              </Fragment>
            );
          })}
        </section>
      ))}
      <p className={styles.stillHint}>The steps of each example are written out below.</p>
      <a href="/contact" className={styles.primary}>
        {endCard.button} <ArrowRight size={18} aria-hidden="true" />
      </a>
      {/* the end card's film: the file itself, opened only on the visitor's press, with its own credit */}
      <p className={styles.stillHint}>
        <a href={endFilm.src} className={styles.stillFilm}>
          {endFilm.line} &ldquo;One press&rdquo; ({endFilm.length})
        </a>
        <br />
        {endFilm.music.credit} Licensed under{" "}
        <a href={endFilm.music.licenceUrl} className={styles.stillFilm} target="_blank" rel="license noopener noreferrer">
          {endFilm.music.licence}
        </a>
        .
      </p>
      <p className={styles.note}>{madeUpNote}</p>
    </div>
  );
}
