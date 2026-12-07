import { useSyncExternalStore } from "react";
import { parseThemeChoice, resolveTheme, type ThemeChoice } from "../lib/theme-choice";

// Same key and rule as the script in index.html, which sets the theme before the first paint.
const STORAGE_KEY = "divercity.theme";
const DEVICE_DARK = "(prefers-color-scheme: dark)";

const listeners = new Set<() => void>();

function storedChoice(): ThemeChoice {
  try {
    return parseThemeChoice(localStorage.getItem(STORAGE_KEY));
  } catch {
    return "auto";
  }
}

let choice = storedChoice();

function apply(): void {
  document.documentElement.dataset.theme = resolveTheme(choice, matchMedia(DEVICE_DARK).matches);
}

function show(next: ThemeChoice): void {
  choice = next;
  apply();
  listeners.forEach((listener) => listener());
}

// A choice made in another tab of the site reaches this one too.
function followOtherTabs(event: StorageEvent): void {
  if (event.key === STORAGE_KEY || event.key === null) show(storedChoice());
}

/**
 * Draws the chosen theme, follows the device while the choice is automatic and follows a choice made in another
 * tab. Called once, at start-up.
 */
export function startTheme(): void {
  apply();
  matchMedia(DEVICE_DARK).addEventListener("change", apply);
  window.addEventListener("storage", followOtherTabs);
}

export function setThemeChoice(next: ThemeChoice): void {
  try {
    if (next === "auto") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage refused (private browsing): the choice lasts until the page closes.
  }
  show(next);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useThemeChoice(): ThemeChoice {
  return useSyncExternalStore(subscribe, () => choice);
}
