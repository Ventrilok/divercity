import { useEffect, useMemo, useRef, useState } from "react";
import type { ViewStateChangeEvent } from "react-map-gl/maplibre";
import { useLanguage } from "../i18n/text";
import { shownLayer, type LinkedView, type MapCamera, type MapLayer } from "../lib/map-link";
import { useMapPalette } from "./map-palette";
import { isSilentMove } from "./silent-move";
import type { LakeTiles } from "../lib/lake-tiles";
import { START } from "./site";
import { mapStyle } from "./style";

const SITE_CAMERA: MapCamera = { ...START.center, zoom: START.zoom };

/**
 * Holds the chosen basemap and tells the owner of the address which view the map shows after each change.
 * `mapProps` are the map's style, first view and move handler, to spread on the map.
 */
export function useReportedView({
  initialCamera,
  initialLayer,
  savedLayer,
  lakes,
  onViewChange,
}: {
  /** The view a link named, or `null` for the default view of the site. */
  initialCamera: MapCamera | null;
  initialLayer: MapLayer | null;
  savedLayer: MapLayer | null;
  lakes: readonly LakeTiles[];
  onViewChange: (view: LinkedView) => void;
}) {
  const [picked, setPicked] = useState<MapLayer | null>(null);
  // The account, and its saved view, arrive a moment after the map starts.
  const layer = shownLayer(picked, initialLayer, savedLayer);
  const [start] = useState(initialCamera ?? SITE_CAMERA);
  // The last view the diver chose: the map's own centre may be the diver's position after the position button.
  const camera = useRef(start);
  const palette = useMapPalette();
  const language = useLanguage();
  // Rebuilt only when the layer, the colours or the language of the credit change: a new object at each render
  // would make the map recompute its style.
  const style = useMemo(
    () => mapStyle(layer, window.location.origin, palette, lakes),
    [layer, palette, lakes, language],
  );

  // Every new basemap reaches the address, the diver's pick as well as a saved view that arrived after a move.
  const reported = useRef(layer);
  useEffect(() => {
    if (reported.current === layer) return;
    reported.current = layer;
    onViewChange({ ...camera.current, layer });
  }, [layer]);

  const onMoveEnd = (event: ViewStateChangeEvent) => {
    // The position button moves the map to where the diver is: that place must not reach the address.
    if (isSilentMove(event)) return;
    const { latitude, longitude, zoom } = event.viewState;
    camera.current = { lat: latitude, lon: longitude, zoom };
    onViewChange({ ...camera.current, layer });
  };

  const initialViewState = { longitude: start.lon, latitude: start.lat, zoom: start.zoom };
  return { layer, setLayer: setPicked, mapProps: { mapStyle: style, onMoveEnd, initialViewState } };
}
