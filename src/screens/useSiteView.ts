import { useState } from "react";
import type { Pin } from "../data/pin-row";
import type { Site } from "../data/site-row";
import type { Bounds } from "../lib/bounds";
import type { Wgs84 } from "../lib/coords";
import { NEAR_FROM_ZOOM } from "../map/site";
import type { MapFocus } from "../map/useMapFocus";
import type { PinsBoard } from "../pins/usePinsPanel";
import type { SitePanel } from "../sites/useSitePanel";

/** What showed when « Un site » was chosen, for « Annuler »: a pin's sheet, and the fold of a site's. */
type Before = { pin: Pin | null; folded: boolean };

const centreOf = ({ west, south, east, north }: Bounds): Wgs84 => ({
  lat: (south + north) / 2,
  lon: (west + east) / 2,
});

/**
 * Around a site's sheet and form, as around a pin's: the map comes to the chosen site, the panel folds or unfolds as
 * for a pin, and « Annuler » on a new site brings back the sheet that showed before.
 */
export function useSiteView(board: PinsBoard, panel: SitePanel) {
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [folded, setFolded] = useState(false);
  const [before, setBefore] = useState<Before>({ pin: null, folded: false });
  const [takeAddFocus, setAddFocus] = useState(false);
  const moveTo = (point: Wgs84, instant: boolean, minZoom?: number) =>
    setFocus((current) => ({ point, key: (current?.key ?? 0) + 1, instant, minZoom }));
  // Unfolded on a sheet, a pin's or a site's, the panel shows the new one; otherwise it folds, as for a pin.
  const sheetUnfolded =
    (board.panel.open && board.panel.sheet !== null) ||
    (panel.site !== null && panel.state.form === null && !folded);

  return {
    focus,
    clearFocus: () => setFocus(null),
    folded,
    setFolded,
    takeAddFocus,
    setAddFocus,
    choose: (site: Site) => {
      board.deselect();
      panel.open(site.id);
      // Zoomed out, the site's pins show only in the near view: the map comes close enough for them.
      moveTo(site.entry, false, NEAR_FROM_ZOOM);
      setFolded(!sheetUnfolded);
    },
    fit: (fit: Bounds) =>
      setFocus((current) => ({ point: centreOf(fit), key: (current?.key ?? 0) + 1, fit })),
    add: () => {
      setBefore({ pin: board.panel.sheet?.pin ?? null, folded });
      board.deselect();
      panel.startNew();
      setFolded(false);
    },
    edit: () => {
      panel.edit();
      setFolded(false);
    },
    cancel: () => {
      const isNew = panel.state.form?.isNew;
      panel.cancel();
      if (!isNew) return;
      setFolded(before.folded);
      if (before.pin) board.selectPin(before.pin);
      // With no sheet behind the new site, the keyboard returns to « + Ajouter ».
      else if (!panel.site) setAddFocus(true);
    },
    // A typed entry: the entry takes it at once, so a save straight after has it, and the map jumps there.
    goTo: (point: Wgs84) => {
      panel.onFollow?.(point);
      moveTo(point, true);
    },
  };
}

export type SiteView = ReturnType<typeof useSiteView>;
