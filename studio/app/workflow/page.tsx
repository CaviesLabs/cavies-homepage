// /workflow: the list of workflow demo films, one card per entry in lib/workflow-demo.ts. Each card
// links to its film's page. Indexable and in the sitemap since slice 4 of the revamp (Meow's 4a of
// 10 Dec 2026); /business-systems and /work link it and each film (lib/workflow-demo.ts).
import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { pageMetadata } from "@/lib/seo";
import { darkReady } from "@/lib/theme";
import {
  workflowFilmLength,
  workflowFilmSpokenLength,
  workflowFilmPath,
  workflowFilms,
  workflowIndexPath,
} from "@/lib/workflow-demo";
import styles from "./list.module.css";

// The list's link preview shows the first card's film (office), not the site's default card.
const previewFilm = workflowFilms[0];

export const viewport = darkReady;
export const metadata = pageMetadata({
  title: "One job, start to finish: the films",
  description:
    "Short films of sample jobs in different fields. Each goes from the first entry to a draft email that a person reviews, signs and sends.",
  path: workflowIndexPath,
  image: {
    url: previewFilm.socialImage,
    width: previewFilm.width,
    height: previewFilm.height,
    alt: previewFilm.socialAlt,
  },
});

export default function WorkflowListPage() {
  return (
    <>
      <Navigation />
      <main id="main">
        <section
          className={`${styles.hero} section-shell`}
          aria-labelledby="workflow-title"
        >
          <span className="eyebrow">SHORT FILMS</span>
          <h1 id="workflow-title">
            One job, <em>start to finish.</em>
          </h1>
          <p className={styles.lead}>
            Each film follows one sample job, from the first entry to a draft
            email that a person reviews, signs and sends.
          </p>
        </section>

        <section
          className={`${styles.films} section-shell`}
          aria-labelledby="films-title"
        >
          <h2 id="films-title" className="visually-hidden">
            The films
          </h2>
          <ul className={styles.grid}>
            {workflowFilms.map((film) => (
              <li key={film.slug}>
                <Link href={workflowFilmPath(film)} className={styles.card}>
                  <div className={styles.stage}>
                    <Image
                      src={film.poster}
                      alt=""
                      width={film.width}
                      height={film.height}
                      sizes="(max-width: 700px) calc(100vw - 72px), (max-width: 1680px) calc(45.7vw - 60px), 710px"
                      className={styles.poster}
                    />
                  </div>
                  <div className={styles.body}>
                    <div className={styles.meta}>
                      <h3 className={styles.field}>{film.field}</h3>
                      <span className={styles.length}>
                        <span className="visually-hidden">
                          Length {workflowFilmSpokenLength(film)}
                        </span>
                        <span aria-hidden="true">{workflowFilmLength(film)}</span>
                      </span>
                    </div>
                    <p className={styles.summary}>{film.summary}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
