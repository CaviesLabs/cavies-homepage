// 02 Games: the room the lobby's second card opens into. Until 11 Dec 2026 /games was a temporary
// redirect to the home page's games section (docs/seo.md). Its centrepiece is one of the three demos of
// /playable-ads, played on the page: a still and a press first, nothing fetched before it. Then the
// studio's four games (Oddly Orderly first, with its own page), and playable ads as this department's
// service.
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { DemoPlayer } from "@/components/department/demo-player";
import { DepartmentPage, departmentStyles as styles, Rows, Section, Start, WorkFoot, WorkGrid } from "@/components/department/department-page";
import { capabilitiesTitle, departmentSeo, departmentWork, gamesCapabilities } from "@/lib/departments";
import { departmentPaths } from "@/lib/menu";
import { playableAdsPath, playableDemoCaption, playableDemos, quoteSectionId } from "@/lib/playable-ads";
import { pageMetadata } from "@/lib/seo";
import { darkReady } from "@/lib/theme";

export const metadata = pageMetadata({ ...departmentSeo.games, path: departmentPaths.games });
export const viewport = darkReady;

const demo = playableDemos.find((d) => d.id === "lantern-burst")!;
/** The demo's own first screen, captured from the demo at the phone frame's shape (docs/portfolio-sources.md). */
const still = { src: "/games/lantern-burst-demo-still.webp", width: 704, height: 1486 };

export default function GamesPage() {
  return (
    <DepartmentPage
      id="games"
      second={{ href: "/games/oddly-orderly", label: "Oddly Orderly" }}
      show={
        <DemoPlayer demo={demo} still={still} caption={playableDemoCaption}>
          <Link prefetch={false} href={`${playableAdsPath}#demos`} className={styles.caseLink}>
            Try the demos <ArrowUpRight size={15} />
          </Link>
        </DemoPlayer>
      }
    >
      <Section id="does" title={capabilitiesTitle.before} accent={capabilitiesTitle.accent}>
        <Rows rows={gamesCapabilities} />
      </Section>
      <Section id="work" title="Games in " accent="development.">
        <WorkGrid slugs={departmentWork.games} pair />
        <WorkFoot id="games" />
      </Section>
      <section className={styles.section} aria-labelledby="playable-title">
        <div className={styles.band}>
          <div>
            <h2 id="playable-title">
              Playable ads, <em>made from your game.</em>
            </h2>
            <p>
              A playable ad is a short piece of your game that a person can play inside an ad. It ends on one button
              that opens your store page. We build them for mobile games.
            </p>
          </div>
          <Link prefetch={false} href={playableAdsPath} className={styles.button}>
            Playable ads <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>
      <Start title="Tell us about" accent="your game." links={[{ href: `${playableAdsPath}#${quoteSectionId}`, label: "Ask for a quote" }]} />
    </DepartmentPage>
  );
}
