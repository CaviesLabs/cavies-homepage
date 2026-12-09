"use client";

import { press } from "@/lib/in-action/report";
import type { OverlayProps } from "../../types";
import { OnePress } from "../one-press";
// Types only: the 3D (and three.js) loads apart from this file.
import type { ReportApi } from "./world";

export function ReportOverlay(props: OverlayProps<ReportApi>) {
  return <OnePress {...props} words={press} />;
}
