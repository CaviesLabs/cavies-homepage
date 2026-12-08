// The scenes' parts the shell needs, by the id in lib/in-action (scenes). A scene's presses are in the
// page from the start (they are small, and the HTML names them); its 3D, with three.js, is fetched only
// when the visitor nears the scene (engine.ts calls load).
import type { ComponentType } from "react";
import type { OverlayProps, WorldModule } from "../types";
import { DrawingOverlay } from "./drawing/overlay";
import { EmailOverlay } from "./email/overlay";
import { InvoiceOverlay } from "./invoice/overlay";
import { ReaiOverlay } from "./reai/overlay";

export type SceneParts = {
  load: () => Promise<WorldModule>;
  // Each overlay knows its own scene's handle; the shell passes it as unknown.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Overlay: ComponentType<OverlayProps<any>>;
};

export const sceneParts: Record<string, SceneParts> = {
  email: { load: () => import("./email/world") as Promise<WorldModule>, Overlay: EmailOverlay },
  invoice: { load: () => import("./invoice/world") as Promise<WorldModule>, Overlay: InvoiceOverlay },
  drawing: { load: () => import("./drawing/world") as Promise<WorldModule>, Overlay: DrawingOverlay },
  reai: { load: () => import("./reai/world") as Promise<WorldModule>, Overlay: ReaiOverlay },
};
