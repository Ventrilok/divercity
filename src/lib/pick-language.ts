/**
 * The interface language: the one chosen on this device, else the first browser language on offer (by its two-letter
 * prefix, "de-CH" gives "de"), else English, else French.
 */
export function pickLanguage<L extends string>(
  stored: string | null,
  browserLanguages: readonly string[],
  available: readonly L[],
): L | "fr" {
  const offered = (tag: string) =>
    available.find((language) => language === tag.slice(0, 2).toLowerCase());
  const wanted = [stored ?? "", ...browserLanguages]
    .map(offered)
    .find((language) => language !== undefined);
  return wanted ?? offered("en") ?? "fr";
}
