"use client";

// Scene "The invoice is ready when it is due": the visitor's press, Send, riding on the draft email.
import { press } from "@/lib/in-action/invoice";
import type { OverlayProps } from "../../types";
import { OnePress } from "../one-press";
// Types only: the 3D (and three.js) loads apart from this file.
import type { InvoiceApi } from "./world";

export function InvoiceOverlay(props: OverlayProps<InvoiceApi>) {
  return <OnePress {...props} words={press} />;
}
