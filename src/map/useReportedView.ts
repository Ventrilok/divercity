import { useMemo, useState, type RefObject } from "react";
import type { MapRef, ViewStateChangeEvent } from "react-map-gl/maplibre";
import type { LinkedView, MapLayer } from "../lib/map-link";
import { useMapPalette } from "./map-palette";
import { isSilentMove } from "./silent-move";
import { mapStyle } from "./style";

/**
 * Holds the chosen basemap and tells the owner of the address which view the map shows after each change.
 * `mapProps` are the map's style and move handler, to spread on the map.
 */
export function useReportedView(
  mapRef: RefObject<MapRef | null>,
  initialLayer: MapLayer,
  onViewChange: (view: LinkedView) => void,
) {
  const [layer, setLayerState] = useState<MapLayer>(initialLayer);
  const palette = useMapPalette();
  // Rebuilt only when the layer or the colours change: a new object at each render would make the map
  // recompute its style.
  const style = useMemo(() => mapStyle(layer, window.location.origin, palette), [layer, palette]);

  const setLayer = (next: MapLayer) => {
    setLayerState(next);
    const map = mapRef.current;
    if (!map) return;
    const { lat, lng } = map.getCenter();
    onViewChange({ lat, lon: lng, zoom: map.getZoom(), layer: next });
  };

  const onMoveEnd = (event: ViewStateChangeEvent) => {
    // The position button moves the map to where the diver is: that place must not reach the address.
    if (isSilentMove(event)) return;
    const { latitude, longitude, zoom } = event.viewState;
    onViewChange({ lat: latitude, lon: longitude, zoom, layer });
  };

  return { layer, setLayer, mapProps: { mapStyle: style, onMoveEnd } };
}
