import { useCallback, useEffect, useMemo, useState } from "react";
import type { Lake } from "../data/lake-row";
import { listLakes } from "../data/lakes-repository";
import { useLanguage } from "../i18n/text";
import { namedIn } from "../lib/lake-name";

const LAKES_WAIT_MS = 10_000;

type LakesLoad = { status: "loading" | "failed" | "loaded"; lakes: readonly Lake[] };
export type LakesState = LakesLoad & {
  /** Reads the list again, if it is still missing. */
  retry: () => void;
  /** Reads the list again, the current one staying meanwhile. */
  reload: () => Promise<void>;
};

const LOADING: LakesLoad = { status: "loading", lakes: [] };
const FAILED: LakesLoad = { status: "failed", lakes: [] };

/**
 * Every water body, with or without a depth map, named in the chosen language and read once; until it arrives the map
 * shows the basemap alone.
 */
export function useLakes(): LakesState {
  const [load, setLoad] = useState(LOADING);
  const reload = useCallback(async () => {
    // Given up after a while, the read goes on: its late answer still counts.
    const giveUp = () => setLoad((current) => (current.status === "loading" ? FAILED : current));
    const slow = setTimeout(giveUp, LAKES_WAIT_MS);
    const lakes = await listLakes();
    clearTimeout(slow);
    // A list already here, from a slower read, outlives this one's failure.
    setLoad((current) => {
      if (lakes) return { status: "loaded", lakes };
      return current.status === "loaded" ? current : FAILED;
    });
  }, []);
  useEffect(() => void reload(), [reload]);
  const retry = () => {
    if (load.status === "loaded") return;
    setLoad(LOADING);
    void reload();
  };
  const language = useLanguage();
  // A new list at each render would make the map recompute its style; a new language already does, for its credit.
  const lakes = useMemo(() => namedIn(load.lakes, language), [load.lakes, language]);
  return { ...load, lakes, retry, reload };
}
