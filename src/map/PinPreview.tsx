import { fr } from "../i18n/fr";
import { PIN_ICON_COLOR, PIN_ICON_PATHS, type PinIcon } from "../lib/pin-look";
import "../ui/sheet.css";
import "./pin-preview.css";

type Props = {
  color: string;
  icon: PinIcon;
  name: string;
  kind: string;
  depth: string | null;
  depthSource: string | null;
  note: string;
};

/** The card above a pin under the pointer or the keyboard: its type and name, its depth, the start of its note. */
export function PinPreview({ color, icon, name, kind, depth, depthSource, note }: Props) {
  // The unit follows the last space, smaller as on the pin's design.
  const unitAt = depth === null ? -1 : depth.lastIndexOf(" ");
  const aside = depth === null ? fr.pins.noDepth : depthSource;
  return (
    <span className="pin-marker-preview" aria-hidden="true">
      <span className="pin-preview-head">
        <span className="pin-preview-tile" style={{ background: color }}>
          <svg viewBox="0 0 12 12" width="22" height="22">
            <path d={PIN_ICON_PATHS[icon]} style={{ fill: PIN_ICON_COLOR }} fillRule="evenodd" />
          </svg>
        </span>
        <span className="pin-preview-title">
          <span className="pin-preview-kind">{kind}</span>
          <span className="pin-preview-name">{name}</span>
        </span>
      </span>
      <span className="pin-preview-depth">
        <span>
          <span className="pin-label">{fr.pins.depthLabel}</span>
          {aside && <span className="pin-fact-source">{aside}</span>}
        </span>
        {depth !== null && (
          <span className="pin-preview-value number">
            {depth.slice(0, unitAt)}
            <small>{depth.slice(unitAt)}</small>
          </span>
        )}
      </span>
      {note && <span className="pin-preview-note">{note}</span>}
    </span>
  );
}
