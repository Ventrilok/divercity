import { numberParts } from "../lib/number-parts";

/** A sentence whose numbers are drawn in the number font. */
export function NumberText({ text }: { text: string }) {
  return (
    <>
      {numberParts(text).map((part, index) =>
        part.isNumber ? (
          <span key={index} className="number">
            {part.text}
          </span>
        ) : (
          part.text
        ),
      )}
    </>
  );
}
