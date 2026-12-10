"use client";

// Scene "A plan becomes a services layout": the visitor's step. The question is a card under the words,
// in plain words with the measured figure and the rule's, and two real buttons: move the head, or keep it
// and note why. Next is held until one is pressed. Going back before the step takes the answer away.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { question } from "@/lib/in-action/layout";
import styles from "../../stage.module.css";
import type { OverlayProps } from "../../types";
// Types only: the 3D (and three.js) loads apart from this file.
import type { LayoutApi } from "./world";

type Answer = "none" | "move" | "keep";

export function LayoutOverlay({ step, world, hold, say, wordsSlot, keyboard, onFrame, cue }: OverlayProps<LayoutApi>) {
  const [answer, setAnswer] = useState<Answer>("none");
  const [seenStep, setSeenStep] = useState(step);
  if (step !== seenStep) {
    setSeenStep(step);
    if (step < question.at && answer !== "none") setAnswer("none");
  }
  useEffect(() => {
    hold(step === question.at && answer === "none" ? question.held : null);
  }, [step, answer, hold]);
  useEffect(() => {
    world()?.answer(answer);
  }, [answer, world]);
  // the 3D may arrive after the answer: give it the answer once it is there
  const live = useRef(answer);
  useEffect(() => {
    live.current = answer;
  });
  const synced = useRef<LayoutApi | null>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  const focusRef = useRef(false);
  useEffect(() => {
    focusRef.current = step === question.at && keyboard();
  }, [step, keyboard]);
  useEffect(
    () =>
      onFrame((pos) => {
        const api = world();
        if (api && synced.current !== api) {
          synced.current = api;
          api.answer(live.current);
        }
        if (focusRef.current && firstRef.current && pos > question.at - 0.02) {
          focusRef.current = false;
          firstRef.current.focus();
        }
      }),
    [onFrame, world],
  );

  const pick = (a: Answer) => {
    cue("press");
    // moved, the head's check passes: its tick turns lime as the head lands
    if (a === "move" && answer !== "move") window.setTimeout(() => cue("pass"), 450);
    setAnswer(a);
    say(a === "move" ? question.moved : question.kept);
  };

  if (step !== question.at || !wordsSlot) return null;
  return createPortal(
    <div className={styles.question} role="group" aria-labelledby="in-action-question">
      <p id="in-action-question" className={styles.qTitle}>
        {question.title}
      </p>
      <p className={styles.qBody}>{question.body}</p>
      <div className={styles.qRow}>
        <button ref={firstRef} type="button" className={styles.qButton} data-own aria-pressed={answer === "move"} onClick={() => pick("move")}>
          <b>{question.move}</b>
          <span>{question.moveNote}</span>
        </button>
        <button type="button" className={styles.qButton} data-own aria-pressed={answer === "keep"} onClick={() => pick("keep")}>
          <b>{question.keep}</b>
          <span>{question.keepNote}</span>
        </button>
      </div>
    </div>,
    wordsSlot,
  );
}
