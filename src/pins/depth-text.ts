import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { formatApproxDepthM, formatDepthM } from "../lib/format";

/** A depth read from the map is an estimate and says so; a measured one does not. */
export function depthText(pin: Pin): string {
  if (pin.depthM === null) return fr.pins.noDepth;
  return pin.depthSource === "model" ? formatApproxDepthM(pin.depthM) : formatDepthM(pin.depthM);
}
