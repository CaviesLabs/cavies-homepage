import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { InActionStage } from "@/components/in-action/stage";
import { examplesOf, inActionPath, madeUpNote, menu, navFields, scenes, type Recording, type RecordingStep } from "@/lib/in-action";
import { pageMetadata } from "@/lib/seo";
import styles from "./page.module.css";

const title = "In action";
const description =
  "The studio's work, drawn live on made-up data and our own demo game. Pick a field and open its examples: a drawing becomes a report, an email becomes a job, an invoice goes out, customers get an answer, a website goes live and a game becomes an ad you can play. A person keeps the step that matters.";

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
        {/* Each field and its examples as text, in the navbar's order: for screen readers, and for
            anyone without the 3D. */}
        <section className={`${styles.text} section-shell`} aria-labelledby="in-action-text">
          <span className="eyebrow">THE FIELDS AS TEXT</span>
          <h2 id="in-action-text">
            <em>{menu.line}</em>
          </h2>
          {navFields.map((field, k) => (
            <div key={field.id} className={styles.field}>
              <h3>{field.name}</h3>
              {field.things && (
                <>
                  <p className={styles.tool}>Read off a made-up level 1 plan:</p>
                  <dl className={styles.list}>
                    {field.things.map((t) => (
                      <div key={t.label}>
                        <dt>{t.label}</dt>
                        <dd>{t.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className={styles.tool}>{field.detail}</p>
                </>
              )}
              {examplesOf(k).map((n) => {
                const scene = scenes[n];
                return (
                  <div key={scene.id} className={styles.scene}>
                    <h4>
                      <em>{scene.line}</em>
                    </h4>
                    <ol className={styles.steps} data-scene={n}>
                      {scene.steps.map((step) => (
                        <li key={step.id}>
                          <strong>{step.name}</strong>
                          <span>{step.text}</span>
                        </li>
                      ))}
                    </ol>
                    <p className={styles.tool}>{scene.tool}</p>
                  </div>
                );
              })}
            </div>
          ))}
          {/* The made-up line stays in view while any of the text is (every view says it once). */}
          <p className={styles.note}>{madeUpNote}</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
