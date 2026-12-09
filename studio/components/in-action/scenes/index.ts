// The scenes' parts the shell needs, by the id in lib/in-action (scenes). A scene's presses are in the
// page from the start (they are small, and the HTML names them); its 3D, with three.js, is fetched only
// when the visitor nears the scene (engine.ts calls load).
import type { ComponentType } from "react";
import type { OverlayProps, WorldModule } from "../types";
import { CalcOverlay } from "./calc/overlay";
import { DrawingOverlay } from "./drawing/overlay";
import { EmailOverlay } from "./email/overlay";
import { InvoiceOverlay } from "./invoice/overlay";
import { LabOverlay } from "./lab/overlay";
import { LayoutOverlay } from "./layout/overlay";
import { ReaiOverlay } from "./reai/overlay";
import { PlayableOverlay } from "./playable/overlay";
import { ReportOverlay } from "./report/overlay";
import { WebsiteOverlay } from "./website/overlay";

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
  layout: { load: () => import("./layout/world") as Promise<WorldModule>, Overlay: LayoutOverlay },
  calc: { load: () => import("./calc/world") as Promise<WorldModule>, Overlay: CalcOverlay },
  lab: { load: () => import("./lab/world") as Promise<WorldModule>, Overlay: LabOverlay },
  reai: { load: () => import("./reai/world") as Promise<WorldModule>, Overlay: ReaiOverlay },
  report: { load: () => import("./report/world") as Promise<WorldModule>, Overlay: ReportOverlay },
  website: { load: () => import("./website/world") as Promise<WorldModule>, Overlay: WebsiteOverlay },
  playable: { load: () => import("./playable/world") as Promise<WorldModule>, Overlay: PlayableOverlay },
};
