"use client";

// Scene "Customers get an answer at midnight": the visitor's press, Take the handover, riding on the
// handover card.
import { press } from "@/lib/in-action/reai";
import type { OverlayProps } from "../../types";
import { OnePress } from "../one-press";
// Types only: the 3D (and three.js) loads apart from this file.
import type { ReaiApi } from "./world";

export function ReaiOverlay(props: OverlayProps<ReaiApi>) {
  return <OnePress {...props} words={press} />;
}
