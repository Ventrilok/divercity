import { useEffect, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";

/** A request to centre the map on a point; each new request moves the map, even to the same point. */
export type MapFocus = { point: { lat: number; lon: number }; key: number };

export function useMapFocus(mapRef: RefObject<MapRef | null>, focus: MapFocus | null) {
  useEffect(() => {
    if (focus) mapRef.current?.easeTo({ center: [focus.point.lon, focus.point.lat] });
  }, [mapRef, focus]);
}
