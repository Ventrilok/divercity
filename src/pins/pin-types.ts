import type { PinType } from "../data/pin-row";
import type { PinIcon } from "../lib/pin-look";

/** In display order. */
export const PIN_TYPES: readonly PinType[] = [
  "wreck",
  "structure",
  "statue",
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
  statue: "var(--pin-statue)",
  relief: "var(--pin-relief)",
  fauna_flora: "var(--pin-faune)",
  landmark: "var(--pin-repere)",
  hazard: "var(--pin-danger)",
  other: "var(--pin-autre)",
};

export const PIN_ICONS: Record<PinType, PinIcon> = {
  wreck: "anchor",
  structure: "cube",
  statue: "bust",
  relief: "peak",
  fauna_flora: "fish",
  landmark: "flag",
  hazard: "warning",
  other: "dot",
};
