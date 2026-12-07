import { useSyncExternalStore } from "react";

// The menu opens wide from 1200 px, narrow below, until the diver chooses; the choice is kept on this device.
const STORAGE_KEY = "divercity.menu";
const WIDE = "(min-width: 1200px)";

type MenuChoice = "expanded" | "collapsed" | null;

const listeners = new Set<() => void>();

function storedChoice(): MenuChoice {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "expanded" || value === "collapsed" ? value : null;
  } catch {
    return null;
  }
}

let choice = storedChoice();

function subscribe(onChange: () => void): () => void {
  const wide = matchMedia(WIDE);
  listeners.add(onChange);
  wide.addEventListener("change", onChange);
  return () => {
    listeners.delete(onChange);
    wide.removeEventListener("change", onChange);
  };
}

function isExpanded(): boolean {
  return choice === null ? matchMedia(WIDE).matches : choice === "expanded";
}

function setExpanded(expanded: boolean): void {
  choice = expanded ? "expanded" : "collapsed";
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Storage refused (private browsing): the choice lasts until the page closes.
  }
  listeners.forEach((listener) => listener());
}

/** Whether the side menu is wide, and the way to choose. */
export function useMenuExpanded(): [boolean, (expanded: boolean) => void] {
  return [useSyncExternalStore(subscribe, isExpanded), setExpanded];
}
