import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { InActionStage } from "@/components/in-action/stage";
import { inActionPath, madeUpNote, openingCard, scenes, type Recording, type RecordingStep } from "@/lib/in-action";
import { pageMetadata } from "@/lib/seo";
import styles from "./page.module.css";

const title = "In action";
const description =
  "The studio's tools at work, drawn live on made-up data: an email becomes a job, an invoice goes out, a drawing becomes a report, and customers get an answer. A person keeps the step that matters.";

// Not public yet: noindex, not in the sitemap, linked from no other page (Meow's call once it is accepted).
export const metadata: Metadata = {
  ...pageMetadata({ title, description, path: inActionPath }),
  robots: { index: false, follow: false },
};

/** A recording's step labels, read at build time. No files, no button: never a stand-in. */
function recordingSteps(recording: Recording | undefined): RecordingStep[] | null {
  if (!recording) return null;
  const root = process.cwd();
  const files = [recording.video, recording.poster].map((f) => path.join(root, "public", f));
  const labels = path.join(root, recording.labels);
  if (![...files, labels].every((f) => existsSync(f))) return null;
  try {
    const raw = JSON.parse(readFileSync(labels, "utf8")) as { t?: number; time?: number; label?: string }[];
    const steps = raw
      .map((s) => ({ time: Number(s.t ?? s.time ?? 0), label: String(s.label ?? "") }))
      .filter((s) => s.label);
    return steps.length ? steps : null;
  } catch {
    return null;
  }
}

export default function InActionPage() {
  const recordings = Object.fromEntries(scenes.map((s) => [s.id, recordingSteps(s.recording)]));
  return (
    <>
      {/* The stage is the whole screen on this page: no site header over it, only the mark on the stage. */}
      <main id="main" className={styles.main}>
        <h1 className="visually-hidden">Cavies Studio in action</h1>
        <InActionStage recordings={recordings} />
        {/* Each scene as text: for screen readers, and for anyone without the 3D. */}
        <section className={`${styles.text} section-shell`} aria-labelledby="in-action-text">
          <span className="eyebrow">{scenes.length > 1 ? "THE SCENES AS TEXT" : "THE SCENE AS TEXT"}</span>
          {scenes.length > 1 && (
            <h2 id="in-action-text">
              <em>{openingCard.line}</em>
            </h2>
          )}
          {scenes.map((scene, n) => {
            const Line = scenes.length > 1 ? "h3" : "h2";
            return (
              <div key={scene.id} className={styles.scene}>
                <Line id={scenes.length > 1 ? undefined : "in-action-text"}>
                  <em>{scene.line}</em>
                </Line>
                <ol className={styles.steps} data-scene={n}>
                  {scene.steps.map((step) => (
                    <li key={step.id}>
                      <strong>{step.name}</strong>
                      <span>{step.text}</span>
                      {step.list && (
                        <dl className={styles.list}>
                          {step.list.map((item) => (
                            <div key={item.name}>
                              <dt>{item.name}</dt>
                              <dd>{item.items.join(". ")}.</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </li>
                  ))}
                </ol>
                <p className={styles.tool}>{scene.tool}</p>
              </div>
            );
          })}
          {/* The made-up line stays in view while any of the text is (every view says it once). */}
          <p className={styles.note}>{madeUpNote}</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
