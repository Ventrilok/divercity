import { useEffect } from "react";

/** Placement mode of the map: Escape leaves it. */
export function usePlacement(placing: boolean, onCancel: () => void) {
  useEffect(() => {
    if (!placing) return;
    const cancelOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", cancelOnEscape);
    return () => window.removeEventListener("keydown", cancelOnEscape);
  }, [placing, onCancel]);
}
