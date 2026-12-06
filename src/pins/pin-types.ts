import type { PinType } from "../data/pin-row";
import { fr } from "../i18n/fr";
import type { PinIcon } from "../lib/pin-look";

/** In display order. */
export const PIN_TYPES: readonly PinType[] = [
  "wreck",
  "structure",
  "relief",
  "fauna_flora",
  "landmark",
  "hazard",
  "other",
];

export const PIN_COLORS: Record<PinType, string> = {
  wreck: "#6B4E9B",
  structure: "#1F2937",
  relief: "#8B5E34",
  fauna_flora: "#2E7D4F",
  landmark: "#C9A227",
  hazard: "#C0392B",
  other: "#9CA3AF",
};

export const PIN_ICONS: Record<PinType, PinIcon> = {
  wreck: "anchor",
  structure: "cube",
  relief: "peak",
  fauna_flora: "fish",
  landmark: "flag",
  hazard: "warning",
  other: "dot",
};

export const PIN_TYPE_LABELS: Record<PinType, string> = fr.pinTypes;
