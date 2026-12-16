/**
 * The deepest of a site's pins that have a depth, or `null`; of two at the same depth, the first. The pins are live
 * ones: a deleted pin is not in the list.
 */
export function deepestPin<P extends { siteId: string; depthM: number | null }>(
  pins: readonly P[],
  siteId: string,
): P | null {
  let deepest: P | null = null;
  for (const pin of pins) {
    if (pin.siteId !== siteId || pin.depthM === null) continue;
    const best = deepest?.depthM ?? null;
    if (best === null || pin.depthM > best) deepest = pin;
  }
  return deepest;
}
