import { useRef } from "react";
import type { MapMouseEvent, MapTouchEvent } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import { FINGER_TOLERANCE_PX } from "./press-tolerance";
import { useStartAfterRelease } from "./useStartAfterRelease";

type Screen = { x: number; y: number };

/**
 * Starts a placement where the diver pressed. MapLibre fires `contextmenu` for a right click and for a
 * finger held 500 ms; the placement starts at release. Under a held finger a pin is dropped meanwhile
 * (`dropped`); a pan or a second finger cancels the press. Right click: no pin, the start is the same.
 */
export function usePlaceStart(onStart: ((point: Wgs84) => void) | null, enabled: boolean) {
  const press = useStartAfterRelease(onStart, enabled);
  const down = useRef(false);
  const finger = useRef<Screen | null>(null);
  if (!onStart) return { props: {}, dropped: null };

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
    // A touch is followed by emulated mouse events: they must not cancel the start it scheduled.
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
      const point = { lat: event.lngLat.lat, lon: event.lngLat.lng };
      if (down.current) press.hold(point, finger.current !== null);
      else onStart(point);
    },
  };
  return { props, dropped: press.dropped };
}
