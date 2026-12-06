import { useSyncExternalStore } from "react";

const NARROW = "(max-width: 599px)";

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** True below 600 px, where the header has no room for « Ajouter une épingle » and the map's tools carry it. */
export function useNarrowScreen(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(NARROW).matches);
}
