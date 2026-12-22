import { useState } from "react";
import type { Site } from "../data/site-row";
import type { Bounds } from "../lib/bounds";
import type { Wgs84 } from "../lib/coords";
import { boundsAround } from "../lib/geodesy";
import { SITE_RADIUS_M } from "../lib/nearest-sites";
import { unlessServed } from "../lib/unless-served";
import { NEAR_FROM_ZOOM } from "../map/site";
import type { MapFocus } from "../map/useMapFocus";
import type { PinsBoard } from "../pins/usePinsPanel";
import type { SitePanel } from "../sites/useSitePanel";

/** The pin that showed when « Un site » was chosen, for « Annuler »: its whole sheet if `open`, else its short card. */
type Before = { pinId: string; open: boolean };

const centreOf = ({ west, south, east, north }: Bounds): Wgs84 => ({
  lat: (south + north) / 2,
  lon: (west + east) / 2,
});

/**
 * Around a site's sheet and form, as around a pin's: the map comes to a site found or chosen from afar, and « Annuler » on a new site
 * brings back the pin that showed before.
 */
export function useSiteView(board: PinsBoard, panel: SitePanel) {
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [before, setBefore] = useState<Before | null>(null);
  const [takeAddFocus, setAddFocus] = useState(false);
  const moveTo = (request: Omit<MapFocus, "key">) =>
    setFocus((current) => ({ ...request, key: (current?.key ?? 0) + 1 }));
  // A site's whole sheet shows: the next one chosen, a pin's or a site's, takes its place in the panel.
  const unfolded = panel.site !== null && panel.state.form === null && panel.state.open;
  const pinUnfolded = board.panel.sheet !== null && board.panel.open;
  // Zoomed out, the site's pins show only in the near view: the map comes close enough for them.
  const open = (site: Site, how: Pick<MapFocus, "fit" | "still">) => {
    board.deselect();
    panel.open(site.id, unfolded || pinUnfolded);
    moveTo({ point: site.entry, minZoom: NEAR_FROM_ZOOM, ...how });
  };

  return {
    focus,
    /** The map has moved to this `focus`: a request made since then stays. */
    clearFocus: () => setFocus((current) => unlessServed(current, focus)),
    unfolded,
    takeAddFocus,
    setAddFocus,
    /** Chosen on the map, which stays still in the near view. */
    choose: (site: Site) => open(site, { still: true }),
    /** Found in the search: the map shows the whole area its pins may lie in. */
    showAround: (site: Site) => open(site, { fit: boundsAround(site.entry, SITE_RADIUS_M) }),
    showExtent: (extent: Bounds) => moveTo({ point: centreOf(extent), extent }),
    add: () => {
      const pin = board.panel.sheet?.pin;
      setBefore(pin ? { pinId: pin.id, open: board.panel.open } : null);
      board.deselect();
      panel.startNew();
    },
    cancel: () => {
      const isNew = panel.state.form?.isNew;
      panel.cancel();
      if (!isNew) return;
      if (before) board.selectMarker(before.pinId, { open: before.open });
      // With no sheet behind the new site, the keyboard returns to « + Ajouter ».
      else if (!panel.site) setAddFocus(true);
    },
    // A typed entry: the entry takes it at once, so a save straight after has it, and the map jumps there.
    goTo: (point: Wgs84) => {
      panel.onFollow?.(point);
      moveTo({ point, instant: true });
    },
  };
}

export type SiteView = ReturnType<typeof useSiteView>;
