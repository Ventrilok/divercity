import { useEffect, useRef } from "react";
import type { MapTouchEvent } from "react-map-gl/maplibre";
import { readBoudryDepth } from "./boudry-depth";
import { startLongPress } from "./long-press";
import type { MapPlace } from "./usePlacement";

/** The touch handlers of the map: one finger held still places a pin, with the depth read at that point. */
export function useLongPress(onPlace: ((place: MapPlace) => void) | null) {
  const press = useRef<ReturnType<typeof startLongPress> | null>(null);
  // Counts the touches and the times the hook is turned on or off. A depth read takes the number when the
  // press fires and is dropped if the number moved: a later touch or placement must not be overruled by it.
  const request = useRef(0);
  const enabled = onPlace !== null;

  const cancel = () => {
    press.current?.cancel();
    press.current = null;
  };

  useEffect(
    () => () => {
      request.current += 1;
      press.current?.cancel();
      press.current = null;
    },
    [enabled],
  );

  return {
    onTouchStart: (event: MapTouchEvent) => {
      // A second finger is a pinch or a rotation, not a press.
      cancel();
      request.current += 1;
      const mine = request.current;
      if (!onPlace || event.originalEvent.touches.length !== 1) return;
      const point = { lat: event.lngLat.lat, lon: event.lngLat.lng };
      press.current = startLongPress(event.point.x, event.point.y, () => {
        void readBoudryDepth(point).then((depthM) => {
          if (request.current === mine) onPlace({ point, depthM });
        });
      });
    },
    onTouchMove: (event: MapTouchEvent) => press.current?.move(event.point.x, event.point.y),
    onTouchEnd: cancel,
    onTouchCancel: cancel,
  };
}
