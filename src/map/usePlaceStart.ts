import { useRef } from "react";
import type { MapMouseEvent } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";

/**
 * Starts a placement where the diver pressed: MapLibre fires `contextmenu` for a right click and for a held
 * finger. The start waits until the button or finger is up: the map eases to the point, and letting go
 * during that ease would stop it half way. No props at all for a visitor, so the browser keeps its menu.
 */
export function usePlaceStart(onStart: ((point: Wgs84) => void) | null, enabled: boolean) {
  const held = useRef(false);
  const waiting = useRef<(() => void) | null>(null);
  if (!onStart) return {};

  const down = () => {
    held.current = true;
    waiting.current = null;
  };
  const up = () => {
    held.current = false;
    const start = waiting.current;
    waiting.current = null;
    // MapLibre stops the camera in the frame that follows the release: the ease must start after it.
    if (start) requestAnimationFrame(() => requestAnimationFrame(start));
  };
  return {
    onMouseDown: down,
    onTouchStart: down,
    onMouseUp: up,
    onTouchEnd: up,
    onTouchCancel: up,
    onContextMenu: (event: MapMouseEvent) => {
      if (!enabled) return;
      const point = { lat: event.lngLat.lat, lon: event.lngLat.lng };
      if (held.current) waiting.current = () => onStart(point);
      else onStart(point);
    },
  };
}
