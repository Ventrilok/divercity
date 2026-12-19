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

/** The items whose name holds the text: those that start with it, then the others, each part as French sorts names. */
export function searchNames<T extends { name: string }>(items: readonly T[], query: string): T[] {
  const sought = folded(query);
  if (sought === "") return [];
  return items
    .map((item) => ({ item, at: folded(item.name).indexOf(sought) }))
    .filter(({ at }) => at !== -1)
    .sort(
      (a, b) => Number(a.at > 0) - Number(b.at > 0) || collator.compare(a.item.name, b.item.name),
    )
    .map(({ item }) => item);
}
