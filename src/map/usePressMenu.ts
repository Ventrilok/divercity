import { useRef } from "react";
import type { MapMouseEvent, MapTouchEvent } from "react-map-gl/maplibre";
import { FINGER_TOLERANCE_PX } from "./press-tolerance";
import type { MenuRequest } from "./useMapMenu";
import { useStartAfterRelease } from "./useStartAfterRelease";

type Screen = { x: number; y: number };

/** The menu asked on the point of the map under the event. */
const requestAt = (event: MapMouseEvent): MenuRequest => ({
  target: { kind: "point", point: { lat: event.lngLat.lat, lon: event.lngLat.lng } },
  at: { x: event.point.x, y: event.point.y },
});

/**
 * Opens the menu where the diver pressed. MapLibre fires `contextmenu` for a right click and for a
 * finger held 500 ms; the menu opens at release. Under a held finger the point is marked meanwhile
 * (`held`); a pan or a second finger cancels the press. As the map listens to `contextmenu`, MapLibre
 * keeps the browser's own menu away, even when a placement or a measure leaves the press unused.
 */
export function usePressMenu(onPress: (request: MenuRequest) => void, enabled: boolean) {
  const press = useStartAfterRelease(onPress, enabled);
  const down = useRef(false);
  const finger = useRef<Screen | null>(null);

  const pressed = (at: Screen | null) => {
    press.cancel();
    down.current = true;
    finger.current = at;
  };
  const released = () => {
    down.current = false;
    press.release();
  };
  const props = {
    // A touch is followed by emulated mouse events: they must not cancel the menu it scheduled.
    onMouseDown: () => !press.isScheduled() && pressed(null),
    onTouchStart: (event: MapTouchEvent) => {
      if (event.points.length > 1) press.cancel();
      else pressed({ x: event.point.x, y: event.point.y });
    },
    onTouchMove: (event: MapTouchEvent) => {
      const from = finger.current;
      if (!from || !press.isHeld()) return;
      if (Math.hypot(event.point.x - from.x, event.point.y - from.y) > FINGER_TOLERANCE_PX) {
        press.cancel();
      }
    },
    onMouseUp: released,
    onTouchEnd: released,
    onTouchCancel: () => {
      down.current = false;
      press.cancel();
    },
    onContextMenu: (event: MapMouseEvent) => {
      if (!enabled) return;
      if (down.current) press.hold(requestAt(event), finger.current !== null);
      else onPress(requestAt(event));
    },
  };
  return { props, held: press.held };
}
