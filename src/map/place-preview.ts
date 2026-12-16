import type { SyntheticEvent } from "react";
import { previewPlacement } from "../lib/preview-placement";

/**
 * Before a pin's preview card shows, under the pointer or the keyboard: puts it below the drop when the map's top edge
 * would cut it, and slides it within the map's sides. The card is laid out while hidden, so its size is known.
 */
export function placePreview(event: SyntheticEvent<HTMLElement>): void {
  const button = event.currentTarget;
  const card = button.querySelector<HTMLElement>(".pin-marker-preview");
  const map = button.closest(".maplibregl-map");
  if (!card || !map) return;
  const size = { width: card.offsetWidth, height: card.offsetHeight };
  const { below, shiftPx } = previewPlacement(
    button.getBoundingClientRect(),
    size,
    map.getBoundingClientRect(),
  );
  card.dataset["below"] = String(below);
  card.style.setProperty("--preview-shift", `${shiftPx}px`);
}
