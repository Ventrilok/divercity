import { text } from "../i18n/text";
import { PIN_ICON_COLOR, PIN_ICON_PATHS, type PinIcon } from "../lib/pin-look";
import { CardDepth } from "../ui/CardDepth";
import { IconButton } from "../ui/IconButton";
import { seenButton, type PinSighting } from "../ui/pin-sighting";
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
  note: string;
  sighting: PinSighting;
  onMeasure: () => void;
  /** `null` for a visitor. */
  onEdit: (() => void) | null;
  onShare: () => void;
};

/**
 * The pin's card, above it under the pointer or the keyboard: its type, name, site, depth, sightings, the
 * start of its description, and its icons: measure and link, with edit and « Je l'ai vue » between them for a diver. A
 * press elsewhere on the card reaches the marker, which opens the whole sheet.
 */
export function PinPreview({ color, icon, name, kind, place, depth, ...rest }: Props) {
  const { note, sighting, onMeasure, onEdit, onShare } = rest;
  const seen = seenButton(sighting);
  return (
    <span className="pin-marker-preview">
      <span className="pin-sheet-head" aria-hidden="true">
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
      <span aria-hidden="true">
        <CardDepth depth={depth} badge={sighting.badge} />
      </span>
      {note && (
        <span className="card-note" aria-hidden="true">
          {note}
        </span>
      )}
      <span className="pin-preview-actions">
        <IconButton icon="ruler" name={text.mapMenu.measureFrom} onPress={onMeasure} />
        {onEdit && <IconButton icon="edit" name={text.pins.edit} onPress={onEdit} />}
        {seen && <IconButton {...seen} />}
        <IconButton icon="link" name={text.share.button} onPress={onShare} />
      </span>
    </span>
  );
}
