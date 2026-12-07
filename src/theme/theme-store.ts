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

/** Draws the chosen theme and follows the device while the choice is automatic. Called once, at start-up. */
export function startTheme(): void {
  apply();
  matchMedia(DEVICE_DARK).addEventListener("change", apply);
}

export function setThemeChoice(next: ThemeChoice): void {
  choice = next;
  try {
    if (next === "auto") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage refused (private browsing): the choice lasts until the page closes.
  }
  apply();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useThemeChoice(): ThemeChoice {
  return useSyncExternalStore(subscribe, () => choice);
}
