"use client";

// Scene "A game becomes an ad you can play": the visitor's step. A Play press rides on the phone's screen.
// Pressed, it fetches the real demo (our own Tide Jars, the file /playable-ads plays) and runs it in a frame
// of its own over the screen: sandboxed (scripts only, no same origin), with the demo file's own content
// policy, so it reaches nothing outside itself. Nothing of the game loads before the press, and the frame is
// freed when the visitor leaves the step.
//
// A small script goes in first, before the game's own: it puts a volume control between the game and the
// speakers, at zero while the page's sound switch is off (the demo cannot be told to stay silent), and it
// tells the page when the visitor has played a move. The demo's last button posts a message (its `generic`
// build); the page says where the store page would open and follows no link. Next is held until a move, or
// "Go on without playing" (for anyone who cannot play: a real button under the words, by keyboard too).
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { demo, play } from "@/lib/in-action/playable";
import { ctaMessageType } from "@/lib/playable-ads";
import { ride } from "../../ride";
import styles from "../../stage.module.css";
import type { OverlayProps, Rect } from "../../types";
// Types only: the 3D (and three.js) loads apart from this file.
import type { PlayableApi } from "./world";

/** The demo file's own content policy (public/_headers), kept inside the frame. */
const POLICY =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'";

/** Runs in the frame before the game: the volume between the game and the speakers, and the first move. */
const prelude = (on: boolean) => `<script>(function(){
var on=${on ? "true" : "false"},gains=[],made=0,moved=false;
function tell(m){try{parent.postMessage(m,"*")}catch(e){}}
try{var B=window.BaseAudioContext||window.AudioContext||window.webkitAudioContext;var d=Object.getOwnPropertyDescriptor(B.prototype,"destination");
Object.defineProperty(B.prototype,"destination",{configurable:true,get:function(){if(!this.__q){var g=this.createGain();g.gain.value=on?1:0;g.connect(d.get.call(this));this.__q=g;gains.push(g);made++;tell({type:"in-action-audio",contexts:made,on:on});}return this.__q;}});}catch(e){}
addEventListener("message",function(e){if(e.source!==parent)return;var m=e.data;if(m&&m.type==="in-action-sound"){on=!!m.on;gains.forEach(function(g){g.gain.value=on?1:0});tell({type:"in-action-audio",contexts:made,on:on});}});
function move(){if(moved)return;moved=true;tell({type:"in-action-move"});}
addEventListener("pointerup",move,true);
addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "||e.key.indexOf("Arrow")===0)move();},true);
})();</script>`;

/** The frame's document: the policy and the prelude in front of the demo's own file. */
function frameDoc(html: string, on: boolean) {
  const head = `<meta http-equiv="Content-Security-Policy" content="${POLICY}">${prelude(on)}`;
  const at = html.search(/<head[^>]*>/i);
  if (at < 0) return head + html;
  const end = html.indexOf(">", at) + 1;
  return html.slice(0, end) + head + html.slice(end);
}

/** What the page's test hooks read: how many audio contexts the game made, and whether it can be heard. */
type GameHook = { loaded: boolean; contexts: number; audible: boolean; moves: number; store: number };
declare global {
  interface Window {
    __inActionGame?: GameHook;
  }
}

