import Link from "next/link";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { Host, actBox } from "@/components/host/host";
export default function NotFound() {
  return (
    <>
      <Navigation />
      <main id="main" className="not-found section-shell">
        <span className="eyebrow">404 / A WRONG TURN</span>
        <h1>
          Nothing here.
          <br />
          <em>Plenty to explore.</em>
        </h1>
        <p>Let’s get you back to the work.</p>
        <span className={actBox}>
          <Link href="/work" className="button">
            Explore our work ↗
          </Link>
          <Host pose="sleep" place="sleep" />
        </span>
      </main>
      <Footer />
    </>
  );
}
