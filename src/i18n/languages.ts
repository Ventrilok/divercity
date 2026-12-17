import { de } from "./de";
import { en } from "./en";
import { fr } from "./fr";
import type { Texts } from "./texts";

/**
 * The languages of the interface. Adding one is its import and its entry here: the picker, the browser rule and the
 * types follow. Each text is typed `Texts<typeof fr>`, so a missing text fails the checks.
 */
export const LANGUAGES = { fr, de, en } satisfies Record<string, Texts<typeof fr>>;

export type Language = keyof typeof LANGUAGES;

export const LANGUAGE_CODES = Object.keys(LANGUAGES).filter(
  (code): code is Language => code in LANGUAGES,
);

// Each name in its own language, as the picker shows it; the locale writes the dates.
const ALL_DETAILS = {
  fr: { name: "Français", locale: "fr-CH" },
  de: { name: "Deutsch", locale: "de-CH" },
  en: { name: "English", locale: "en-GB" },
};

export const LANGUAGE_DETAILS: Record<Language, { name: string; locale: string }> = ALL_DETAILS;
