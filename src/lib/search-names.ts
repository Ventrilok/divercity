const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

/** A text without its accents, case, apostrophe style or extra spaces. */
function folded(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("’", "'")
    .replaceAll("œ", "oe")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The items with a name that holds the text: those with one that starts with it, then the others, each part sorted by
 * `name`. French, German and English sort names alike.
 */
export function searchNames<T extends { name: string }>(
  items: readonly T[],
  query: string,
  namesOf: (item: T) => readonly string[] = ({ name }) => [name],
): T[] {
  const sought = folded(query);
  if (sought === "") return [];
  return items
    .map((item) => {
      const found = namesOf(item).map((name) => folded(name).indexOf(sought));
      return { item, at: Math.min(...found.filter((at) => at !== -1)) };
    })
    .filter(({ at }) => at !== Infinity)
    .sort(
      (a, b) => Number(a.at > 0) - Number(b.at > 0) || collator.compare(a.item.name, b.item.name),
    )
    .map(({ item }) => item);
}
