import { useMemo, useState } from "react";
import type { ViewStateChangeEvent } from "react-map-gl/maplibre";
import { groupByScreen } from "../lib/pin-groups";
import type { MapMarker } from "./MapMarkers";
import { MIN_ZOOM } from "./site";

/**
 * Pins closer on screen than the width of a group's button (`.pin-group`, 44 px) are grouped: with the
 * width of a drop, neighbouring discs covered each other.
 */
export const GROUP_RADIUS_PX = 44;

/**
 * The markers grouped for the zoom the map rests at: they regroup once a zoom ends, not on each of its frames. The
 * map starts at `startZoom`, held within its own bounds.
 */
export function usePinGroups(markers: readonly MapMarker[], startZoom: number) {
  const [zoom, setZoom] = useState(Math.max(MIN_ZOOM, startZoom));
  const grouped = useMemo(() => groupByScreen(markers, zoom, GROUP_RADIUS_PX), [markers, zoom]);
  return { ...grouped, onZoomEnd: (event: ViewStateChangeEvent) => setZoom(event.viewState.zoom) };
}
