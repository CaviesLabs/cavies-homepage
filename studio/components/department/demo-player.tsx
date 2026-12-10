"use client";

// The games page's centrepiece: one of the three demos of /playable-ads, played on the page. A still of
// its own first screen and a Play press first: nothing of the demo is fetched before the press (the
// frame has no src until then). Replay reloads it. The demo's end button, where a store page would open,
// takes the visitor to the quote form on /playable-ads; the page checks the message comes from its own
// frame and never follows the link it carries. Without JavaScript the still stays, with a line saying so.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Play, RotateCcw } from "lucide-react";
import { pictureAt, srcSetOf } from "@/lib/pictures";
import { ctaMessageType, demoSrc, playableAdsPath, quoteSectionId, type PlayableDemo } from "@/lib/playable-ads";
import styles from "./department.module.css";

type Still = { src: string; width: number; height: number };

export function DemoPlayer({ demo, still, caption, children }: { demo: PlayableDemo; still: Still; caption: string; children?: React.ReactNode }) {
  const [run, setRun] = useState<{ started: boolean; round: number }>({ started: false, round: 0 });
  const frame = useRef<HTMLIFrameElement>(null);
  const focusNext = useRef(false);
  const router = useRouter();

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!frame.current || event.source !== frame.current.contentWindow) return;
      const data: unknown = event.data;
      if (typeof data !== "object" || data === null || !("type" in data) || data.type !== ctaMessageType) return;
      router.push(`${playableAdsPath}#${quoteSectionId}`);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [router]);

  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    frame.current?.focus();
  }, [run]);

  const start = () => {
    focusNext.current = true;
    setRun((r) => ({ started: true, round: r.started ? r.round + 1 : r.round }));
  };

  return (
    <div className={styles.demo} id="demo">
      <div className={styles.phone}>
        <div className={styles.screen}>
          {run.started ? (
            <iframe
              key={run.round}
              ref={frame}
              className={styles.frame}
              title={`${demo.name}: playable ad demo`}
              sandbox="allow-scripts"
              src={demoSrc(demo.id)}
            />
          ) : (
            <button type="button" className={styles.poster} aria-label={`Play ${demo.name}`} onClick={start}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pictureAt(still.src, 640)}
                srcSet={srcSetOf(still.src)}
                sizes="(max-width: 700px) 70vw, 380px"
                width={still.width}
                height={still.height}
                alt=""
                decoding="async"
              />
              <span className={styles.play}>
                <Play size={18} aria-hidden="true" /> Tap to play
              </span>
            </button>
          )}
        </div>
      </div>
      <div className={styles.demoText}>
        <span className={styles.kind}>{demo.genre} · Playable ad demo</span>
        <h2>{demo.name}</h2>
        <p>{caption}</p>
        <button type="button" className={styles.replay} disabled={!run.started} onClick={start} aria-label={`Replay ${demo.name}`}>
          <RotateCcw size={15} aria-hidden="true" /> Replay
        </button>
        <noscript>
          <p className={styles.noscript}>The demo needs JavaScript to play.</p>
        </noscript>
        {children}
      </div>
    </div>
  );
}
