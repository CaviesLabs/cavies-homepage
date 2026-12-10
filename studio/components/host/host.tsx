// The host: the site's small guinea pig, an ink line drawn in hand-typed SVG (components/host/poses.ts,
// generated; see docs/PROVENANCE.md). It turns up at the edges of things and is never the subject of a page.
// It is decoration only: hidden from screen readers, no focus stop, no pointer events, and it never covers
// words or a press. Rendered on the server, so a page carries only the poses it uses; HostMotion adds the
// motion. Where a placement does not fit at a size, its CSS leaves the host out at that size.
import { hostPoses, type HostPose } from "./poses";
import { HostMotion } from "./host-motion";
import styles from "./host.module.css";

export type HostPlace = "peek" | "point" | "sleep";

export function Host({ pose, place }: { pose: HostPose; place: HostPlace }) {
  return (
    <HostMotion className={`${styles.host} ${styles[place]}`}>
      <span className={styles.figure} dangerouslySetInnerHTML={{ __html: hostPoses[pose] }} />
    </HostMotion>
  );
}

// The footer's orb and the host that points at it: a box around the orb, so the host is placed from the orb
// whatever the footer's size. It changes nothing in the footer's own layout.
export const orbBox = styles.orbBox;
// The 404 page's button and the host asleep beside it, likewise.
export const actBox = styles.actBox;
