import { useSyncExternalStore } from "react";
import { screenAt, type Screen } from "../lib/routes";

// pushState fires no event, so navigate() sends a popstate itself: one listener then follows both
// the site's links and the browser's back and forward buttons.
function watchHistory(onChange: () => void): () => void {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

function currentPath(): string {
  return window.location.pathname;
}

/** The screen the page address names, or null when no screen lives there. */
export function useScreen(): Screen | null {
  return screenAt(useSyncExternalStore(watchHistory, currentPath));
}

/** Opens another screen of the site without reloading the page. */
export function navigate(href: string): void {
  // The link to the screen shown keeps the address as it is, the map's view and pin included, and adds no step.
  // From a part of the page, such as « Comment ça marche », it leads back to its top.
  if (href === window.location.pathname && window.location.hash === "") return;
  window.history.pushState(null, "", href);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/** Opens another screen in place of this one: the back button then skips the one left. */
export function replaceScreen(href: string): void {
  window.history.replaceState(null, "", href);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
