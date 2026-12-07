import { useEffect, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";

/** A request to centre the map on a point; each new request moves the map, even to the same point. */
export type MapFocus = { point: { lat: number; lon: number }; key: number };

/**
 * Moves the map to each request once the map is ready: a request made before the map opened, from another screen,
 * waits for it. `onFocused` tells the owner the request is done, so a later return to the map keeps its view.
 */
export function useMapFocus(
  mapRef: RefObject<MapRef | null>,
  focus: MapFocus | null,
  ready: boolean,
  onFocused: () => void,
) {
  useEffect(() => {
    if (!focus || !ready) return;
    mapRef.current?.easeTo({ center: [focus.point.lon, focus.point.lat] });
    onFocused();
    // onFocused only clears the request: a new one each render must not move the map again.
  }, [mapRef, focus, ready]);
}
