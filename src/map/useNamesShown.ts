import { useEffect, useState, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { NAMES_FROM_ZOOM } from "./site";

/** True while the map is zoomed in far enough to name every pin. Re-renders only when the zoom crosses that line. */
export function useNamesShown(mapRef: RefObject<MapRef | null>): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let detach = () => {};
    // The map exists a moment after the first render: wait for it.
    const attach = () => {
      const map = mapRef.current;
      if (!map) {
        frame = requestAnimationFrame(attach);
        return;
      }
      const update = () => setShown(map.getZoom() >= NAMES_FROM_ZOOM);
      update();
      map.on("zoom", update);
      detach = () => {
        map.off("zoom", update);
      };
    };
    let frame = requestAnimationFrame(attach);
    return () => {
      cancelAnimationFrame(frame);
      detach();
    };
  }, [mapRef]);
  return shown;
}
