// The lobby, the home page (/): the site's menu, the top (the headline, one sentence, Send what you have, and
// the ways to start) with the directory under it (which department),
// the three department cards that stack as the page scrolls, the work reel (a short cut), the plans, the questions, and
// the footer with "Let's talk". Everything is rendered on the server; the scripts only add motion. The
// words and the cut are in lib/lobby.ts.
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Footer } from "@/components/footer";
import { HomeQuestions } from "@/components/home-questions";
import { Navigation } from "@/components/navigation";
import { Pricing } from "@/components/pricing";
import { departments, kicker, lead, lobbyReel, planStills, statement, waysToStart, type Department } from "@/lib/lobby";
import { pictureAt, srcSetOf } from "@/lib/pictures";
import { CardStack } from "./card-stack";
import { LiveWindow } from "./live-window";
import { Reel } from "./reel";
import styles from "./lobby.module.css";

const Statement = () => {
  const [first, second] = statement.split(". ");
  return (
    <>
      {first}. <em>{second}</em>
    </>
  );
};

export function LobbyPage() {
  return (
    <div className={styles.page}>
      <Navigation />
      <main id="main">
        <section className={styles.directory} aria-labelledby="lobby-title">
          {/* The top, straight to the point (Meow, 12 Dec 2026): what we do and for whom, one button, and the
              ways to start beside it on a wide screen, under it on a phone. Then the three departments. */}
          <div className={styles.intro}>
            <div className={styles.lead}>
              <p className={styles.kicker}>{kicker}</p>
              <h1 id="lobby-title" className={styles.headline}>
                <span className={styles.riseMask}>
                  <span className={styles.rise}>
                    <Statement />
                  </span>
                </span>
              </h1>
              <p className={styles.leadLine}>{lead}</p>
              <div className={styles.actions}>
                <Link prefetch={false} href="/contact" className={`button ${styles.send}`}>
                  Send what you have <ArrowUpRight size={18} />
                </Link>
                <Link prefetch={false} href="/work" className={styles.seeWork}>
                  See the work <ArrowUpRight size={15} />
                </Link>
              </div>
            </div>
            <div className={styles.ways}>
              <div className={styles.waysTop}>
                <h2 className={styles.waysTitle}>Ways to start</h2>
                <p className={styles.waysLabel}>smallest first</p>
              </div>
              <ol className={styles.waysList}>
                {waysToStart.map((w) => (
                  <li key={w.name} className={styles.way}>
                    <span className={styles.wayName}>{w.name}</span>
                    <span className={styles.wayValue}>{w.value}</span>
                    <span className={styles.wayLine}>{w.line}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <p className={styles.pick} aria-hidden="true">
            Pick a department <ArrowDownRight size={16} />
          </p>
          <ol aria-label="Departments" className={styles.rows} style={{ "--chars": Math.max(...departments.map((d) => d.name.length)) } as React.CSSProperties}>
            {departments.map((d, k) => (
              <li key={d.id} className={styles.rowItem} style={{ "--k": k } as React.CSSProperties}>
                <DirectoryRow d={d} />
              </li>
            ))}
          </ol>
        </section>

        <CardStack>
          {departments.map((d, k) => (
            <DepartmentCard key={d.id} d={d} k={k} />
          ))}
        </CardStack>

        <Reel projects={lobbyReel} />

        <div className={styles.plans}>
          <Pricing />
        </div>

        <div className={styles.questions}>
          <HomeQuestions />
        </div>
      </main>
      <Footer />
    </div>
  );
}

function DirectoryRow({ d }: { d: Department }) {
  // a window, not a portfolio screenshot: its picture fills it (the cards and the reel keep theirs whole)
  const pic = d.pictures[0];
  return (
    <a href={`#${d.id}`} className={styles.row} data-dept={d.id}>
      <span className={styles.flood} aria-hidden="true" />
      <span className={styles.rowNum}>{d.number}</span>
      <span className={styles.rowName}>
        <span className={styles.riseMask}>
          <span className={styles.rise}>{d.name}</span>
        </span>
      </span>
      <span className={styles.rowArrow} aria-hidden="true">
        <ArrowDownRight strokeWidth={1.4} />
      </span>
      <span className={styles.rowLine}>{d.line}</span>
      <span className={styles.rowWindow} aria-hidden="true" data-dept={d.id}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={styles.windowPicture}
          src={pictureAt(pic.src, 1080)}
          srcSet={srcSetOf(pic.src)}
          sizes="(max-width: 700px) 92vw, 60vw"
          width={pic.width}
          height={pic.height}
          alt=""
          decoding="async"
        />
        {d.id === "consulting" && <span className={styles.windowTag}>From the In action page</span>}
      </span>
    </a>
  );
}

function DepartmentCard({ d, k }: { d: Department; k: number }) {
  // The card's id is on a mark in the page's flow just before it, not on the card: the card is sticky, and a
  // browser scrolls to a sticky box where it is drawn at that moment (from the reel, the bunched stack).
  // The mark's scroll margin brings the card to the place where it sticks.
  return (
    <>
      <div id={d.id} className={styles.cardAnchor} style={{ "--k": k } as React.CSSProperties} />
      <article className={styles.card} data-tone={d.id} data-card="" style={{ "--k": k } as React.CSSProperties}>
        <div className={styles.cardBody}>
          <div className={styles.cardText}>
            <p className={styles.cardNum}>
              <span>{d.number}</span> Department
            </p>
            <h2 className={styles.cardName}>{d.name}</h2>
            <p className={styles.cardLine}>{d.line}</p>
            <ul className={styles.things}>
              {d.things.map((t) =>
                typeof t === "string" ? (
                  <li key={t}>{t}</li>
                ) : (
                  <li key={t.label}>
                    <Link prefetch={false} href={t.href} className={styles.thingLink}>
                      {t.label} <ArrowUpRight size={15} />
                    </Link>
                  </li>
                ),
              )}
            </ul>
            <div className={styles.cardLinks}>
              <Link prefetch={false} href={d.enter} className={styles.enter}>
                Enter the department <ArrowUpRight size={17} />
              </Link>
              {d.second &&
                (d.second.href.startsWith("#") ? (
                  <a href={d.second.href} className={styles.showpiece}>
                    {d.second.label} <ArrowDownRight size={16} />
                  </a>
                ) : (
                  <Link prefetch={false} href={d.second.href} className={styles.showpiece}>
                    {d.second.label} <ArrowUpRight size={16} />
                  </Link>
                ))}
            </div>
          </div>
          <div className={styles.cardWindow}>
            {d.id === "consulting" ? (
              <LiveWindow still={planStills.wide} phoneStill={planStills.phone} />
            ) : (
              <Link prefetch={false} href={d.enter} className={styles.stillPane} tabIndex={-1} aria-hidden="true">
                {d.pictures.slice(0, 2).map((pic, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={pic.src}
                    src={pictureAt(pic.src, 1080)}
                    srcSet={srcSetOf(pic.src)}
                    sizes="(max-width: 700px) 92vw, 50vw"
                    width={pic.width}
                    height={pic.height}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    data-second={i > 0 ? "" : undefined}
                  />
                ))}
              </Link>
            )}
          </div>
        </div>
        <span className={styles.cardShade} aria-hidden="true" />
      </article>
    </>
  );
}
