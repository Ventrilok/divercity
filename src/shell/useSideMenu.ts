import { useSyncExternalStore } from "react";

// From 1200 px the menu stands beside the page, wide until the diver chooses; the choice is kept on this device.
// On a tablet it is narrow, and opens over the page for a moment: that is never kept.
const STORAGE_KEY = "divercity.menu";
const TABLET = matchMedia("(min-width: 768px) and (max-width: 1199.98px)");

type MenuState = "narrow" | "wide" | "over";

const listeners = new Set<() => void>();

function storedCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "collapsed";
  } catch {
    return false;
  }
}

let collapsed = storedCollapsed();
let openOver = false;

function tellListeners(): void {
  listeners.forEach((listener) => listener());
}

// A window that leaves the tablet's width, or comes back to it, finds the menu closed.
TABLET.addEventListener("change", () => {
  openOver = false;
  tellListeners();
});

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

function menuState(): MenuState {
  if (TABLET.matches) return openOver ? "over" : "narrow";
  return collapsed ? "narrow" : "wide";
}

/** Widens or narrows the menu: over the page on a tablet, beside it and for the next visits from 1200 px. */
export function setExpanded(expanded: boolean): void {
  if (TABLET.matches) {
    openOver = expanded;
  } else {
    collapsed = !expanded;
    try {
      localStorage.setItem(STORAGE_KEY, expanded ? "expanded" : "collapsed");
    } catch {
      // Storage refused (private browsing): the choice lasts until the page closes.
    }
  }
  tellListeners();
}

/** Whether the side menu is wide, whether it then lies over the page, and the way to change it. */
export function useSideMenu() {
  const state = useSyncExternalStore(subscribe, menuState);
  return { expanded: state !== "narrow", over: state === "over", setExpanded };
}
