import { text } from "../i18n/text";
import { formatApproxDepthM, formatDepthM } from "../lib/format";

type Depth = { depthM: number | null; depthSource: string | null };

/** A depth read from the map is an estimate and says so; a measured one does not. */
export function depthText({ depthM, depthSource }: Depth): string {
  if (depthM === null) return text.pins.noDepth;
  return depthSource === "model" ? formatApproxDepthM(depthM) : formatDepthM(depthM);
}
