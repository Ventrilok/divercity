/** What a key does to an open list of choices: show another one, choose the one shown, or close the list. */
export type ListMove =
  { kind: "show"; index: number } | { kind: "choose" } | { kind: "close" } | null;

/**
 * The keys of a list that opens under its field, as a browser's own: arrows, Home and End move, Enter and Space choose,
 * Escape and Tab close, a letter goes to the next choice that starts with it.
 */
export function keyMove(key: string, shown: number, labels: readonly string[]): ListMove {
  const last = labels.length - 1;
  const moves: Record<string, ListMove> = {
    ArrowDown: { kind: "show", index: Math.min(shown + 1, last) },
    ArrowUp: { kind: "show", index: Math.max(shown - 1, 0) },
    Home: { kind: "show", index: 0 },
    End: { kind: "show", index: last },
    Enter: { kind: "choose" },
    " ": { kind: "choose" },
    Escape: { kind: "close" },
    Tab: { kind: "close" },
  };
  if (key in moves) return moves[key] ?? null;
  if (key.length !== 1) return null;
  const letter = key.toLocaleLowerCase("fr");
  const after = [...labels.slice(shown + 1), ...labels.slice(0, shown + 1)];
  const next = after.findIndex((label) => label.toLocaleLowerCase("fr").startsWith(letter));
  return next === -1 ? null : { kind: "show", index: (shown + 1 + next) % labels.length };
}
