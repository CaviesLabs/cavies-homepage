"use client";

import { ArrowLeft, ArrowRight, Maximize2, Minimize2, Play, RotateCcw, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
// The upright serif for the stage's lines (the site loads only the italic).
import "@fontsource/dm-serif-display/latin-400.css";
import {
  allApprovedMessage,
  approveFirstMessage,
  blockedMessage,
  endCard,
  madeUpNote,
  openingCard,
  openings,
  outPapers,
  recording as recordingFiles,
  sceneLine,
  sceneSteps,
  sceneTag,
  still,
  toolNote,
  type RecordingStep,
} from "@/lib/in-action";
// Types only: a value from ./scene would put three.js in the first scripts, also for the fallback.
import type { Rect, SceneHandle } from "./scene";
import styles from "./stage.module.css";

const STOPS = sceneSteps.length + 2;
const APPROVE = 4;
const OUT = 5;
const END = STOPS - 1;
const complete = openings.map((o) => o.height !== null);
const stoppedIndex = complete.indexOf(false);

/** The card forward at the visitor's step: the one chosen, else the first complete one not yet
 * approved, else the stopped one, last. */
function frontOf(approved: boolean[], chosen: number | null) {
  if (chosen !== null) return chosen;
  const pending = approved.findIndex((a, i) => complete[i] && !a);
  return pending >= 0 ? pending : Math.max(0, stoppedIndex);
}

/** The /in-action stage: the shell, the controls and the visitor's presses over the live scene. */
export function InActionStage({ recording }: { recording: RecordingStep[] | null }) {
  const stageRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const paperRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const sceneRef = useRef<SceneHandle | null>(null);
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
  // A press on the pane asked forward before it has arrived waits, then lands (pressRef is the
  // latest pressCard, so the held press sees the approvals as they are when it lands).
  const heldRef = useRef(-1);
  const heldSinceRef = useRef(0);
  const pressRef = useRef<(i: number) => void>(() => {});

  const [mode, setMode] = useState<"live" | "fallback">("live");
  const [ready, setReady] = useState(false);
  const [stop, setStop] = useState(0);
  const [approved, setApproved] = useState<boolean[]>(() => openings.map(() => false));
  const [message, setMessage] = useState("");
  const [watching, setWatching] = useState(false);
  const [recLabel, setRecLabel] = useState("");
  const [chosen, setChosen] = useState<number | null>(null);
  const [close, setClose] = useState(-1);
  const front = frontOf(approved, chosen);

  const allApproved = approved.every((a, i) => a || !complete[i]);
  const stopRef = useRef(stop);
  const allRef = useRef(allApproved);
  const frontRef = useRef(front);
  const paperCloseRef = useRef(close);
  useEffect(() => {
    stopRef.current = stop;
    allRef.current = allApproved;
    frontRef.current = front;
    paperCloseRef.current = close;
  }, [stop, allApproved, front, close]);

  const goTo = useCallback((next: number) => {
    const target = Math.max(0, Math.min(END, next));
    const active = document.activeElement;
    focusWasInRef.current = !!active && active !== document.body && !!stageRef.current?.contains(active);
    if (target > APPROVE && stopRef.current <= APPROVE && !allRef.current) {
      setStop(APPROVE);
      setMessage(approveFirstMessage);
      return;
    }
    stopRef.current = target;
    setStop(target);
    setMessage("");
    setClose(-1);
  }, []);
  const next = useCallback(() => goTo(stopRef.current + 1), [goTo]);
  const back = useCallback(() => goTo(stopRef.current - 1), [goTo]);

  useEffect(() => {
    sceneRef.current?.go(stop);
  }, [stop]);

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
  useEffect(() => {
    sceneRef.current?.setApprovals(approved);
  }, [approved]);
  useEffect(() => {
    sceneRef.current?.setFront(front);
  }, [front]);
  useEffect(() => {
    sceneRef.current?.setClose(close);
  }, [close]);

  // Load the scene: only with motion allowed and WebGL 2 present, and only on this page.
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
    const rect: Rect = { x: 0, y: 0, w: 0, h: 0 };

    const loop = (now: number) => {
      frame = 0;
      const scene = sceneRef.current;
      if (!scene || disposed || !visible || document.hidden || pausedRef.current) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      scene.frame(dt, now / 1000);
      // The card presses ride on the cards.
      const pos = scene.position();
      // data-settled marks a step that has finished playing (the screenshots wait for it)
      const settled = pos === stopRef.current ? "true" : "false";
      if (stage.dataset.settled !== settled) stage.dataset.settled = settled;
      const ride = (button: HTMLButtonElement | null, shown: boolean, found: (r: Rect) => boolean) => {
        if (!button) return;
        if (shown && found(rect)) {
          button.style.transform = `translate(${rect.x}px, ${rect.y}px)`;
          button.style.width = `${rect.w}px`;
          button.style.height = `${rect.h}px`;
          // the nearer paper's button lies on top
          button.style.zIndex = String(Math.round((1 - (rect.z ?? 0)) * 1000));
          button.hidden = false;
        } else button.hidden = true;
      };
      const live = stopRef.current === APPROVE && pos > 3.55 && pos < 4.05;
      cardRefs.current.forEach((button, i) => ride(button, live, (r) => scene.cardRect(i, r)));
      // the pill shows once its pane has come forward
      const arrived = String(scene.forward());
      if (stage.dataset.forward !== arrived) stage.dataset.forward = arrived;
      // a held press lands a moment after its pane has arrived
      const held = heldRef.current;
      if (held >= 0) {
        if (!live) heldRef.current = -1;
        else if (scene.forward() !== held) heldSinceRef.current = now;
        else if (now - heldSinceRef.current > 280) {
          heldRef.current = -1;
          pressRef.current(held);
        }
      }
      const made = stopRef.current === OUT && pos > 4.95;
      // while one paper is close, only its button stays
      paperRefs.current.forEach((button, j) =>
        ride(button, made && (paperCloseRef.current < 0 || paperCloseRef.current === j), (r) => scene.paperRect(j, r)),
      );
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
      sceneRef.current?.dispose();
      sceneRef.current = null;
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
        const { createScene } = await import("./scene");
        if (disposed) return;
        const scene = createScene(host, fail);
        sceneRef.current = scene;
        scene.go(stopRef.current);
        scene.setFront(frontRef.current);
        setReady(true);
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
    const ro = new ResizeObserver(() => sceneRef.current?.resize());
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
      sceneRef.current?.setPointer(
        ((e.clientX - b.left) / b.width - 0.5) * 2,
        ((e.clientY - b.top) / b.height - 0.5) * 2,
      );
    };
    let tilt0: number | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      if (tilt0 === null) tilt0 = e.beta;
      sceneRef.current?.setPointer(e.gamma / 25, (e.beta - tilt0) / 25);
    };
    const needsPermission =
      typeof DeviceOrientationEvent !== "undefined" &&
      typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission ===
        "function";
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
      sceneRef.current?.dispose();
      sceneRef.current = null;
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
      }
      else return;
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

  // A card waiting or done comes forward when pressed; the card forward is approved by its press.
  const pressCard = (i: number) => {
    // the pane asked forward is still coming: hold the press until it is there
    if (i === front && sceneRef.current && sceneRef.current.forward() !== i) {
      heldRef.current = i;
      heldSinceRef.current = performance.now();
      return;
    }
    if (i !== front) {
      setChosen(i);
      setMessage(complete[i] ? "" : blockedMessage);
      return;
    }
    if (!complete[i]) {
      sceneRef.current?.refuse(i);
      setMessage(blockedMessage);
      return;
    }
    const nextApproved = approved.map((a, k) => (k === i ? !a : a));
    setApproved(nextApproved);
    setChosen(null);
    // the press follows the next card forward
    const nextFront = frontOf(nextApproved, null);
    if (nextFront !== i && document.activeElement === cardRefs.current[i])
      requestAnimationFrame(() => cardRefs.current[nextFront]?.focus());
    const all = nextApproved.every((a, k) => a || !complete[k]);
    setMessage(
      all
        ? allApprovedMessage
        : nextApproved[i]
          ? `${openings[i].id} approved by Dana Whitlock.`
          : `${openings[i].id} returned to pending review.`,
    );
  };

  useEffect(() => {
    pressRef.current = pressCard;
  });

  // The recording: loads only when asked, never plays by itself.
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
  // Escape puts a paper back.
  useEffect(() => {
    if (close < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !watching) setClose(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close, watching]);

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
    for (const step of recording ?? []) if (t >= step.time) label = step.label;
    setRecLabel(label);
  };

  const inScene = stop > 0 && stop < END;
  const step = inScene ? sceneSteps[stop - 1] : null;
  const status = step
    ? `Step ${stop} of ${sceneSteps.length}. ${step.name}. ${step.say.join("")}`
    : stop === 0
      ? openingCard.line
      : endCard.line;
  const held = stop === APPROVE && !allApproved;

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
      data-close={close >= 0 || undefined}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipe.current = null)}
    >
      <div ref={hostRef} className={styles.canvas} />
      <noscript>
        {/* without JavaScript the stage grows with the still, as the fallback does */}
        <style>{`.${styles.live}{display:none!important}.${styles.stage}{height:auto!important;min-height:0!important;max-height:none!important}.${styles.noscript}{display:grid!important;position:static!important;padding:40px 16px 48px}`}</style>
      </noscript>
      <div className={styles.noscript}>
        <StillView />
      </div>

      <div className={styles.live}>
        <h2 id="in-action-line" className="visually-hidden">
          {sceneLine}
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
              {step ? (
                <>
                  <b>{String(stop).padStart(2, "0")}</b> {step.name.split(":")[0]}
                </>
              ) : stop === 0 ? (
                openingCard.eyebrow
              ) : (
                "The end"
              )}
            </span>
            <span>{sceneTag}</span>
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
            <p className={styles.cardTool}>{toolNote}</p>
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

        <div className={styles.presses}>
          {openings.map((o, i) => {
            const ok = complete[i];
            const done = approved[i];
            const forward = i === front;
            return (
              <button
                key={o.id}
                type="button"
                hidden
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className={styles.press}
                data-kind={ok ? (done ? "approved" : "approve") : "stopped"}
                data-front={forward || undefined}
                data-i={i}
                aria-pressed={ok && forward ? done : undefined}
                aria-label={
                  !forward
                    ? `${o.id}, ${ok ? (done ? "approved" : "waiting") : "stopped"}. Press to bring it forward.`
                    : ok
                      ? done
                        ? `${o.id} approved. Press to return it to pending review.`
                        : `Approve ${o.id}: ${o.width} by ${o.height} millimetres.`
                      : `${o.id} is stopped: its height is missing. It cannot be approved.`
                }
                onClick={() => pressCard(i)}
              >
                {forward && <span className={styles.pill}>{ok ? (done ? "Approved" : "Approve") : "Stopped"}</span>}
              </button>
            );
          })}
        </div>

        <div className={styles.presses}>
          {outPapers.map((_, j) => (
            <button
              key={j}
              type="button"
              hidden
              ref={(el) => {
                paperRefs.current[j] = el;
              }}
              className={styles.paper}
              data-paper={j}
              data-close={close === j || undefined}
              aria-pressed={close === j}
              aria-label={close === j ? `Put ${outPapers[j]} back` : `Bring ${outPapers[j]} close to read`}
              onClick={() => setClose((c) => (c === j ? -1 : j))}
            >
              <span className={styles.chip} aria-hidden="true">
                {close === j ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </span>
            </button>
          ))}
        </div>

        {recording && stop === OUT && !watching && (
          <button ref={watchRef} type="button" className={styles.watch} onClick={openRecording}>
            <Play size={14} aria-hidden="true" /> Watch the real tool
          </button>
        )}

        <div className={styles.words} data-shown={inScene || undefined}>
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
          <p className={styles.message} role="status" data-tone={message === blockedMessage ? "stopped" : undefined}>
            {message}
          </p>
        </div>

        {stop > 0 && (
          <nav className={styles.controls} aria-label="Scene steps">
            <button type="button" className={styles.back} onClick={back} aria-label="Back">
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
            <ol className={styles.ticks} aria-hidden="true">
              {Array.from({ length: STOPS }, (_, k) => (
                <li key={k} data-state={k === stop ? "now" : k < stop ? "done" : undefined} />
              ))}
            </ol>
            {stop < END ? (
              <button
                ref={nextButtonRef}
                type="button"
                className={styles.next}
                onClick={next}
                aria-label="Next"
                aria-disabled={held ? "true" : undefined}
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
              <p id="in-action-rec">{recordingFiles.mark}</p>
              <button ref={closeRef} type="button" className={styles.nav} onClick={closeRecording} aria-label="Close the recording">
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <video
              ref={videoRef}
              className={styles.video}
              src={recordingFiles.video}
              poster={recordingFiles.poster}
              controls
              playsInline
              muted
              preload="none"
              width={1280}
              height={800}
              onTimeUpdate={onTime}
            />
            <p className={styles.recLabel} aria-live="polite">
              {recLabel || "Press play to watch the pilot on its sample project."}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

/** Reduced motion, no WebGL or no JavaScript: the line, a still and the link. The steps follow as text below. */
function StillView({ id }: { id?: string }) {
  return (
    <div className={styles.stillView}>
      <Link href="/" className={styles.stillMark} aria-label="Cavies Studio home">
        <Image src="/brand/cavies-mark.png" width={32} height={28} alt="" style={{ height: "auto" }} />
      </Link>
      <h2 id={id} className={styles.stillLine}>
        {sceneLine}
      </h2>
      <picture>
        <source media="(max-width: 700px)" srcSet={still.tall} width={780} height={940} />
        <img src={still.wide} alt={still.alt} width={1380} height={550} loading="lazy" decoding="async" />
      </picture>
      <p className={styles.stillHint}>The steps of the scene are written out below.</p>
      <a href="/contact" className={styles.primary}>
        {endCard.button} <ArrowRight size={18} aria-hidden="true" />
      </a>
      <p className={styles.note}>{madeUpNote}</p>
    </div>
  );
}
