"use client";

import { press } from "@/lib/in-action/website";
import type { OverlayProps } from "../../types";
import { OnePress } from "../one-press";
// Types only: the 3D (and three.js) loads apart from this file.
import type { WebsiteApi } from "./world";

export function WebsiteOverlay(props: OverlayProps<WebsiteApi>) {
  return <OnePress {...props} words={press} />;
}
