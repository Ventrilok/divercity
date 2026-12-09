import { useSyncExternalStore } from "react";

// From 1024 px the pins panel is always shown; below, it folds.
const FOLDS = "(max-width: 1023px)";

function subscribe(onChange: () => void): () => void {
  const folds = matchMedia(FOLDS);
  folds.addEventListener("change", onChange);
  return () => folds.removeEventListener("change", onChange);
}

/** Whether the pins panel can fold, followed as the window is resized or turned. */
export function usePanelFolds(): boolean {
  return useSyncExternalStore(subscribe, () => matchMedia(FOLDS).matches);
}
