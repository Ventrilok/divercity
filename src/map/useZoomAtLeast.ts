import { useEffect, useState, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";

/**
 * True while the map is zoomed in to `fromZoom` or closer, from `startZoom`, the zoom it opens at, until the map
 * reports its own. Re-renders only when the zoom crosses that line.
 */
export function useZoomAtLeast(
  mapRef: RefObject<MapRef | null>,
  fromZoom: number,
  startZoom: number,
): boolean {
  const [shown, setShown] = useState(startZoom >= fromZoom);
  useEffect(() => {
    let detach = () => {};
    // The map exists a moment after the first render: wait for it.
    const attach = () => {
      const map = mapRef.current;
      if (!map) {
        frame = requestAnimationFrame(attach);
        return;
      }
      const update = () => setShown(map.getZoom() >= fromZoom);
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
  }, [mapRef, fromZoom]);
  return shown;
}
