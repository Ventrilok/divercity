import { useEffect } from "react";
import { mapLinkSearch, type LinkedView } from "../lib/map-link";

/** Keeps the page address in step with the map; nothing is written until the map has reported a view. */
export function useAddressBar(
  view: LinkedView | null,
  pinId: string | null,
  siteId: string | null,
): void {
  useEffect(() => {
    if (!view) return;
    const next = location.pathname + mapLinkSearch(view, pinId, siteId) + location.hash;
    const current = location.pathname + location.search + location.hash;
    if (next !== current) history.replaceState(history.state, "", next);
  }, [view, pinId, siteId]);
}
