import { useRef } from "react";
import type { MapMouseEvent, MapTouchEvent } from "react-map-gl/maplibre";
import type { MapMarker } from "./MapMarkers";
import { FINGER_TOLERANCE_PX } from "./press-tolerance";
import type { MenuRequest } from "./useMapMenu";
import { useStartAfterRelease } from "./useStartAfterRelease";

type Screen = { x: number; y: number };

/** The id of the pin whose marker holds the event's target, if any. */
const pinUnder = (target: EventTarget | null): string | null =>
  target instanceof Element
    ? (target.closest<HTMLElement>("[data-pin-id]")?.dataset.pinId ?? null)
    : null;

/** The menu asked on the pin pressed, at its exact point, or else on the point of the map under the event. */
function requestAt(
  event: MapMouseEvent,
  pinId: string | null,
  markers: readonly MapMarker[],
): MenuRequest {
  const pin = markers.find((marker) => marker.id === pinId);
  return {
    target: pin
      ? { kind: "pin", pinId: pin.id, name: pin.name, point: pin.point }
      : { kind: "point", point: { lat: event.lngLat.lat, lon: event.lngLat.lng } },
    at: { x: event.point.x, y: event.point.y },
  };
}

/**
 * Opens the menu where the diver pressed. MapLibre fires `contextmenu` for a right click and for a
 * finger held 500 ms, on the map and on the markers it holds; the menu opens at release. A finger's long
 * press comes from a timer, with no target: its pin is the one the finger went down on. Under a finger
 * held on the map the point is marked meanwhile (`held`; a pin marks itself); a pan or a second finger
 * cancels the press. As the map listens to `contextmenu`, MapLibre keeps the browser's own menu away,
 * even when a placement or a measure leaves the press unused.
 */
export function usePressMenu(
  onPress: (request: MenuRequest) => void,
  enabled: boolean,
  markers: readonly MapMarker[],
) {
  const press = useStartAfterRelease(onPress, enabled);
  const down = useRef(false);
  const finger = useRef<Screen | null>(null);
  const fingerPin = useRef<string | null>(null);

  const pressed = (at: Screen | null, pinId: string | null) => {
    press.cancel();
    down.current = true;
    finger.current = at;
    fingerPin.current = pinId;
  };
  const requestOf = (event: MapMouseEvent) =>
    requestAt(event, fingerPin.current ?? pinUnder(event.originalEvent.target), markers);
  const released = () => {
    down.current = false;
    press.release();
  };
  const props = {
    // A touch is followed by emulated mouse events: they must not cancel the menu it scheduled.
    onMouseDown: () => !press.isScheduled() && pressed(null, null),
    onTouchStart: (event: MapTouchEvent) => {
      if (event.points.length > 1) press.cancel();
      else pressed({ x: event.point.x, y: event.point.y }, pinUnder(event.originalEvent.target));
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
      const request = requestOf(event);
      const marked = finger.current !== null && request.target.kind === "point";
      if (down.current) press.hold(request, marked);
      else onPress(request);
    },
  };
  return { props, held: press.held, isHeld: press.isHeld };
}
