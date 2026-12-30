import type { Pin, PinType } from "../data/pin-row";
import type { Wgs84 } from "../lib/coords";
import type { PinIcon } from "../lib/pin-look";
import { text } from "../i18n/text";
import { depthText } from "../ui/depth-text";
import { PIN_COLORS, PIN_ICONS } from "./pin-types";

export type MarkerSpec = {
  id: string;
  siteId: string;
  point: Wgs84;
  color: string;
  icon: PinIcon;
  name: string;
  label: string;
  /** What the preview shows, as the pin's sheet writes it: the type and the depth. */
  kind: string;
  depth: string | null;
  /** The same as a number, for a measure from or to the pin. */
  depthM: number | null;
  /** The pin's description, or empty: its start shows on the card. */
  note: string;
  createdBy: string | null;
  selected: boolean;
};

/**
 * The pin being edited, or null for a new pin; its marker follows the draft. A new pin has no marker of its own: its
 * form is open only while its point follows the map, under the mark at the centre.
 */
export type DraftMarker = { pinId: string | null; point: Wgs84; type: PinType | "" };

export function pinMarkers(
  pins: readonly Pin[],
  selectedId: string | null,
  draft: DraftMarker | null,
  placing: "new" | "move" | null,
): MarkerSpec[] {
  // While the form's point follows the map, the mark at its centre stands for the pin.
  if (placing !== null && draft !== null) {
    const rest = pins.filter((pin) => pin.id !== draft.pinId);
    return pinMarkers(rest, selectedId, null, null);
  }
  const markers = pins.map((pin) => {
    const edited = draft !== null && pin.id === draft.pinId;
    return {
      id: pin.id,
      siteId: pin.siteId,
      point: edited ? draft.point : pin.point,
      color: PIN_COLORS[pin.type],
      icon: PIN_ICONS[pin.type],
      name: pin.name,
      label: `${pin.name}, ${text.pinTypes[pin.type]}`,
      kind: text.pinTypes[pin.type],
      depth: pin.depthM === null ? null : depthText(pin),
      depthM: pin.depthM,
      note: pin.note.trim(),
      createdBy: pin.createdBy,
      selected: edited || pin.id === selectedId,
    };
  });
  return markers;
}
