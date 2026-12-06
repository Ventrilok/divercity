import type { Wgs84 } from "../lib/coords";
import type { MapMarker } from "./MapMarkers";

/** An activated marker is a point of the measure while measuring, and opens its sheet otherwise. */
export function useMarkerSelect(
  markers: readonly MapMarker[],
  measure: { active: boolean; add: (point: Wgs84) => void },
  onMarkerSelect: (id: string) => void,
) {
  return (id: string) => {
    const marker = markers.find((candidate) => candidate.id === id);
    if (measure.active && marker) measure.add(marker.point);
    else onMarkerSelect(id);
  };
}
