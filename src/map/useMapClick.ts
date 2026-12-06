import type { MapMouseEvent } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";

type Actions = {
  placing: boolean;
  placeAt: (point: Wgs84) => void;
  readAt: (point: Wgs84, fromTap: boolean) => void;
};

/** A tap on the map does the work of the current mode: place a pin or read the depth. */
export function useMapClick({ placing, placeAt, readAt }: Actions) {
  return (event: MapMouseEvent) => {
    const point = { lat: event.lngLat.lat, lon: event.lngLat.lng };
    if (placing) placeAt(point);
    else readAt(point, true);
  };
}
