import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useMap } from "react-map-gl/maplibre";

/** A group in the top-right stack of the map, after the zoom and position buttons, filled by React. */
export function MapControlSlot({ children }: { children: ReactNode }) {
  const { current: map } = useMap();
  const [container] = useState(() => {
    const element = document.createElement("div");
    element.className = "maplibregl-ctrl maplibregl-ctrl-group";
    return element;
  });

  useEffect(() => {
    if (!map) return;
    const control = { onAdd: () => container, onRemove: () => container.remove() };
    map.addControl(control, "top-right");
    return () => {
      if (map.hasControl(control)) map.removeControl(control);
    };
  }, [map, container]);

  return createPortal(children, container);
}
