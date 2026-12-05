import { useEffect, useRef, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import { readBoudryDepth } from "./boudry-depth";

/** A point the diver chose, with the depth the model gives there. */
export type MapPlace = { point: Wgs84; depthM: number | null };

type Placement = {
  placing: boolean;
  onPlace: ((place: MapPlace) => void) | null;
  onCancel: () => void;
};

/** Placement mode of the map: where a tap or the centre lands, and Escape to leave. */
export function usePlacement(
  mapRef: RefObject<MapRef | null>,
  { placing, onPlace, onCancel }: Placement,
) {
  useEffect(() => {
    if (!placing) return;
    const cancelOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", cancelOnEscape);
    return () => window.removeEventListener("keydown", cancelOnEscape);
  }, [placing, onCancel]);

  // Counts the taps and the starts or ends of placement. A depth read takes the number at its tap and is
  // dropped if the number moved: a cancelled placement, or a later tap, must not open the form.
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current += 1;
    },
    [placing],
  );

  const placeAt = (point: Wgs84) => {
    request.current += 1;
    const mine = request.current;
    void readBoudryDepth(point).then((depthM) => {
      if (request.current === mine) onPlace?.({ point, depthM });
    });
  };

  const placeAtCentre = () => {
    const centre = mapRef.current?.getCenter();
    if (centre) placeAt({ lat: centre.lat, lon: centre.lng });
  };

  return { placeAt, placeAtCentre };
}
