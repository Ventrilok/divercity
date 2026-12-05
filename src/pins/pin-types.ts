import type { PinType } from "../data/pin-row";
import { fr } from "../i18n/fr";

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
  wreck: "#b5651d",
  structure: "#5f6b7a",
  relief: "#8d6e63",
  fauna_flora: "#2e7d32",
  landmark: "#7b1fa2",
  hazard: "#d32f2f",
  other: "#0b2545",
};

export const PIN_TYPE_LABELS: Record<PinType, string> = fr.pinTypes;
