"use client";

// The website scene's presses: Launch (the owner's one press), and at Out a link to the public page that
// says how the studio builds websites, under the small line.
import { createPortal } from "react-dom";
import { more, press } from "@/lib/in-action/website";
import styles from "../../stage.module.css";
import type { OverlayProps } from "../../types";
import { OnePress } from "../one-press";
// Types only: the 3D (and three.js) loads apart from this file.
import type { WebsiteApi } from "./world";

const OUT = 5;

export function WebsiteOverlay(props: OverlayProps<WebsiteApi>) {
  const { step, wordsSlot } = props;
  return (
    <>
      <OnePress {...props} words={press} />
      {step === OUT &&
        wordsSlot &&
        createPortal(
          <a href={more.href} className={styles.skip} data-more>
            {more.label}
          </a>,
          wordsSlot,
        )}
    </>
  );
}
