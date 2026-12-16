import type { Pin } from "../data/pin-row";

export type PlaceSite = { id: string; lakeId: string | null; name: string };
export type PlaceLake = { id: string; name: string };

/** The lake list's choice for the sites off every lake: no lake id holds an underscore (lakes_id_format). */
export const NO_LAKE = "_none";

const lakeOf = (site: PlaceSite) => site.lakeId ?? NO_LAKE;

const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

export const byPlaceName = (a: { name: string }, b: { name: string }) =>
  collator.compare(a.name, b.name);

/** The sites of the lake by name, or those off every lake (NO_LAKE); every site when no lake is chosen (`""`). */
export function sitesOfLake(sites: readonly PlaceSite[], lakeId: string): PlaceSite[] {
  return sites.filter((site) => !lakeId || lakeOf(site) === lakeId).sort(byPlaceName);
}

/** `""` means « all »: a pin belongs to the lake of its site. */
export function filterByPlace(
  pins: readonly Pin[],
  sites: readonly PlaceSite[],
  lakeId: string,
  siteId: string,
): Pin[] {
  const lakeOfSite = new Map(sites.map((site) => [site.id, lakeOf(site)]));
  return pins.filter(
    (pin) =>
      (!siteId || pin.siteId === siteId) && (!lakeId || lakeOfSite.get(pin.siteId) === lakeId),
  );
}
