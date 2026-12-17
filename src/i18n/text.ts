import { useSyncExternalStore } from "react";
import { pickLanguage } from "../lib/pick-language";
import { fr } from "./fr";
import { LANGUAGE_CODES, LANGUAGE_DETAILS, LANGUAGES, type Language } from "./languages";
import type { Texts } from "./texts";

const STORAGE_KEY = "divercity.language";

const listeners = new Set<() => void>();

let language: Language = "fr";

/**
 * The interface text, in the chosen language. Read it while drawing or acting, never keep a piece of it in a
 * constant: it changes with the language.
 */
export let text: Texts<typeof fr> = fr;

function preferredLanguage(): Language {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage refused (private browsing): the browser's language decides.
  }
  return pickLanguage(stored, navigator.languages, LANGUAGE_CODES);
}

function show(next: Language): void {
  language = next;
  text = LANGUAGES[next];
  document.documentElement.lang = next;
  listeners.forEach((listener) => listener());
}

// A choice made in another tab of the site reaches this one too.
function followOtherTabs(event: StorageEvent): void {
  if (event.key === STORAGE_KEY || event.key === null) show(preferredLanguage());
}

/** Shows the language chosen on this device, else the browser's, and follows other tabs. Called once, at start-up. */
export function startLanguage(): void {
  show(preferredLanguage());
  window.addEventListener("storage", followOtherTabs);
}

export function setLanguage(next: Language): void {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage refused (private browsing): the choice lasts until the page closes.
  }
  show(next);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The language shown now, for code outside drawing, such as a sign-up that tells the e-mails' language. */
export const currentLanguage = () => language;

export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, currentLanguage, currentLanguage);
}

/** The locale the dates are written in, such as "fr-CH". */
export function dateLocale(): string {
  return LANGUAGE_DETAILS[language].locale;
}
