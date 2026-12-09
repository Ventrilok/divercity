import { useSyncExternalStore } from "react";

// From 768 px the chosen pin's sheet is a card on the map; below, on a phone, it is in the panel.
const WIDE = "(min-width: 768px)";

function subscribe(onChange: () => void): () => void {
  const wide = matchMedia(WIDE);
  wide.addEventListener("change", onChange);
  return () => wide.removeEventListener("change", onChange);
}

/** Whether the window is wider than a phone, followed as it is resized or turned. */
export function useWideScreen(): boolean {
  return useSyncExternalStore(subscribe, () => matchMedia(WIDE).matches);
}
