import { useEffect, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import type { Bounds } from "../lib/bounds";
import type { MarkerKind } from "./card-clearance";
import { footCardLiftPx } from "./card-lift";
import { fitPaddingPx } from "./fit-padding";
import { slideFrom } from "./map-room";

/**
 * A request to centre the map on a point; each new request moves the map, even to the same point. `instant` moves
 * it at once, with no easing; `minZoom` zooms in to it if the map is further out, and with `still` the map moves only
 * then; `zoom` shows it at that zoom. `fit`
 * shows these bounds instead of the point, as large as the map and its cards allow, but never further out than `minZoom`.
 * `extent` shows this whole extent instead, flat and clear of the controls, with no card.
 */
export type MapFocus = {
  point: { lat: number; lon: number };
  key: number;
  instant?: boolean;
  minZoom?: number;
  still?: boolean;
  zoom?: number;
  fit?: Bounds;
  extent?: Bounds;
};

/**
 * `ready` once the map has loaded; `footCard` when a card shows at the map's foot; `marker` what the point shows as,
 * kept in sight with its card, or `null` when the point stays at the very centre.
 */
type FocusState = { ready: boolean; footCard: boolean; marker: MarkerKind | null };

/** Between the bounds shown and the edges of the map. */
const FIT_MARGIN_PX = 16;

function cameraOf(map: MapRef, { point, zoom, minZoom = 0, fit }: MapFocus, liftPx: number) {
  const center: [number, number] = [point.lon, point.lat];
  if (!fit) return { center, zoom: zoom ?? Math.max(map.getZoom(), minZoom) };
  // The same room above as below keeps the bounds centred: the lift then moves them up into it.
  const end = liftPx + FIT_MARGIN_PX;
  const fitted = map.cameraForBounds([fit.west, fit.south, fit.east, fit.north], {
    padding: { left: FIT_MARGIN_PX, right: FIT_MARGIN_PX, top: end, bottom: end },
    bearing: map.getBearing(),
  });
  // No camera when the margins fill a tiny map.
  return { center: fitted?.center ?? center, zoom: Math.max(fitted?.zoom ?? 0, minZoom) };
}

/** The marker ends at the centre, or as near as leaves it in sight with its card. */
function centreOn(map: MapRef, focus: MapFocus, { footCard, marker }: FocusState) {
  const { clientWidth, clientHeight } = map.getContainer();
  // Bounds go above the middle of the map, so the card at its foot leaves them in sight.
  const lift = focus.fit && footCard ? footCardLiftPx(clientHeight) : 0;
  const at = { x: clientWidth / 2, y: clientHeight / 2 - lift };
  const by = marker ? slideFrom(map, at, marker) : { x: 0, y: 0 };
  map.easeTo({
    ...cameraOf(map, focus, lift),
    offset: [by.x, by.y - lift],
    animate: !focus.instant,
  });
}

function showExtent(map: MapRef, { west, south, east, north }: Bounds) {
  const padding = fitPaddingPx(map.getContainer().clientHeight);
  // Flat, as a tilted map would cut the extent.
  map.fitBounds([west, south, east, north], { padding, pitch: 0, linear: true });
}

/**
 * Moves the map to each request once the map is ready: a request made before the map opened, from another screen,
 * waits for it. `onFocused` tells the owner the request is done, so a later return to the map keeps its view; it must
 * come from the same render as `focus`, as the owner clears the request of that render and keeps a newer one.
 */
export function useMapFocus(
  mapRef: RefObject<MapRef | null>,
  focus: MapFocus | null,
  state: FocusState,
  onFocused: () => void,
) {
  useEffect(() => {
    const map = mapRef.current;
    if (!focus || !state.ready || !map) return;
    if (focus.still && map.getZoom() >= (focus.minZoom ?? 0)) return onFocused();
    if (focus.extent) {
      showExtent(map, focus.extent);
      return onFocused();
    }
    centreOn(map, focus, state);
    onFocused();
    // onFocused only clears the request, and the room asked comes with it: neither alone must move the map again.
  }, [mapRef, focus, state.ready]);
}
