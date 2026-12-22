import { text } from "../i18n/text";
import { Icon } from "./Icon";

type Props = {
  /** Written out, or null when the pin has none. */
  depth: string | null;
  /** « measured » or « model »; the site's deepest pin gives it as a plain string. */
  source: string | null;
  /** In place of the source, a line each, such as a site's « Profondeur max » and « 3 épingles ». */
  aside?: readonly string[];
  /** Said when there is no depth, such as a site's « Aucune profondeur ». */
  none?: string;
};

/** The depth box of a card: where the depth comes from on the left, the depth on the right, greyed when estimated. */
export function CardDepth({ depth, source, aside, none = text.pins.noDepth }: Props) {
  const known = source === "measured" || source === "model" ? source : null;
  return (
    <span className="card-depth">
      {aside !== undefined ? (
        <span className="card-depth-aside">
          {aside.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      ) : (
        known &&
        depth !== null && (
          <span className="card-depth-source" data-source={known}>
            <Icon name={known === "measured" ? "mask" : "map"} />
            {text.depthSourceWords[known]}
          </span>
        )
      )}
      {depth === null ? (
        <span className="card-depth-none">{none}</span>
      ) : (
        <span className="number" data-source={known ?? undefined}>
          {depth}
        </span>
      )}
    </span>
  );
}
