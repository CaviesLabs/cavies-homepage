"use client";

// Scene "An email becomes a job": the visitor's press, Confirm, riding on the card of the proposed job.
import { press } from "@/lib/in-action/email";
import type { OverlayProps } from "../../types";
import { OnePress } from "../one-press";
// Types only: the 3D (and three.js) loads apart from this file.
import type { EmailApi } from "./world";

export function EmailOverlay(props: OverlayProps<EmailApi>) {
  return <OnePress {...props} words={press} />;
}
