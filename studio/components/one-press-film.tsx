"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import {
  captionAt,
  fps,
  holdFrames,
  jobsDone,
  lastFrame,
  pieceSrc,
  pieceStarts,
  pieceStill,
  stillSrc,
  targets,
  type Box,
  type Shape,
  type Still,
  type Target,
} from "@/lib/one-press";
import styles from "./one-press-film.module.css";

// The phone's shape: the square picture with the captions as text. The same query is in the CSS.
const squareQuery = "(max-width: 760px)";
const reducedQuery = "(prefers-reduced-motion: reduce)";

type Phase = "idle" | "playing" | "hold" | "end";
type Mode = "press" | "watch";

/** The film's time at the end of each piece (its hold frame is the last one shown). */
const pieceEnd = (piece: number) =>
  ((piece < 2 ? holdFrames[piece] : lastFrame) + 1) / fps;

function muteAll(list: readonly (HTMLVideoElement | null)[], muted: boolean) {
  for (const video of list) if (video) video.muted = muted;
}

function useMedia(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const boxStyle = (box: Box) => ({
  left: `${box.left + box.width / 2}%`,
  top: `${box.top + box.height / 2}%`,
  width: `max(44px, ${box.width}%)`,
  height: `max(44px, ${box.height}%)`,
});

/**
 * The visitor makes the film's three presses: Start, the button in the picture, Send on the card. Each piece
 * of the film loads when it is about to be needed (the first on Start, the next while the one before plays)
 * and stops on its hold. Nothing plays before Start and nothing has sound until the visitor turns it on.
 * With reduced motion no video plays: each press shows the next still.
 */
export function OnePressFilm() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [piece, setPiece] = useState(0);
  const [mode, setMode] = useState<Mode>("press");
  const [shape, setShape] = useState<Shape>("wide");
  const [stills, setStills] = useState(false);
  const [presses, setPresses] = useState(0);
  const [time, setTime] = useState(0);
  const [muted, setMuted] = useState(true);
  // The piece on screen did not load or would not play: its hold's still stands in, with its press.
  const [failed, setFailed] = useState(false);
  const reduced = useMedia(reducedQuery);
  const videos = useRef<(HTMLVideoElement | null)[]>([null, null, null]);
  const stage = useRef<HTMLDivElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const targetRefs = useRef<Partial<Record<Target, HTMLElement | null>>>({});
  const run = useRef({ shape: "wide" as Shape, mode: "press" as Mode, piece: -1 });

  // The clock of the film while a piece plays: the captions and the jobs count from it.
  useEffect(() => {
    if (phase !== "playing") return;
    let frame = 0;
    const tick = () => {
      const video = videos.current[piece];
      // A piece that failed or ended has set the hold's time; a last tick must not wind it back.
      if (video && run.current.piece === piece) {
        const now = pieceStarts[piece] / fps + video.currentTime;
        setTime(Math.round(now * 20) / 20);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, piece]);

  // At each hold the thing to press takes the focus, so a keyboard carries on where the film stopped.
  useEffect(() => {
    const target =
      phase === "hold" ? (piece === 0 ? "button" : "send") : phase === "end" ? "cta" : null;
    if (!target) return;
    // Only from the stage itself (where a press leaves it) or nowhere, never from a control in use.
    const active = document.activeElement;
    if (active && active !== document.body && active !== stage.current) return;
    targetRefs.current[target]?.focus({ preventScroll: true });
  }, [phase, piece]);

  function load(index: number, at: Shape) {
    const video = videos.current[index];
    if (!video) return null;
    const src = pieceSrc(at, index);
    // A file that failed is asked for again.
    if (video.dataset.src !== src || video.error) {
      video.dataset.src = src;
      video.poster = stillSrc(at, pieceStill[index]);
      video.preload = "auto";
      video.src = src;
    }
    video.muted = muted;
    return video;
  }

  function play(index: number, at: Shape) {
    const video = load(index, at);
    run.current.piece = index;
    setPiece(index);
    setPhase("playing");
    setFailed(false);
    setTime(pieceStarts[index] / fps);
    if (!video) return;
    video.currentTime = 0;
    start(video, index);
  }

  function start(video: HTMLVideoElement, index: number) {
    const refused = (error: unknown) => {
      // A pause or a new source cuts a play short: that is not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return;
      fail(index);
    };
    video.play().catch((error: unknown) => {
      if (video.muted) return refused(error);
      // A browser that will not start sound without a fresh press: play it silent and say so.
      video.muted = true;
      setMuted(true);
      video.play().catch(refused);
    });
  }

  // The piece on screen will not play: show its hold's still and the press there, as reduced motion does.
  // In Play straight through the visitor carries on by pressing.
  function fail(index: number) {
    if (run.current.piece !== index) return;
    run.current.piece = -1;
    videos.current[index]?.pause();
    run.current.mode = "press";
    setMode("press");
    setFailed(true);
    setTime(pieceEnd(index));
    setPhase(index === 2 ? "end" : "hold");
  }

  function stopAll() {
    for (const video of videos.current) video?.pause();
  }

  // A pressed thing hides itself, so the focus waits on the stage until the next one appears (and keeps
  // a keyboard's visible focus ring for it).
  function holdFocus() {
    stage.current?.focus({ preventScroll: true });
  }

  // Back from another page with the back button, a piece that was playing is paused: play it on.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      const index = run.current.piece;
      const video = videos.current[index];
      if (event.persisted && index >= 0 && video?.paused) start(video, index);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  });

  function begin(nextMode: Mode) {
    holdFocus();
    const at: Shape = window.matchMedia(squareQuery).matches ? "square" : "wide";
    const still = window.matchMedia(reducedQuery).matches;
    // The captions' upright face (one-press-film.module.css), fetched now so it is in before the first one.
    if (at === "square") document.fonts?.load('26px "One Press Serif"').catch(() => undefined);
    stopAll();
    run.current = { shape: at, mode: nextMode, piece: -1 };
    setShape(at);
    setMode(nextMode);
    setStills(still);
    setFailed(false);
    setPresses(nextMode === "press" ? 1 : 0);
    if (still) {
      setPiece(0);
      setPhase("hold");
      setTime(pieceEnd(0));
      return;
    }
    play(0, at);
  }

  function press() {
    holdFocus();
    setPresses((count) => count + 1);
    const next = piece + 1;
    if (stills) {
      setPiece(next);
      setPhase(next === 2 ? "end" : "hold");
      setTime(pieceEnd(next));
      return;
    }
    play(next, run.current.shape);
  }

  function onPlaying(index: number) {
    if (index < 2) load(index + 1, run.current.shape);
  }

  function onEnded(index: number) {
    run.current.piece = -1;
    setTime(pieceEnd(index));
    if (index === 2) setPhase("end");
    else if (run.current.mode === "watch") play(index + 1, run.current.shape);
    else setPhase("hold");
  }

  function again() {
    stopAll();
    run.current.piece = -1;
    setFailed(false);
    setPhase("idle");
    setPiece(0);
    setPresses(0);
    setTime(0);
    setMode("press");
    run.current.mode = "press";
    startButton.current?.focus();
  }

  function toggleSound() {
    const next = !muted;
    setMuted(next);
    muteAll(videos.current, next);
  }

  const jobs = jobsDone(time);
  const caption = phase === "idle" ? null : captionAt(time);
  const boxes = targets[shape];
  const atHold = (index: number) => phase === "hold" && piece === index && mode === "press";
  const still: Still | null =
    phase === "idle" || !(stills || failed)
      ? null
      : phase === "end"
        ? "end"
        : piece === 0
          ? "hold-1"
          : "hold-2";
  const hint =
    phase === "idle"
      ? "Press Start."
      : atHold(0)
        ? "Press the button."
        : atHold(1)
          ? "Press Send."
          : phase === "end"
            ? "Press the lime button."
            : "";
  const lead = failed ? "Video failed. " : phase === "idle" || !hint ? "" : "Your turn. ";

  return (
    <div
      ref={stage}
      tabIndex={-1}
      className={styles.stage}
      data-shape={phase === "idle" ? undefined : shape}
      data-phase={phase}
    >
      <div className={styles.bar}>
        <p className={styles.hint} aria-live="polite">
          {lead}
          {hint}
        </p>
        <div className={styles.counter} aria-label="Score">
          <dl>
            <div>
              <dt>Your presses</dt>
              <dd>{presses}</dd>
            </div>
            <div>
              <dt>Jobs the cavies did</dt>
              <dd>{jobs}</dd>
            </div>
          </dl>
          <ol className={styles.ticks} aria-label={`${presses} of 3 presses`}>
            {[0, 1, 2].map((i) => (
              <li key={i} data-on={i < presses || undefined} />
            ))}
          </ol>
        </div>
      </div>

      <div className={styles.frame}>
        <picture className={styles.poster} hidden={phase !== "idle"}>
          <source media={squareQuery} srcSet={stillSrc("square", "start")} />
          <img src={stillSrc("wide", "start")} alt="" width={1920} height={1080} />
        </picture>
        {[0, 1, 2].map((i) => (
          <video
            key={i}
            ref={(el) => {
              videos.current[i] = el;
            }}
            className={styles.video}
            data-on={(!stills && !failed && phase !== "idle" && piece === i) || undefined}
            preload="none"
            playsInline
            muted
            disablePictureInPicture
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={() => onPlaying(i)}
            onEnded={() => onEnded(i)}
            onError={() => fail(i)}
          />
        ))}
        {still ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.still} src={stillSrc(shape, still)} alt="" />
        ) : null}

        <button
          ref={startButton}
          type="button"
          className={styles.start}
          hidden={phase !== "idle"}
          onClick={() => begin("press")}
        >
          <Play size={20} aria-hidden="true" />
          Start
        </button>
        <button
          ref={(el) => {
            targetRefs.current.button = el;
          }}
          type="button"
          className={`${styles.target} ${styles.round}`}
          style={boxStyle(boxes.button)}
          hidden={!atHold(0)}
          onClick={press}
        >
          <span className="visually-hidden">Press the button</span>
        </button>
        <button
          ref={(el) => {
            targetRefs.current.send = el;
          }}
          type="button"
          className={`${styles.target} ${styles.pill}`}
          style={boxStyle(boxes.send)}
          hidden={!atHold(1)}
          onClick={press}
        >
          <span className="visually-hidden">Send</span>
        </button>
        <a
          ref={(el) => {
            targetRefs.current.cta = el;
          }}
          href="/contact"
          className={`${styles.target} ${styles.pill}`}
          style={boxStyle(boxes.cta)}
          hidden={phase !== "end"}
        >
          <span className="visually-hidden">Get your time back now</span>
        </a>
      </div>

      <p className={styles.caption}>
        {caption?.lines.map((ln, li) => (
          <span key={`${caption.from}-${li}`} className={ln.em ? styles.em : undefined}>
            {ln.words.map((word, wi) => (
              <span
                key={wi}
                className={styles.word}
                data-on={stills || failed || word.at <= time || undefined}
              >
                {word.text}{" "}
              </span>
            ))}
          </span>
        ))}
      </p>

      <div className={styles.controls}>
        {reduced ? null : (
          <button type="button" className="button button-small" onClick={() => begin("watch")}>
            Play straight through
            <Play size={16} aria-hidden="true" />
          </button>
        )}
        <button type="button" className={styles.plain} onClick={again}>
          <RotateCcw size={16} aria-hidden="true" />
          Play again
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={!muted}
          className={styles.plain}
          onClick={toggleSound}
        >
          {muted ? (
            <VolumeX size={16} aria-hidden="true" />
          ) : (
            <Volume2 size={16} aria-hidden="true" />
          )}
          Sound {muted ? "off" : "on"}
        </button>
      </div>
    </div>
  );
}
