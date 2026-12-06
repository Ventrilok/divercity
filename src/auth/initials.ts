const graphemes = new Intl.Segmenter("fr", { granularity: "grapheme" });

// A name without any letter or digit shows its first character, whole: one emoji, not half of it.
function firstGrapheme(text: string): string {
  return graphemes.segment(text.trim())[Symbol.iterator]().next().value?.segment ?? "";
}

// Parts are runs of letters or digits: "lea.r" gives "LR", "jean-luc martin" gives "JL".
// Until the pseudonym is read (`null`) the disc stays empty.
export function initials(displayName: string | null): string {
  if (displayName === null) return "";
  const parts = displayName.match(/[\p{L}\p{N}]+/gu) ?? [];
  if (parts.length === 0) return firstGrapheme(displayName);
  return parts
    .slice(0, 2)
    .map((part) => part.slice(0, 1).toLocaleUpperCase("fr"))
    .join("");
}
