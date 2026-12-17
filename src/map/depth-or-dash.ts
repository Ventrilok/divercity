import { text } from "../i18n/text";
import { formatDepthM } from "../lib/format";

export function depthOrDash(depthM: number | null): string {
  return depthM === null ? text.readout.noDepth : formatDepthM(depthM);
}
