import { text } from "../i18n/text";

type Props = {
  /** Written out, or null when the pin has none. */
  depth: string | null;
  /** On the left, a line each, such as a site's « Profondeur max » and « 3 épingles ». */
  aside?: readonly string[];
  /** Said when there is no depth, such as a site's « Aucune profondeur ». */
  none?: string;
};

/** The depth box of a card: the depth on the right. */
export function CardDepth({ depth, aside, none = text.pins.noDepth }: Props) {
  return (
    <span className="card-depth">
      {aside && (
        <span className="card-depth-aside">
          {aside.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      )}
      <span className={depth === null ? "card-depth-none" : "number"}>{depth ?? none}</span>
    </span>
  );
}
