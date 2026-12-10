"use client";

// Scene "Draw a floor. Watch the fire run": the visitor's step. Two real buttons under the words, one for
// each fire place with a stored run (FS1, FS2, with the labels their files carry). Pressing one places the
// fire and fetches that run, and only that one. Next is held until a fire is placed.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { figures, fireIds, place, type FireId } from "@/lib/in-action/lab";
import styles from "../../stage.module.css";
import type { OverlayProps } from "../../types";
// Types only: the 3D (and three.js) loads apart from this file.
import type { LabApi } from "./world";

export function LabOverlay({ step, world, hold, say, wordsSlot, keyboard, onFrame, cue }: OverlayProps<LabApi>) {
  const [picked, setPicked] = useState<FireId | null>(null);
  useEffect(() => {
    hold(step === place.at && !picked ? place.held : null);
  }, [step, picked, hold]);
  useEffect(() => {
    if (picked) world()?.place(picked);
  }, [picked, world]);
  // the 3D may arrive after the press: give it the fire once it is there
  const live = useRef(picked);
  useEffect(() => {
    live.current = picked;
  });
  const synced = useRef<LabApi | null>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  const focusRef = useRef(false);
  useEffect(() => {
    focusRef.current = step === place.at && keyboard();
  }, [step, keyboard]);
  useEffect(
    () =>
      onFrame((pos) => {
        const api = world();
        if (api && synced.current !== api) {
          synced.current = api;
          if (live.current) api.place(live.current);
        }
        if (focusRef.current && firstRef.current && pos > place.at - 0.02) {
          focusRef.current = false;
          firstRef.current.focus();
        }
      }),
    [onFrame, world],
  );

  if (step !== place.at || !wordsSlot) return null;
  return createPortal(
    <div className={styles.qRow} role="group" aria-label="Place the fire">
      {fireIds.map((id, i) => (
        <button
          key={id}
          ref={i === 0 ? firstRef : undefined}
          type="button"
          className={styles.qButton}
          data-own
          aria-pressed={picked === id}
          onClick={() => {
            cue("press");
            setPicked(id);
            say(place.picked(id));
          }}
        >
          <b>{id}</b>
          <span>{figures[id].label}</span>
        </button>
      ))}
    </div>,
    wordsSlot,
  );
}
