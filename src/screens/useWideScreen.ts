import { useSyncExternalStore } from "react";

// Beside the map: a computer, a tablet held sideways, and a phone held sideways, too low for a panel under its map.
const BESIDE = "(min-width: 1024px), (min-width: 600px) and (max-height: 500px)";

function subscribe(onChange: () => void): () => void {
  const beside = matchMedia(BESIDE);
  beside.addEventListener("change", onChange);
  return () => beside.removeEventListener("change", onChange);
}

/**
 * Whether the panel sits beside the map, and the short card at its marker; else both sit at the foot of the map.
 * Followed as the window is resized or turned.
 */
export function useWideScreen(): boolean {
  return useSyncExternalStore(subscribe, () => matchMedia(BESIDE).matches);
}
