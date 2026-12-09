"use client";

// Scene "Every number shows its working": the visitor's step. Your wall moves nearer or further, by a
// drag on the wall itself or by a real range input under the words (arrow keys work on it). Next is held
// until the wall has moved once. Going back before the step puts the wall back at the page's example.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { move, range, s2 } from "@/lib/in-action/calc";
import { ride } from "../../ride";
import styles from "../../stage.module.css";
import type { OverlayProps, Rect } from "../../types";
// Types only: the 3D (and three.js) loads apart from this file.
import type { CalcApi } from "./world";

export function CalcOverlay({ step, world, onFrame, hold, wordsSlot, keyboard, cue }: OverlayProps<CalcApi>) {
  const [c, setC] = useState(s2.separation);
  const [moved, setMoved] = useState(false);
  const live = useRef({ step, c });
  useEffect(() => {
    live.current = { step, c };
  });
  const [seenStep, setSeenStep] = useState(step);
  if (step !== seenStep) {
    setSeenStep(step);
    if (step < move.at && (moved || c !== s2.separation)) {
      setMoved(false);
      setC(s2.separation);
    }
  }
  useEffect(() => {
    hold(step === move.at && !moved ? move.held : null);
  }, [step, moved, hold]);
  useEffect(() => {
    world()?.setSeparation(c);
  }, [c, world]);

  const set = (v: number) => {
    const x = Number(Math.min(range.max, Math.max(range.min, v)).toFixed(2));
    if (x !== c) {
      // a notch of the slider; and when the check turns wine, an ask
      cue("slide");
      const api = world();
      if (api && api.meets(c) && !api.meets(x)) cue("ask");
    }
    setC(x);
    setMoved(true);
  };

  // the drag surface rides on your wall
  const dragRef = useRef<HTMLDivElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const focusRef = useRef(false);
  useEffect(() => {
    focusRef.current = step === move.at && keyboard();
  }, [step, keyboard]);
  const synced = useRef<CalcApi | null>(null);
  useEffect(() => {
    const rect: Rect = { x: 0, y: 0, w: 0, h: 0 };
    return onFrame((pos) => {
      const api = world();
      if (!api) return;
      if (synced.current !== api) {
        synced.current = api;
        api.setSeparation(live.current.c);
      }
      const atStep = live.current.step === move.at && pos > move.at - 0.05 && pos < move.at + 0.05;
      ride(dragRef.current, atStep, (r) => api.wallRect(r), rect);
      if (focusRef.current && sliderRef.current && pos > move.at - 0.02) {
        focusRef.current = false;
        sliderRef.current.focus();
      }
    });
  }, [onFrame, world]);

  const drag = useRef<{ x: number; y: number; c: number; axis: [number, number] } | null>(null);
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const api = world();
    if (!api) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, c, axis: api.axis() };
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const [ax, ay] = d.axis;
    const n = ax * ax + ay * ay;
    if (n < 1) return;
    set(d.c + ((e.clientX - d.x) * ax + (e.clientY - d.y) * ay) / n);
  };
  const onUp = () => {
    drag.current = null;
  };

  const atStep = step === move.at;
  return (
    <>
      <div className={styles.presses}>
        <div
          ref={dragRef}
          hidden
          aria-hidden="true"
          data-drag
          className={styles.drag}
          title={move.drag}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
      </div>
      {atStep &&
        wordsSlot &&
        createPortal(
          <div className={styles.rangeRow}>
            <label className={styles.rangeLabel} htmlFor="in-action-separation">
              Separation <b>{c.toFixed(2)} m</b>
            </label>
            <input
              ref={sliderRef}
              id="in-action-separation"
              className={styles.range}
              type="range"
              min={range.min}
              max={range.max}
              step={range.step}
              value={c}
              aria-label={move.label}
              aria-valuetext={`${c.toFixed(2)} metres`}
              onChange={(e) => set(Number(e.currentTarget.value))}
            />
          </div>,
          wordsSlot,
        )}
    </>
  );
}
