export type DisplayNameProblem = "length" | "reserved";

const MIN_LENGTH = 2;
const MAX_LENGTH = 30;

// The database enforces the same rules; this check saves a round trip. Length counts characters, not UTF-16 units.
export function displayNameProblem(trimmedName: string): DisplayNameProblem | null {
  const length = [...trimmedName].length;
  if (length < MIN_LENGTH || length > MAX_LENGTH) return "length";
  if (trimmedName.toLowerCase().startsWith("divers-")) return "reserved";
  return null;
}
