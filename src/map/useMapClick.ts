import type { MapMouseEvent } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";

type Actions = {
  placing: boolean;
  measure: { active: boolean; add: (point: Wgs84) => void };
  placeAt: (point: Wgs84) => void;
  readAt: (point: Wgs84, fromTap: boolean) => void;
};

/** A tap on the map does the work of the current mode: place a pin, measure, or read the depth. */
export function useMapClick({ placing, measure, placeAt, readAt }: Actions) {
  return (event: MapMouseEvent) => {
    const point = { lat: event.lngLat.lat, lon: event.lngLat.lng };
    if (placing) placeAt(point);
    else if (measure.active) measure.add(point);
    else readAt(point, true);
  };
}
