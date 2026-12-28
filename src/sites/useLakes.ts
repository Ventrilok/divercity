import { useCallback, useEffect, useState } from "react";
import type { Lake } from "../data/lake-row";
import { listLakes } from "../data/lakes-repository";

type LakesLoad = { status: "loading" | "failed" | "loaded"; lakes: readonly Lake[] };
export type LakesState = LakesLoad & {
  /** Reads the list again, if it is still missing. */
  retry: () => void;
};

const LOADING: LakesLoad = { status: "loading", lakes: [] };

/** Every water body, with or without a depth map, read once; until it arrives the map shows the basemap alone. */
export function useLakes(): LakesState {
  const [load, setLoad] = useState(LOADING);
  const read = useCallback(async () => {
    const lakes = await listLakes();
    // A list already here, from a slower read, outlives this one's failure.
    setLoad((current) => {
      if (lakes) return { status: "loaded", lakes };
      return current.status === "loaded" ? current : { status: "failed", lakes: [] };
    });
  }, []);
  useEffect(() => void read(), [read]);
  const retry = () => {
    if (load.status === "loaded") return;
    setLoad(LOADING);
    void read();
  };
  return { ...load, retry };
}
