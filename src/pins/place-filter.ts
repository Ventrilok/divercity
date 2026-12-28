import type { Pin } from "../data/pin-row";
import type { LakeNames } from "../lib/lake-name";

export type PlaceSite = { id: string; lakeId: string | null; name: string };
export type PlaceLake = { id: string; name: string; names: LakeNames };
/** `""` is « all ». */
export type Place = { lakeId: string; siteId: string };

/** The lake list's choice for the sites without a water body: no lake id holds an underscore (lakes_id_format). */
export const NO_LAKE = "_none";

const lakeOf = (site: PlaceSite) => site.lakeId ?? NO_LAKE;

const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

export const byPlaceName = (a: { name: string }, b: { name: string }) =>
  collator.compare(a.name, b.name);

/** The sites of the lake by name, or those without one (NO_LAKE); every site when no lake is chosen (`""`). */
export function sitesOfLake(sites: readonly PlaceSite[], lakeId: string): PlaceSite[] {
  return sites.filter((site) => !lakeId || lakeOf(site) === lakeId).sort(byPlaceName);
}

/** The site the address names, with its lake; all of them with none, an unknown one, or before the sites are read. */
export function linkedPlace(sites: readonly PlaceSite[], siteId: string | null): Place {
  const site = sites.find(({ id }) => id === siteId);
  return site ? { lakeId: lakeOf(site), siteId: site.id } : { lakeId: "", siteId: "" };
}

/** The sites and lakes that hold one of these pins. The chosen ones stay, so that a list always shows its choice. */
export function placesOfPins(
  pins: readonly Pin[],
  sites: readonly PlaceSite[],
  lakes: readonly PlaceLake[],
  chosen: Place,
): { sites: PlaceSite[]; lakes: PlaceLake[] } {
  const held = new Set(pins.map((pin) => pin.siteId));
  const kept = sites.filter(({ id }) => held.has(id) || id === chosen.siteId);
  const lakeIds = new Set([chosen.lakeId, ...kept.map(lakeOf)]);
  return { sites: kept, lakes: lakes.filter(({ id }) => lakeIds.has(id)) };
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
