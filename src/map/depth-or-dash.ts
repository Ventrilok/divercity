import { fr } from "../i18n/fr";
import { formatDepthM } from "../lib/format";

export function depthOrDash(depthM: number | null): string {
  return depthM === null ? fr.readout.noDepth : formatDepthM(depthM);
}
