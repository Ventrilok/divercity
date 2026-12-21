import { useEffect, useEffectEvent, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import { readDepth } from "./lake-depth";
import { STALE, latestOnly } from "./latest-only";

/** The point under the mark at the centre of the map, with the depth the model gives there: `undefined` until read. */
export type CentreReading = { point: Wgs84; depthM: number | null | undefined };

/**
 * What follows the point under the mark: a pin, drawn as a pin whose tip is on the point, or a site's entry, drawn as
 * a ring. `onMove` gets the point at the start and after every move of the map, then again with its depth. With
 * `from`, the map first slides that point under the mark, as a site's entry when it is moved.
 */
export type MapFollow = {
  mark: "pin" | "entry";
  onMove: (reading: CentreReading) => void;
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
  const report = useEffectEvent((reading: CentreReading) => follow?.onMove(reading));
  const from = useEffectEvent(() => follow?.from);
  // A new mark is a new owner: it gets the point at once, as the previous one did.
  const mark = ready ? (follow?.mark ?? null) : null;

  useEffect(() => {
    const map = mapRef.current;
    if (!mark || !map) return;
    let live = true;
    const latest = latestOnly<number | null>();
    const read = () => {
      const centre = map.getCenter();
      const point = { lat: centre.lat, lon: centre.lng };
      report({ point, depthM: undefined });
      void latest(readDepth(point)).then((depthM) => {
        if (live && depthM !== STALE) report({ point, depthM });
      });
    };
    read();
    map.on("move", read);
    const start = from();
    if (start) map.easeTo({ center: [start.lon, start.lat] });
    return () => {
      live = false;
      map.off("move", read);
    };
  }, [mapRef, mark]);
}
