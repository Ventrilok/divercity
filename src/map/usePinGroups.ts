import { useMemo, useState, type RefObject } from "react";
import type { MapRef, ViewStateChangeEvent } from "react-map-gl/maplibre";
import { groupByScreen } from "../lib/pin-groups";
import type { MapMarker } from "./MapMarkers";
import { MIN_ZOOM, NAMES_FROM_ZOOM, NEAR_FROM_ZOOM } from "./site";
import { pinCountsBySite } from "./site-counts";
import { useZoomAtLeast } from "./useZoomAtLeast";

/**
 * Pins closer on screen than the width of a group's button (`.pin-group`, 44 px) are grouped: with the
 * width of a drop, neighbouring discs covered each other.
 */
export const GROUP_RADIUS_PX = 44;

/** Sites closer than this share one label in the far view: at 100 px, names still covered each other. */
export const SITE_GROUP_RADIUS_PX = 150;

/** The map zoomed out: how many shown pins each site holds, and the zoom its sites group at. */
export type FarView = { counts: ReadonlyMap<string, number>; zoom: number };

/**
 * The pins as the map shows them at its zoom. In the far view they fold into their site's label as a count, except
 * the chosen one, or the one being edited; in the near view those that would overlap are grouped, once a zoom ends
 * rather than on each of its frames; closer still, every pin is named. The map starts at `startZoom`, held within its
 * own bounds.
 */
export function usePinGroups(
  mapRef: RefObject<MapRef | null>,
  markers: readonly MapMarker[],
  startZoom: number,
) {
  const near = useZoomAtLeast(mapRef, NEAR_FROM_ZOOM, startZoom);
  const namesShown = useZoomAtLeast(mapRef, NAMES_FROM_ZOOM, startZoom);
  const [zoom, setZoom] = useState(Math.max(MIN_ZOOM, startZoom));
  const grouped = useMemo(() => {
    const shown = near ? markers : markers.filter((marker) => marker.selected);
    return groupByScreen(shown, zoom, GROUP_RADIUS_PX);
  }, [markers, near, zoom]);
  const far: FarView | null = near ? null : { counts: pinCountsBySite(markers), zoom };
  return {
    ...grouped,
    far,
    namesShown,
    onZoomEnd: (event: ViewStateChangeEvent) => setZoom(event.viewState.zoom),
  };
}
