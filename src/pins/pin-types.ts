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

/** The colour of each type, from the tokens, so it follows the theme. */
export const PIN_COLORS: Record<PinType, string> = {
  wreck: "var(--pin-epave)",
  structure: "var(--pin-structure)",
  relief: "var(--pin-relief)",
  fauna_flora: "var(--pin-faune)",
  landmark: "var(--pin-repere)",
  hazard: "var(--pin-danger)",
  other: "var(--pin-autre)",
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