export function PlayableOverlay({ step, world, onFrame, say, hold, keyboard, cue, wordsSlot, soundOn }: OverlayProps<PlayableApi>) {
  const pressRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [started, setStarted] = useState(false);
  const [doc, setDoc] = useState<string | null>(null);
  const [moved, setMoved] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const at = play.at;
  const here = step === at;

  // leaving the step frees the game; going back before it clears the move
  const [seenStep, setSeenStep] = useState(step);
  if (step !== seenStep) {
    setSeenStep(step);
    if (step !== at && (started || doc)) {
      setStarted(false);
      setDoc(null);
    }
    if (step < at && (moved || skipped)) {
      setMoved(false);
      setSkipped(false);
    }
  }
  useEffect(() => {
    hold(here && !moved && !skipped ? play.held : null);
  }, [here, moved, skipped, hold]);

  const live = useRef({ step, started, soundOn, moved });
  useEffect(() => {
    live.current = { step, started, soundOn, moved };
  });

  // the demo: fetched only on the press
  useEffect(() => {
    if (!started) return;
    let gone = false;
    fetch(demo.file)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((html) => {
        if (!gone) setDoc(frameDoc(html, live.current.soundOn));
      })
      .catch(() => {
        if (!gone) say(play.failed);
      });
    return () => {
      gone = true;
    };
  }, [started, say]);
  useEffect(() => {
    world()?.setPlaying(!!doc);
    if (typeof window !== "undefined") window.__inActionGame = { loaded: !!doc, contexts: 0, audible: false, moves: 0, store: 0 };
  }, [doc, world]);

  // the page's sound switch reaches the game
  useEffect(() => {
    frameRef.current?.contentWindow?.postMessage({ type: "in-action-sound", on: soundOn }, "*");
  }, [soundOn, doc]);

  // what the game says: a move, its last button, its audio
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const frame = frameRef.current;
      if (!frame || e.source !== frame.contentWindow) return;
      const m: unknown = e.data;
      if (typeof m !== "object" || m === null || !("type" in m)) return;
      const hook = window.__inActionGame;
      if (m.type === "in-action-move") {
        if (hook) hook.moves++;
        if (!live.current.moved) {
          cue("pass");
          world()?.moved();
          say(play.moved);
          setMoved(true);
        }
      } else if (m.type === ctaMessageType) {
        // the store button: it never leaves the page
        if (hook) hook.store++;
        say(play.store);
      } else if (m.type === "in-action-audio" && hook) {
        const a = m as unknown as { contexts: number; on: boolean };
        hook.contexts = a.contexts;
        hook.audible = a.on && a.contexts > 0;
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [cue, say, world]);

  // a keyboard Next into the step: focus goes to Play; after Play, to the game
  const focusRef = useRef(false);
  useEffect(() => {
    focusRef.current = here && keyboard();
  }, [here, keyboard]);
  useEffect(() => {
    if (doc) frameRef.current?.focus();
  }, [doc]);

  useEffect(() => {
    const rect: Rect = { x: 0, y: 0, w: 0, h: 0 };
    return onFrame((pos) => {
      const api = world();
      if (!api) return;
      const { step: st, started: s0 } = live.current;
      const atStep = st === at && pos > at - 0.2 && pos < at + 0.05;
      ride(pressRef.current, atStep && !s0, (r) => api.playRect(r), rect);
      ride(boxRef.current, atStep && s0, (r) => api.screenRect(r), rect);
      if (focusRef.current && pressRef.current && !pressRef.current.hidden && pos > at - 0.02) {
        focusRef.current = false;
        pressRef.current.focus();
      }
    });
  }, [onFrame, world, at]);

  const start = useCallback(() => {
    cue("press");
    setStarted(true);
    say(play.playing);
  }, [cue, say]);

  return (
    <>
      <div className={styles.presses}>
        <button ref={pressRef} type="button" hidden className={styles.press} data-front data-kind="approve" aria-label={play.aria} onClick={start}>
          <span className={styles.pill}>{play.label}</span>
        </button>
        <div ref={boxRef} hidden className={styles.game} data-game>
          {here && started && doc && (
            <iframe ref={frameRef} title={play.frameTitle} sandbox="allow-scripts" srcDoc={doc} className={styles.gameFrame} />
          )}
        </div>
      </div>
      {here && !moved && !skipped && wordsSlot &&
        createPortal(
          <button
            type="button"
            className={styles.skip}
            data-skip
            onClick={() => {
              cue("press");
              setSkipped(true);
              say("");
            }}
          >
            Go on without playing
          </button>,
          wordsSlot,
        )}
    </>
  );
}
