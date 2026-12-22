import { useEffect } from "react";
import { mapLinkSearch, type LinkedView } from "../lib/map-link";
import { SCREEN_PATHS } from "../lib/routes";

/** Keeps the page address in step with the map; nothing is written until the map has reported a view. */
export function useAddressBar(
  view: LinkedView | null,
  pinId: string | null,
  siteId: string | null,
): void {
  useEffect(() => {
    // A view reported as another screen opens (the panel still sliding shut) must not rewrite that screen's address.
    if (!view || location.pathname !== SCREEN_PATHS.map) return;
    const next = location.pathname + mapLinkSearch(view, pinId, siteId) + location.hash;
    const current = location.pathname + location.search + location.hash;
    if (next !== current) history.replaceState(history.state, "", next);
  }, [view, pinId, siteId]);
}
