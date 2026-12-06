export type TextPart = { text: string; isNumber: boolean };

// A number with its unit: 1'234 m, 12,5 m, 123°.
const NUMBER = /\d[\d']*(?:,\d+)?(?:[ \u00a0]?m(?![\p{L}\d])|°)?/gu;

/** Cuts a sentence into plain text and numbers, so the numbers can be drawn in the number font. */
export function numberParts(sentence: string): TextPart[] {
  const parts: TextPart[] = [];
  let from = 0;
  for (const found of sentence.matchAll(NUMBER)) {
    if (found.index > from)
      parts.push({ text: sentence.slice(from, found.index), isNumber: false });
    parts.push({ text: found[0], isNumber: true });
    from = found.index + found[0].length;
  }
  if (from < sentence.length) parts.push({ text: sentence.slice(from), isNumber: false });
  return parts;
}
