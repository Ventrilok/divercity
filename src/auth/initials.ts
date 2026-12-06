// Parts are runs of letters or digits: "lea.r" gives "LR", "jean-luc martin" gives "JL".
export function initials(displayName: string): string {
  const parts = displayName.match(/[\p{L}\p{N}]+/gu) ?? [];
  return parts
    .slice(0, 2)
    .map((part) => part.slice(0, 1).toLocaleUpperCase("fr"))
    .join("");
}
