import { text } from "../i18n/text";
import { formatDepthM } from "../lib/format";

/** A pin's depth, or that it has none. */
export function depthText({ depthM }: { depthM: number | null }): string {
  return depthM === null ? text.pins.noDepth : formatDepthM(depthM);
}
