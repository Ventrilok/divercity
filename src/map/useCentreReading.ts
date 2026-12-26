import { useEffect, useEffectEvent, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";

/**
 * What follows the point under the mark: a pin, drawn as a pin whose tip is on the point, or a site's entry, drawn as
 * a ring. `onMove` gets the point at the start and after every move of the map. With `from`, the map first slides that
 * point under the mark, as a site's entry when it is moved.
 */
export type MapFollow = {
  mark: "pin" | "entry";
  onMove: (point: Wgs84) => void;
  from?: Wgs84;
  /** Where the point stood before the move, marked on the map while it follows. */
  origin?: Wgs84;
};

/** Gives the point under the map centre to `follow` while it is set; `ready` once the map has loaded. */
export function useCentreReading(
  mapRef: RefObject<MapRef | null>,
  follow: MapFollow | null,
  ready: boolean,
): void {
  const report = useEffectEvent((point: Wgs84) => follow?.onMove(point));
  const from = useEffectEvent(() => follow?.from);
  // A new mark is a new owner: it gets the point at once, as the previous one did.
  const mark = ready ? (follow?.mark ?? null) : null;

  useEffect(() => {
    const map = mapRef.current;
    if (!mark || !map) return;
    const read = () => {
      const centre = map.getCenter();
      report({ lat: centre.lat, lon: centre.lng });
    };
    read();
    map.on("move", read);
    const start = from();
    if (start) map.easeTo({ center: [start.lon, start.lat] });
    return () => void map.off("move", read);
  }, [mapRef, mark]);
}
