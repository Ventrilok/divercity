import { useEffect, useState, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import { readBoudryDepth } from "./boudry-depth";
import { STALE, latestOnly } from "./latest-only";

/** The point under the fixed pin, with the depth the model gives there: `undefined` until that read ends. */
export type CentreReading = { point: Wgs84; depthM: number | null | undefined };

/** The reading under the map centre while `active`: taken at the start and after every move of the map. */
export function useCentreReading(
  mapRef: RefObject<MapRef | null>,
  active: boolean,
): CentreReading | null {
  const [reading, setReading] = useState<CentreReading | null>(null);

  useEffect(() => {
    const map = mapRef.current;
    if (!active || !map) return;
    let live = true;
    const latest = latestOnly<number | null>();
    const read = () => {
      const centre = map.getCenter();
      const point = { lat: centre.lat, lon: centre.lng };
      setReading({ point, depthM: undefined });
      void latest(readBoudryDepth(point)).then((depthM) => {
        if (live && depthM !== STALE) setReading({ point, depthM });
      });
    };
    read();
    map.on("move", read);
    return () => {
      live = false;
      map.off("move", read);
      // The next placement must not first show this one's position and depth.
      setReading(null);
    };
  }, [mapRef, active]);

  return active ? reading : null;
}
