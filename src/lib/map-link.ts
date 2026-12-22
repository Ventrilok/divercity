import { SCREEN_PATHS } from "./routes";
import { MAX_ZOOM } from "./zoom";

export type MapLayer = "bathymetry" | "aerial" | "national";
export type MapCamera = { lat: number; lon: number; zoom: number };
export type LinkedView = MapCamera & { layer: MapLayer };
/** `layer` is `null` when the link names no view, or an unknown one. */
export type MapLink = {
  camera: MapCamera | null;
  layer: MapLayer | null;
  pinId: string | null;
  siteId: string | null;
};

export const LAYERS: readonly MapLayer[] = ["national", "bathymetry", "aerial"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function numberIn(raw: string | null, min: number, max: number): number | null {
  if (raw === null || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= min && value <= max ? value : null;
}

function cameraOf(params: URLSearchParams): MapCamera | null {
  const lat = numberIn(params.get("lat"), -90, 90);
  const lon = numberIn(params.get("lon"), -180, 180);
  const zoom = numberIn(params.get("zoom"), 0, Infinity);
  return lat === null || lon === null || zoom === null
    ? null
    : { lat, lon, zoom: Math.min(zoom, MAX_ZOOM) };
}

export function readMapLink(search: string): MapLink {
  const params = new URLSearchParams(search);
  const layer = LAYERS.find((name) => name === params.get("view")) ?? null;
  const pin = params.get("pin");
  return {
    camera: cameraOf(params),
    layer,
    pinId: pin !== null && UUID.test(pin) ? pin.toLowerCase() : null,
    siteId: params.get("site"),
  };
}

/** The basemap shown: the one the diver picked on the map, else the link's, else the account's saved one. */
export function shownLayer(
  picked: MapLayer | null,
  linked: MapLayer | null,
  saved: MapLayer | null,
): MapLayer {
  return picked ?? linked ?? saved ?? "national";
}

/** One place is open at a time: a pin comes before a site. */
export function mapLinkSearch(
  view: LinkedView,
  pinId: string | null,
  siteId: string | null = null,
): string {
  const lat = view.lat.toFixed(5);
  const lon = view.lon.toFixed(5);
  const base = `?lat=${lat}&lon=${lon}&zoom=${view.zoom.toFixed(1)}&view=${view.layer}`;
  if (pinId !== null) return `${base}&pin=${pinId}`;
  return siteId === null ? base : `${base}&site=${encodeURIComponent(siteId)}`;
}

export function pinLink(origin: string, pinId: string): string {
  return `${origin}${SCREEN_PATHS.map}?pin=${pinId}`;
}

/** A link that opens the map on a site's entry, at the given zoom and basemap, with the site's sheet. */
export function siteLink(origin: string, view: LinkedView, siteId: string): string {
  return `${origin}${SCREEN_PATHS.map}${mapLinkSearch(view, null, siteId)}`;
}

/** A link that opens the map on a place, at the given zoom and basemap, with no pin open. */
export function placeLink(origin: string, view: LinkedView): string {
  return `${origin}${SCREEN_PATHS.map}${mapLinkSearch(view, null)}`;
}
