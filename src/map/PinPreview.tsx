import { text } from "../i18n/text";
import { PIN_ICON_COLOR, PIN_ICON_PATHS, type PinIcon } from "../lib/pin-look";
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
 * The card above a pin under the pointer or the keyboard: the pin's short card without its buttons, and drawn by the
 * same rules (`ui/summary.css`), so that a press only adds them.
 */
export function PinPreview({ color, icon, name, kind, place, depth, depthSource }: Props) {
  return (
    <span className="pin-marker-preview" aria-hidden="true">
      <span className="pin-preview-head">
        <span className="pin-type">
          <span className="pin-badge" style={{ background: color }}>
            <svg viewBox="0 0 12 12" width="14" height="14">
              <path d={PIN_ICON_PATHS[icon]} style={{ fill: PIN_ICON_COLOR }} fillRule="evenodd" />
            </svg>
          </span>
          {kind}
        </span>
        <span className="pin-summary-name">{name}</span>
        {place && <span className="pin-place">{place}</span>}
      </span>
      <span className="pin-summary-foot">
        <span className="pin-summary-depth">
          <span className="number">{depth ?? text.pins.noDepth}</span>
          {depthSource && <span data-source={depthSource}>{text.depthSources[depthSource]}</span>}
        </span>
      </span>
    </span>
  );
}
