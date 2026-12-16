import type { Site } from "../data/site-row";
import type { Wgs84 } from "../lib/coords";
import { sitesInReach } from "../lib/nearest-sites";

export type SiteChoice = {
  /** The sites a pin at the point may go to: within 1 km, the nearest first. */
  inReach: Site[];
  /** The chosen site, read but more than 1 km away, as after the pin moved: the database would refuse it. */
  tooFar: Site | null;
  /** The chosen site is not among those read (not read yet, or created since): the database decides. */
  unlisted: boolean;
  /** Why the field keeps the form from being sent: no site within 1 km to choose, or the chosen one too far. */
  problem: "none" | "too-far" | null;
};

/** What the pin form's site field offers for the chosen site (`null` while none is) and the pin's point. */
export function siteChoice(site: string | null, sites: readonly Site[], point: Wgs84): SiteChoice {
  const inReach = sitesInReach(sites, point);
  const chosen = sites.find(({ id }) => id === site) ?? null;
  const tooFar = chosen && !inReach.includes(chosen) ? chosen : null;
  const none = site === null && inReach.length === 0;
  return {
    inReach,
    tooFar,
    unlisted: site !== null && chosen === null,
    problem: none ? "none" : tooFar ? "too-far" : null,
  };
}
