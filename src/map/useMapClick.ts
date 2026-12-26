import type { MapMouseEvent } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";

type Actions = {
  placing: boolean;
  measure: { active: boolean; add: (point: Wgs84) => void };
  readAt: (point: Wgs84, fromTap: boolean) => void;
  onMapTap: () => void;
  /** Brings the point under the mark at the centre of the map. */
  panTo: (point: Wgs84) => void;
};

/**
 * While a point follows the map, a tap brings the tapped point under the mark, and does nothing else. Otherwise it
 * tells the owner (a pin may be deselected) unless a measure is on, then measures or reads the depth.
 */
export function useMapClick({ placing, measure, readAt, onMapTap, panTo }: Actions) {
  return (event: MapMouseEvent) => {
    const point = { lat: event.lngLat.lat, lon: event.lngLat.lng };
    if (placing) {
      panTo(point);
      return;
    }
    // Measuring keeps the open sheet: the tap only adds a point.
    if (!measure.active) onMapTap();
    if (measure.active) measure.add(point);
    // A measure marks its own points: its tap only gives the depth.
    readAt(point, !measure.active);
  };
}
