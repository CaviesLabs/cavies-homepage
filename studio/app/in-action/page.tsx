import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { InActionStage } from "@/components/in-action/stage";
import {
  inActionPath,
  recording,
  sceneLine,
  sceneSteps,
  toolNote,
  type RecordingStep,
} from "@/lib/in-action";
import { pageMetadata } from "@/lib/seo";
import styles from "./page.module.css";

const title = "In action";
const description =
  "The studio's tools at work, drawn live: a marked-up drawing becomes a draft report, with a person approving each opening.";

// Not public yet: noindex, not in the sitemap, linked from no other page (Meow's call once it is accepted).
export const metadata: Metadata = {
  ...pageMetadata({ title, description, path: inActionPath }),
  robots: { index: false, follow: false },
};

/** The recording's step labels, read at build time. No files, no button: never a stand-in. */
function recordingSteps(): RecordingStep[] | null {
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
  const steps = recordingSteps();
  return (
    <>
      {/* The stage is the whole screen on this page: no site header over it, only the mark on the stage. */}
      <main id="main" className={styles.main}>
        <h1 className="visually-hidden">Cavies Studio in action</h1>
        <InActionStage recording={steps} />
        <section className={`${styles.text} section-shell`} aria-labelledby="in-action-text">
          <span className="eyebrow">THE SCENE AS TEXT</span>
          <h2 id="in-action-text">
            <em>{sceneLine}</em>
          </h2>
          <ol className={styles.steps}>
            {sceneSteps.map((step) => (
              <li key={step.id}>
                <strong>{step.name}</strong>
                <span>{step.text}</span>
              </li>
            ))}
          </ol>
          <p className={styles.tool}>{toolNote}</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
