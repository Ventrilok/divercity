import type { MapMouseEvent } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";

type Actions = {
  placing: boolean;
  measure: { active: boolean; add: (point: Wgs84) => void };
  readAt: (point: Wgs84, fromTap: boolean) => void;
};

/** A tap on the map measures or reads the depth; while a pin is placed it does nothing: the map is slid instead. */
export function useMapClick({ placing, measure, readAt }: Actions) {
  return (event: MapMouseEvent) => {
    if (placing) return;
    const point = { lat: event.lngLat.lat, lon: event.lngLat.lng };
    if (measure.active) measure.add(point);
    else readAt(point, true);
  };
}
