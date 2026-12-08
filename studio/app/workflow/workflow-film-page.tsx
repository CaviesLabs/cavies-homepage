import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { contactHref } from "@/lib/contact";
import { pageMetadata } from "@/lib/seo";
import {
  workflowDemoChapters,
  workflowDemoFilm,
  workflowDemoMusic,
  workflowDemoPath,
} from "@/lib/workflow-demo";
import styles from "./page.module.css";

const title = "One job, start to finish";
const description =
  "A short film of one sample job going from a register entry to a fee proposal, a report, a calculation and a draft email. A person reviews, signs and sends.";

// The film's page, shown at /workflow/fire and, for now, at /workflow. Both give the film's address
// as canonical. Not indexed and out of the sitemap until Meow decides where the page is linked from.
// The title, description and picture still give the link a proper preview in emails and chats.
export const workflowFilmMetadata = {
  ...pageMetadata({
    title,
    description,
    path: workflowDemoPath,
    image: {
      url: workflowDemoFilm.socialImage,
      width: workflowDemoFilm.width,
      height: workflowDemoFilm.height,
      alt: "One job, start to finish: a still from the workflow demo film",
    },
  }),
  robots: { index: false, follow: true },
};

export function WorkflowFilmPage() {
  return (
    <>
      <Navigation />
      <main id="main">
        <section
          className={`${styles.hero} section-shell`}
          aria-labelledby="workflow-title"
        >
          <span className="eyebrow">A SHORT FILM</span>
          <h1 id="workflow-title">
            One job, <em>start to finish.</em>
          </h1>
          <p className={styles.lead}>
            One job goes from a single entry in a register to a fee proposal, a
            report, a calculation and a draft email, in the tools a practice
            already uses. A person reviews, signs and sends. This example is a
            fire engineering job on sample data, with made-up names and values.
          </p>
        </section>

        <section
          className={`${styles.filmSection} section-shell`}
          aria-labelledby="film-title"
        >
          <h2 id="film-title" className="visually-hidden">
            The film
          </h2>
          <figure className={styles.film}>
            <div className={styles.stage}>
              {/* No autoplay and no sound until the visitor presses play. */}
              <video
                className={styles.video}
                controls
                preload="metadata"
                playsInline
                poster={workflowDemoFilm.poster}
                width={workflowDemoFilm.width}
                height={workflowDemoFilm.height}
                aria-label={workflowDemoFilm.title}
                aria-describedby="film-caption"
              >
                <source src={workflowDemoFilm.src} type="video/mp4" />
                <a href={workflowDemoFilm.src}>Download the film (MP4)</a>
              </video>
            </div>
            <figcaption id="film-caption" className={styles.caption}>
              <span>Screen recordings of real tools, sped up where marked.</span>
              <span className={styles.credit}>
                {workflowDemoMusic.credit} Licensed under{" "}
                <a href={workflowDemoMusic.licenceUrl} rel="license">
                  {workflowDemoMusic.licence}
                </a>
                .
              </span>
            </figcaption>
          </figure>
        </section>

        <section
          className={`${styles.chapters} section-shell`}
          aria-labelledby="chapters-title"
        >
          <h2 id="chapters-title">
            What the film <em>shows.</em>
          </h2>
          <ol className={styles.chapterList}>
            {workflowDemoChapters.map((chapter, index) => (
              <li key={chapter.title}>
                <span className={styles.number} aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{chapter.title}</h3>
                  <p>{chapter.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section
          className={`${styles.next} section-shell`}
          aria-labelledby="next-title"
        >
          <h2 id="next-title">
            Want this for <em>your work?</em>
          </h2>
          <div className={styles.nextBody}>
            <p>
              Tell us which documents you write again and again, and the tools
              you use. We will say what we would build.
            </p>
            <Link href={contactHref} className="button">
              Discuss your project <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
