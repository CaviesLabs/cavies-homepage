"use client";

// The visitor's one press, for a scene whose own step is a single press (Confirm, Send, Take the
// handover). A real button rides on the scene's pane; a pill says what it does. Next is held until it
// is pressed. After a keyboard Next into the step, focus goes to the press once it shows. Going back
// before the step clears it, so nothing stays made on a second pass.
import { useEffect, useRef, useState } from "react";
import { ride } from "../ride";
import styles from "../stage.module.css";
import type { OverlayProps, Rect } from "../types";

/** What a one-press scene's 3D gives its press. */
export type PressApi = {
  pressRect: (out: Rect) => boolean;
  setPressed: (pressed: boolean) => void;
};

export type PressWords = {
  /** The scene's step (1 is its first) that is the visitor's. */
  at: number;
  label: string;
  done: string;
  aria: string;
  ariaDone: string;
  /** Said when Next is pressed before the press. */
  held: string;
  /** Said once it is pressed. */
  said: string;
};

export function OnePress<Api extends PressApi>({ step, world, onFrame, say, hold, keyboard, cue, words }: OverlayProps<Api> & { words: PressWords }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pressed, setPressed] = useState(false);
  const live = useRef({ step, pressed });
  useEffect(() => {
    live.current = { step, pressed };
  });
  // before the visitor's step, nothing is pressed (Back to before it clears the press)
  const [seenStep, setSeenStep] = useState(step);
  if (step !== seenStep) {
    setSeenStep(step);
    if (step < words.at && pressed) setPressed(false);
  }
  useEffect(() => {
    hold(step === words.at && !pressed ? words.held : null);
  }, [step, pressed, hold, words]);
  // a keyboard Next into the step: focus goes to the press once it shows
  const focusRef = useRef(false);
  useEffect(() => {
    focusRef.current = step === words.at && keyboard();
  }, [step, keyboard, words.at]);

  const synced = useRef<Api | null>(null);
  useEffect(() => {
    world()?.setPressed(pressed);
  }, [pressed, world]);
  useEffect(() => {
    const rect: Rect = { x: 0, y: 0, w: 0, h: 0 };
    return onFrame((pos) => {
      const api = world();
      if (!api) return;
      if (synced.current !== api) {
        synced.current = api;
        api.setPressed(live.current.pressed);
      }
      const atStep = live.current.step === words.at && pos > words.at - 0.3 && pos < words.at + 0.05;
      ride(ref.current, atStep, (r) => api.pressRect(r), rect);
      if (focusRef.current && ref.current && !ref.current.hidden && pos > words.at - 0.02) {
        focusRef.current = false;
        ref.current.focus();
      }
    });
  }, [onFrame, world, words.at]);

  return (
    <div className={styles.presses}>
      <button
        ref={ref}
        type="button"
        hidden
        className={styles.press}
        data-kind={pressed ? "approved" : "approve"}
        data-front
        aria-pressed={pressed}
        aria-label={pressed ? words.ariaDone : words.aria}
        onClick={() => {
          if (pressed) return;
          cue("press");
          setPressed(true);
          say(words.said);
        }}
      >
        <span className={styles.pill}>{pressed ? words.done : words.label}</span>
      </button>
    </div>
  );
}
