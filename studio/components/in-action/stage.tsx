"use client";

import { ArrowLeft, ArrowRight, Play, RotateCcw, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
// The upright serif for the stage's lines (the site loads only the italic).
import "@fontsource/dm-serif-display/latin-400.css";
import {
  endCard,
  endStop,
  madeUpNote,
  openingCard,
  sceneAt,
  sceneStart,
  scenes,
  type RecordingStep,
} from "@/lib/in-action";
// Types only: a value from ./engine would put three.js in the first scripts, also for the fallback.
import type { EngineHandle } from "./engine";
import { sceneParts } from "./scenes";
import styles from "./stage.module.css";

const END = endStop;
/** Scene i's own step for the page's stop: 0 before it, 1..n its steps, n + 1 after it. */
const localStep = (i: number, stop: number) =>
  stop >= END ? scenes[i].steps.length + 1 : Math.max(0, Math.min(scenes[i].steps.length + 1, stop - sceneStart[i] + 1));
const stageLine = scenes.length === 1 ? scenes[0].line : openingCard.line;

/** The /in-action stage: the shell and the controls over the live scenes. Each scene's own presses
 * are its overlay (scenes/<id>/overlay.tsx). */
export function InActionStage({ recordings }: { recordings: Record<string, RecordingStep[] | null> }) {
  const stageRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<EngineHandle | null>(null);
  const pausedRef = useRef(false);
  const startRef = useRef<() => void>(() => {});
  const watchRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const startButtonRef = useRef<HTMLButtonElement>(null);
  const nextButtonRef = useRef<HTMLButtonElement>(null);
  const endLinkRef = useRef<HTMLAnchorElement>(null);
  // Whether focus was on one of the stage's controls when the step changed, and whether the last
  // input was a key (a mouse or a touch gets no focus moved for it, so nothing new shows).
  const focusWasInRef = useRef(false);
  const keyboardRef = useRef(true);
  // Each scene's overlay hooks into the frame loop.
  const hooksRef = useRef(scenes.map(() => new Set<(p: number, now: number) => void>()));

  const [mode, setMode] = useState<"live" | "fallback">("live");
  const [ready, setReady] = useState(false);
  const [stop, setStop] = useState(0);
  const [message, setMessage] = useState("");
  const [tone, setTone] = useState<"stopped" | undefined>(undefined);
  // each scene holds Next on its own step; only the scene in view holds it
  const [holds, setHolds] = useState<(string | null)[]>(() => scenes.map(() => null));
  const holdMessage = (() => {
    const a = sceneAt(stop);
    return a ? holds[a.scene] : null;
  })();
  const [close, setClose] = useState(false);
  const [watching, setWatching] = useState(false);
  const [recLabel, setRecLabel] = useState("");
  const [wordsSlot, setWordsSlot] = useState<HTMLElement | null>(null);

  const stopRef = useRef(stop);
  // what each scene holds, as it says it: Next reads this, not the last render, so a press followed at
  // once by Next is not held by a hold already lifted
  const holdsRef = useRef<(string | null)[]>(scenes.map(() => null));
  useEffect(() => {
    stopRef.current = stop;
  }, [stop]);

  const goTo = useCallback((next: number) => {
    const target = Math.max(0, Math.min(END, next));
    const active = document.activeElement;
    focusWasInRef.current = !!active && active !== document.body && !!stageRef.current?.contains(active);
    // a scene holds Next while the visitor's step is not done; it says why
    const at = sceneAt(stopRef.current);
    const held = at ? holdsRef.current[at.scene] : null;
    if (target > stopRef.current && held) {
      setMessage(held);
      setTone(undefined);
      return;
    }
    stopRef.current = target;
    setStop(target);
    setMessage("");
  }, []);
  const next = useCallback(() => goTo(stopRef.current + 1), [goTo]);
  const back = useCallback(() => goTo(stopRef.current - 1), [goTo]);

  useEffect(() => {
    engineRef.current?.go(stop);
  }, [stop]);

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

  // The control pressed can go with its step (Start, Next at the end, Back to the opening, Watch
  // again). Focus then goes to the new step's own control, never to the page body.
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
      const target = stop === 0 ? startButtonRef.current : stop === END ? endLinkRef.current : nextButtonRef.current;
      target?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [stop]);

  // Load the stage: only with motion allowed and WebGL 2 present, and only on this page. Each
  // scene's 3D is fetched when the visitor nears it.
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
    let frame = 0;
    let visible = true;
    let last = 0;
    let shown = false;

    const loop = (now: number) => {
      frame = 0;
      const engine = engineRef.current;
      if (!engine || disposed || !visible || document.hidden || pausedRef.current) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      engine.frame(dt, now / 1000);
      if (!shown && engine.api(0)) {
        shown = true;
        setReady(true);
      }
      const pos = engine.position();
      // data-settled marks a step that has finished playing (the screenshots wait for it)
      const settled = pos === stopRef.current ? "true" : "false";
      if (stage.dataset.settled !== settled) stage.dataset.settled = settled;
      // data-loaded names the scenes whose 3D is in memory (the smoke test reads it)
      let loaded = "";
      for (let i = 0; i < scenes.length; i++) if (engine.api(i)) loaded += loaded ? `,${i}` : `${i}`;
      if (stage.dataset.loaded !== loaded) stage.dataset.loaded = loaded;
      hooksRef.current.forEach((hooks, i) => hooks.forEach((fn) => fn(engine.local(i), now / 1000)));
      frame = requestAnimationFrame(loop);
    };
    const start = () => {
      if (!frame && !disposed) {
        last = 0;
        frame = requestAnimationFrame(loop);
      }
    };
    startRef.current = start;
    const fail = () => {
      disposed = true;
      cancelAnimationFrame(frame);
      engineRef.current?.dispose();
      engineRef.current = null;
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
          scenes.map((s) => ({ steps: s.steps.length, load: sceneParts[s.id].load })),
          fail,
        );
        engineRef.current = engine;
        engine.go(stopRef.current);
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
    };
  }, []);

  // Arrow keys and the space bar, while the stage fills most of the screen. Space on a
  // button presses that button, as it always does.
  useEffect(() => {
    if (mode !== "live") return;
    const onKey = (e: KeyboardEvent) => {
      if (watching || e.altKey || e.ctrlKey || e.metaKey) return;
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
        // at the end card the space bar scrolls the page, as anywhere else
        if (stopRef.current === END) return;
        next();
      } else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mode, watching, next, back]);

  // A swipe across the stage steps; an up or down swipe still scrolls the page.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" || (e.target as HTMLElement).closest("button, a, video")) return;
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || watching) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) next();
      else back();
    }
  };

  // The recording: loads only when asked, never plays by itself.
  const at = sceneAt(stop);
  const scene = at ? scenes[at.scene] : null;
  const step = at && scene ? scene.steps[at.step - 1] : null;
  const recording = scene?.recording && recordings[scene.id] ? scene.recording : null;
  const recSteps = scene ? recordings[scene.id] : null;
  const openRecording = () => {
    pausedRef.current = true;
    setWatching(true);
  };
  const closeRecording = useCallback(() => {
    videoRef.current?.pause();
    pausedRef.current = false;
    setWatching(false);
    setRecLabel("");
    startRef.current();
    requestAnimationFrame(() => watchRef.current?.focus());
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

  const status = step && scene && at
    ? `Step ${at.step} of ${scene.steps.length}. ${step.name}. ${step.say.join("")}`
    : stop === 0
      ? openingCard.line
      : endCard.line;
  const tag = (scene ?? (stop === 0 ? scenes[0] : scenes[scenes.length - 1])).tag;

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
      data-stop={stop}
      data-settled="false"
      data-close={close || undefined}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipe.current = null)}
    >
      <div ref={hostRef} className={styles.canvas} />
      <noscript>
        {/* without JavaScript the stage grows with the still, as the fallback does */}
        <style>{`.${styles.live}{display:none!important}.${styles.stage}{height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}.${styles.noscript}{display:grid!important;position:static!important;padding:40px 16px 48px}`}</style>
      </noscript>
      <div className={styles.noscript}>
        <StillView />
      </div>

      <div className={styles.live}>
        <h2 id="in-action-line" className="visually-hidden">
          {stageLine}
        </h2>
        <p className="visually-hidden" aria-live="polite">
          {status}
        </p>

        <div className={styles.chrome}>
          <Link href="/" className={styles.mark} aria-label="Cavies Studio home">
            <Image src="/brand/cavies-mark.png" width={32} height={28} alt="" priority style={{ height: "auto" }} />
          </Link>
          <p className={styles.tag} aria-hidden="true">
            <span className={styles.tagStep}>
              {step && at ? (
                <>
                  <b>{String(at.step).padStart(2, "0")}</b> {step.name.split(":")[0]}
                </>
              ) : stop === 0 ? (
                openingCard.eyebrow
              ) : (
                "The end"
              )}
            </span>
            <span>{tag}</span>
          </p>
        </div>

        {stop === 0 && (
          <div className={styles.card} data-kind="open">
            <p className={styles.eyebrow}>{openingCard.eyebrow}</p>
            <p className={styles.cardLine}>
              {openingCard.say[0]}
              <em>{openingCard.say[1]}</em>
              {openingCard.say[2]}
            </p>
            <span className={styles.rule} aria-hidden="true" />
            <p className={styles.cardHow}>{openingCard.how}</p>
            <p className={styles.cardTool}>{scenes.length > 1 ? openingCard.scenes : scenes[0].tool}</p>
            <p className={styles.cardNote}>{madeUpNote}</p>
            <button ref={startButtonRef} type="button" className={styles.primary} onClick={next}>
              Start <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        )}

        {stop === END && (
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
              <button type="button" className={styles.ghost} onClick={() => goTo(0)}>
                <RotateCcw size={16} aria-hidden="true" /> Watch again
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
              step={localStep(i, stop)}
              world={lend[i].world}
              onFrame={lend[i].onFrame}
              say={say}
              hold={lend[i].hold}
              setClose={setClose}
              wordsSlot={wordsSlot}
              keyboard={keyboard}
            />
          );
        })}

        {/* the recording's button; it steps aside while a paper is close */}
        {recording && at?.step === recording.at && !watching && !close && (
          <button ref={watchRef} type="button" className={styles.watch} onClick={openRecording}>
            <Play size={14} aria-hidden="true" /> Watch the real tool
          </button>
        )}

        <div className={styles.words} data-shown={step ? true : undefined}>
          {step && (
            <p key={stop} className={styles.big} aria-hidden="true">
              {step.say[0]}
              <em>{step.say[1]}</em>
              {step.say[2]}
            </p>
          )}
          {step && (
            <p key={`d${stop}`} className={styles.small} aria-hidden="true" data-quiet={message ? true : undefined}>
              {step.detail}
            </p>
          )}
          <p className={styles.message} role="status" data-tone={tone}>
            {message}
          </p>
          {/* a step's own presses (a row of choices) go here, before Back and Next */}
          <div ref={setWordsSlot} />
        </div>

        {stop > 0 && (
          <nav className={styles.controls} aria-label="Scene steps">
            <button type="button" className={styles.back} onClick={back} aria-label="Back">
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
            <ol className={styles.ticks} aria-hidden="true">
              {Array.from({ length: END + 1 }, (_, k) => (
                <Fragment key={k}>
                  {/* a gap before each scene after the first */}
                  {sceneStart.includes(k) && sceneStart.indexOf(k) > 0 && <li data-gap />}
                  <li data-state={k === stop ? "now" : k < stop ? "done" : undefined} />
                </Fragment>
              ))}
            </ol>
            {stop < END ? (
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

      {watching && recording && (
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

/** Reduced motion, no WebGL or no JavaScript: each scene's line and still, and the link. The steps
 * follow as text below. */
function StillView({ id }: { id?: string }) {
  return (
    <div className={styles.stillView}>
      <Link href="/" className={styles.stillMark} aria-label="Cavies Studio home">
        <Image src="/brand/cavies-mark.png" width={32} height={28} alt="" style={{ height: "auto" }} />
      </Link>
      {scenes.length > 1 && (
        <h2 id={id} className={styles.stillLine}>
          {openingCard.line}
        </h2>
      )}
      {scenes.map((s) => {
        const Line = scenes.length > 1 ? "h3" : "h2";
        return (
          <Fragment key={s.id}>
            <Line id={scenes.length > 1 ? undefined : id} className={styles.stillLine}>
              {s.line}
            </Line>
            <picture>
              <source media="(max-width: 700px)" srcSet={s.still.tall} width={780} height={940} />
              <img src={s.still.wide} alt={s.still.alt} width={1380} height={550} loading="lazy" decoding="async" />
            </picture>
          </Fragment>
        );
      })}
      <p className={styles.stillHint}>The steps of each scene are written out below.</p>
      <a href="/contact" className={styles.primary}>
        {endCard.button} <ArrowRight size={18} aria-hidden="true" />
      </a>
      <p className={styles.note}>{madeUpNote}</p>
    </div>
  );
}
