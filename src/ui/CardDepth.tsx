import { text } from "../i18n/text";
import { Icon } from "./Icon";

/** A pin's sightings in two lines: last seen, or never; old after a year. */
export type DepthBadge = {
  seen: boolean;
  old: boolean;
  lines: readonly [string, string];
  /** The first line under « Dernière vue », on the whole sheet: the day alone, or never. */
  value: string;
};

type Props = {
  /** Written out, or null when the pin has none. */
  depth: string | null;
  /** On the left, a line each, such as a site's « Épingle la plus profonde » and « 3 épingles ». */
  aside?: readonly string[];
  /** On the left of a pin's depth; `null` while it is not known. */
  badge?: DepthBadge | null;
  /** Said when there is no depth, such as a site's « Aucune profondeur ». */
  none?: string;
};

/** The depth box of a card: the depth on the right. */
export function CardDepth({ depth, aside, badge, none = text.pins.noDepth }: Props) {
  return (
    <span className="card-depth">
      {badge && (
        <span className="card-depth-badge" data-seen={badge.seen} data-old={badge.old}>
          <Icon name={badge.seen ? "check" : "eye"} />
          <span className="card-depth-aside">
            {badge.lines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </span>
        </span>
      )}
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
