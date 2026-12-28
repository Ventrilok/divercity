import { useEffect } from "react";
import { mappedLakes } from "../lib/lake-tiles";
import { registerLakes, retryDepths, tryDepth } from "../map/lake-depth";
import type { DepthSource } from "../pins/useDraftDepth";
import type { LakesState } from "../sites/useLakes";

/** The map's depths, for the pin form. Call it before the form: a read needs the lakes registered. */
export function useDepthSource({ status, lakes, retry }: LakesState): DepthSource {
  useEffect(() => registerLakes(mappedLakes(lakes), window.location.origin), [lakes]);
  return {
    status,
    read: tryDepth,
    retry: () => {
      retryDepths();
      retry();
    },
  };
}
