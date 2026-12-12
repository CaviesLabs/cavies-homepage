import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { contactHref } from "@/lib/contact";
import { pageMetadata } from "@/lib/seo";
import {
  type WorkflowFilm,
  workflowDemoMusic,
  workflowFilmPath,
  workflowIndexPath,
} from "@/lib/workflow-demo";
import styles from "./page.module.css";

// One film's page, at /workflow/<slug> (app/workflow/[film]). Indexable and in the sitemap since slice 4
// of the revamp (Meow's 4a of 10 Dec 2026), linked from /business-systems, /work, /workflow and the In
// action page. Its own title, description and picture (docs/seo.md).
export function workflowFilmMetadata(film: WorkflowFilm): Metadata {
  return pageMetadata({
    title: film.title,
    description: film.description,
    path: workflowFilmPath(film),
    image: {
      url: film.socialImage,
      width: film.width,
      height: film.height,
      alt: film.socialAlt,
    },
  });
}

export function WorkflowFilmPage({ film }: { film: WorkflowFilm }) {
  return (
    <>
      <Navigation />
      <main id="main">
        <section
          className={`${styles.hero} section-shell`}
          aria-labelledby="workflow-title"
        >
          <Link href={workflowIndexPath} className={styles.back}>
            <ArrowLeft size={16} aria-hidden="true" /> All films
          </Link>
          <span className="eyebrow">A SHORT FILM</span>
          <h1 id="workflow-title">
            One job, <em>start to finish.</em>
          </h1>
          <p className={styles.lead}>{film.lead}</p>
          <div className={`case-sidebar ${styles.proves}`}>
            <div className="case-proves">
              <span>PROVES</span>
              <p>{film.proves}</p>
            </div>
          </div>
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
                poster={film.poster}
                width={film.width}
                height={film.height}
                aria-label={film.label}
                aria-describedby="film-caption"
              >
                <source src={film.src} type="video/mp4" />
                <a href={film.src}>Download the film (MP4)</a>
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
            {film.chapters.map((chapter, index) => (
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
