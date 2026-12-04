import { setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";

// Without this, MapLibre 6 looks for its worker next to the compiled code, where Vite does not copy it.
setWorkerUrl(workerUrl);
