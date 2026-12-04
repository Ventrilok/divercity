import { addProtocol, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { Protocol } from "pmtiles";

// Without this, MapLibre 6 looks for its worker next to the compiled code, where Vite does not copy it.
setWorkerUrl(workerUrl);

// Shared so that later archives reuse the same header and cache.
export const pmtilesProtocol = new Protocol();
addProtocol("pmtiles", pmtilesProtocol.tile);
