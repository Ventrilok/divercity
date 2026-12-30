import { useEffect, useState } from "react";
import { listNearestPlaces, type Place } from "../data/places-repository";

const PLACES_WAIT_MS = 10_000;

type PlacesLoad = { status: "loading" | "failed" | "loaded"; places: readonly Place[] };
export type NearbyPlaces = PlacesLoad & { retry: () => void };

const LOADING: PlacesLoad = { status: "loading", places: [] };
const FAILED: PlacesLoad = { status: "failed", places: [] };

/** The places around a site, read when its whole sheet opens. The sheet starts anew for each site. */
export function useNearbyPlaces(siteId: string): NearbyPlaces {
  const [load, setLoad] = useState(LOADING);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    // Set once the sheet has closed or moved on to another site: a late answer is dropped.
    let over = false;
    // Given up after a while, the read goes on: its late answer still counts.
    const slow = setTimeout(() => setLoad(FAILED), PLACES_WAIT_MS);
    void listNearestPlaces(siteId).then((places) => {
      if (over) return;
      clearTimeout(slow);
      setLoad(places ? { status: "loaded", places } : FAILED);
    });
    return () => {
      over = true;
      clearTimeout(slow);
    };
  }, [siteId, attempt]);
  const retry = () => {
    setLoad(LOADING);
    setAttempt((count) => count + 1);
  };
  return { ...load, retry };
}
