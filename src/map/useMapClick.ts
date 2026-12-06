import type { MapMouseEvent } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";

type Actions = {
  placing: boolean;
  measure: { active: boolean; add: (point: Wgs84) => void };
  readAt: (point: Wgs84, fromTap: boolean) => void;
  onMapTap: () => void;
};

/** A tap on the map tells the owner (a pin may be deselected) unless a measure is on, then measures or reads the depth; while a pin is placed it does nothing: the map is slid instead. */
export function useMapClick({ placing, measure, readAt, onMapTap }: Actions) {
  return (event: MapMouseEvent) => {
    if (placing) return;
    // Measuring keeps the open sheet: the tap only adds a point.
    if (!measure.active) onMapTap();
    const point = { lat: event.lngLat.lat, lon: event.lngLat.lng };
    if (measure.active) measure.add(point);
    else readAt(point, true);
  };
}
