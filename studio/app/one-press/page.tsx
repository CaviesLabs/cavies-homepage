import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { OnePressFilm } from "@/components/one-press-film";
import { musicCredit, onePressPath, pieceSrc, stillSrc } from "@/lib/one-press";
import { pageMetadata } from "@/lib/seo";
import styles from "./page.module.css";

const title = "One press";
const description =
  "A short film you press through. You press, and the cavies do the rest.";

// Not public yet: noindex, not in the sitemap, linked from no other page (Meow's call once it is accepted).
export const metadata: Metadata = {
  ...pageMetadata({ title, description, path: onePressPath }),
  robots: { index: false, follow: false },
};

// Without JavaScript: the film in its three parts with the browser's own controls, and the enquiry link.
const noScript = `.${styles.live}{display:none}`;

export default function OnePressPage() {
  return (
    <>
      <Navigation />
      <main id="main">
        <section className={`${styles.hero} section-shell`} aria-labelledby="one-press-title">
          <span className="eyebrow">A SHORT FILM</span>
          <h1 id="one-press-title">
            You press. <em>The cavies do the rest.</em>
          </h1>
        </section>

        <section className={`${styles.film} section-shell`} aria-label="The film">
          <div className={styles.live}>
            <OnePressFilm />
          </div>
          <noscript>
            <style>{noScript}</style>
            <div className={styles.fallback}>
              {[0, 1, 2].map((piece) => (
                <video
                  key={piece}
                  controls
                  playsInline
                  preload="none"
                  poster={stillSrc("wide", (["start", "hold-1", "hold-2"] as const)[piece])}
                >
                  <source media="(max-width: 760px)" src={pieceSrc("square", piece)} type="video/mp4" />
                  <source src={pieceSrc("wide", piece)} type="video/mp4" />
                </video>
              ))}
              <a href="/contact" className="button">
                Get your time back now
              </a>
            </div>
          </noscript>

          <div className={styles.notes}>
            <p>
              Music: &ldquo;{musicCredit.title}&rdquo; by {musicCredit.artist}, licensed under{" "}
              <a href={musicCredit.licenseUrl} rel="license noopener" target="_blank">
                {musicCredit.license}
              </a>
              , edited. Source:{" "}
              <a href={musicCredit.sourceUrl} rel="noopener" target="_blank">
                {musicCredit.source}
              </a>
              .
            </p>
            <p>The firm in the film is made up.</p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
