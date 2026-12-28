const DEPTH = /^\d+(?:[.,]\d+)?$/;
// The database's limits. It rounds to the tenth before it checks them, so 0.06 or 400.04 is refused here.
const MIN_M = 0.1;
const MAX_M = 400;

/** A depth typed in metres, with a comma or a point: `null` when nothing is typed. */
export function parseDepthM(text: string): number | null | "invalid" {
  const typed = text.trim();
  if (typed === "") return null;
  const depthM = DEPTH.test(typed) ? Number(typed.replace(",", ".")) : Number.NaN;
  return depthM >= MIN_M && depthM <= MAX_M ? depthM : "invalid";
}
