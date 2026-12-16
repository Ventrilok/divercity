/** How many of the shown pins each site holds; a site with none shown is left out. */
export function pinCountsBySite(
  markers: readonly { siteId: string }[],
): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const { siteId } of markers) counts.set(siteId, (counts.get(siteId) ?? 0) + 1);
  return counts;
}
