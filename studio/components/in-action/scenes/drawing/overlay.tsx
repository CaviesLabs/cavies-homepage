"use client";

// Scene "A marked-up drawing becomes a report": the visitor's presses. The pane presses at Your step,
// the papers' buttons at Out and the fields' row at the last step. Real buttons that ride on the 3D
// (their places come from world.ts each frame); the shell (../../stage.tsx) does the rest.
import { Maximize2, Minimize2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  allApprovedMessage,
  approveFirstMessage,
  blockedMessage,
  fields,
  firstField,
  openings,
  outPapers,
  sceneSteps,
} from "@/lib/in-action/drawing";
import { ride } from "../../ride";
import styles from "../../stage.module.css";
import type { OverlayProps, Rect } from "../../types";
// Types only: the 3D (and three.js) loads apart from this file.
import type { DrawingApi } from "./world";
import own from "./overlay.module.css";

const stepOf = (id: string) => sceneSteps.findIndex((s) => s.id === id) + 1;
const APPROVE = stepOf("approve");
const OUT = stepOf("out");
const FIELDS = stepOf("fields");
const complete = openings.map((o) => o.height !== null);
const stoppedIndex = complete.indexOf(false);

/** The card forward at the visitor's step: the one chosen, else the first complete one not yet
 * approved, else the stopped one, last. */
function frontOf(approved: boolean[], chosen: number | null) {
  if (chosen !== null) return chosen;
  const pending = approved.findIndex((a, i) => complete[i] && !a);
  return pending >= 0 ? pending : Math.max(0, stoppedIndex);
}

export function DrawingOverlay({ step, world, onFrame, say, hold, setClose: shellClose, wordsSlot }: OverlayProps<DrawingApi>) {
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const paperRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pressesRef = useRef<HTMLDivElement>(null);
  const [approved, setApproved] = useState<boolean[]>(() => openings.map(() => false));
  const [chosen, setChosen] = useState<number | null>(null);
  // the paper brought close, and the step it was brought close at: changing step puts it back
  const [closeAt, setCloseAt] = useState({ j: -1, step: 0 });
  const close = closeAt.step === step ? closeAt.j : -1;
  const [field, setField] = useState(firstField);
  const front = frontOf(approved, chosen);
  const allApproved = approved.every((a, i) => a || !complete[i]);

  // the latest of everything, for the frame hook and the held press
  const live = useRef({ step, front, approved, close, field });
  useEffect(() => {
    live.current = { step, front, approved, close, field };
  });
  // A press on the pane asked forward before it has arrived waits, then lands.
  const heldRef = useRef(-1);
  const heldSinceRef = useRef(0);
  const pressRef = useRef<(i: number) => void>(() => {});

  // what the 3D shows follows the visitor's state (and catches up once the 3D has loaded)
  const synced = useRef<DrawingApi | null>(null);
  const push = (api: DrawingApi | null) => {
    if (!api) return;
    const s = live.current;
    api.setApprovals(s.approved);
    api.setFront(s.front);
    api.setClose(s.close);
    api.setField(s.field);
  };
  useEffect(() => push(world()), [approved, front, close, field]); // eslint-disable-line react-hooks/exhaustive-deps

  // Next waits at Your step until the complete openings are approved.
  useEffect(() => {
    hold(step === APPROVE && !allApproved ? approveFirstMessage : null);
  }, [step, allApproved, hold]);
  useEffect(() => {
    shellClose(close >= 0);
  }, [close, shellClose]);
  // Escape puts a paper back.
  useEffect(() => {
    if (close < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("[aria-modal]")) setCloseAt({ j: -1, step });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close, step]);

  // Every frame: the presses ride on the panes and the papers.
  useEffect(() => {
    const rect: Rect = { x: 0, y: 0, w: 0, h: 0 };
    return onFrame((pos, now) => {
      const api = world();
      if (api && synced.current !== api) {
        synced.current = api;
        push(api);
      }
      if (!api) return;
      const s = live.current;
      const atApprove = s.step === APPROVE && pos > 3.55 && pos < 4.05;
      cardRefs.current.forEach((button, i) => ride(button, atApprove, (r) => api.cardRect(i, r), rect));
      // the pill shows once its pane has come forward
      const arrived = String(api.forward());
      const box = pressesRef.current;
      if (box && box.dataset.forward !== arrived) box.dataset.forward = arrived;
      // a held press lands a moment after its pane has arrived
      const held = heldRef.current;
      if (held >= 0) {
        if (!atApprove) heldRef.current = -1;
        else if (api.forward() !== held) heldSinceRef.current = now * 1000;
        else if (now * 1000 - heldSinceRef.current > 280) {
          heldRef.current = -1;
          pressRef.current(held);
        }
      }
      const made = s.step === OUT && pos > 4.95 && pos < 5.05;
      // while one paper is close, only its button stays
      paperRefs.current.forEach((button, j) =>
        ride(button, made && (s.close < 0 || s.close === j), (r) => api.paperRect(j, r), rect),
      );
    });
  }, [onFrame, world]);

  // A card waiting or done comes forward when pressed; the card forward is approved by its press.
  const pressCard = (i: number) => {
    const api = world();
    // the pane asked forward is still coming: hold the press until it is there
    if (i === front && api && api.forward() !== i) {
      heldRef.current = i;
      heldSinceRef.current = performance.now();
      return;
    }
    if (i !== front) {
      setChosen(i);
      say(complete[i] ? "" : blockedMessage, complete[i] ? undefined : "stopped");
      return;
    }
    if (!complete[i]) {
      api?.refuse(i);
      say(blockedMessage, "stopped");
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
    say(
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

  const f = fields[field];

  return (
    <>
      <div ref={pressesRef} className={styles.presses}>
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
        {outPapers.map((paper, j) => (
          <button
            key={j}
            type="button"
            hidden
            ref={(el) => {
              paperRefs.current[j] = el;
            }}
            className={styles.paper}
            data-paper={j}
            data-tab={paper.tab ? true : undefined}
            data-close={close === j || undefined}
            aria-pressed={close === j}
            aria-label={close === j ? `Put ${paper.name} back` : `Bring ${paper.name} close to read`}
            onClick={() => setCloseAt({ j: close === j ? -1 : j, step })}
          >
            <span className={styles.chip} aria-hidden="true">
              {close === j ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </span>
          </button>
        ))}
      </div>

      {step === FIELDS &&
        wordsSlot &&
        createPortal(
          <div className={own.fields}>
            <div className={own.row} role="group" aria-label="Fields">
              {fields.map((x, i) => (
                <button
                  key={x.name}
                  type="button"
                  className={own.field}
                  aria-pressed={i === field}
                  onClick={() => setField(i)}
                >
                  {x.name}
                </button>
              ))}
            </div>
            <p className="visually-hidden" aria-live="polite">
              {`${f.name}, read off the plan: ${f.things.map((t) => `${t.label}, ${t.value}`).join("; ")}.`}
            </p>
          </div>,
          wordsSlot,
        )}
    </>
  );
}
