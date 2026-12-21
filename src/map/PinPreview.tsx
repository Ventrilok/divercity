import type { text } from "../i18n/text";
import { PIN_ICON_COLOR, PIN_ICON_PATHS, type PinIcon } from "../lib/pin-look";
import { CardDepth } from "../ui/CardDepth";
import "../ui/sheet.css";
import "../ui/summary.css";
import "./pin-preview.css";

type Props = {
  color: string;
  icon: PinIcon;
  name: string;
  kind: string;
  place: string | null;
  depth: string | null;
  depthSource: keyof typeof text.depthSources | null;
};

/**
 * The card above a pin under the pointer or the keyboard: the pin's short card without its cross and its icons, smaller,
 * and drawn by the same rules (`ui/summary.css`).
 */
export function PinPreview({ color, icon, name, kind, place, depth, depthSource }: Props) {
  return (
    <span className="pin-marker-preview" aria-hidden="true">
      <span className="pin-sheet-head">
        <span className="pin-badge" style={{ background: color }}>
          <svg viewBox="0 0 12 12" width="14" height="14">
            <path d={PIN_ICON_PATHS[icon]} style={{ fill: PIN_ICON_COLOR }} fillRule="evenodd" />
          </svg>
        </span>
        <span className="pin-sheet-title">
          <span className="pin-type">{kind}</span>
          <span className="pin-summary-name">{name}</span>
          {place && <span className="pin-place">{place}</span>}
        </span>
      </span>
      <CardDepth depth={depth} source={depthSource} />
    </span>
  );
}
