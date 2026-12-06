import type { Pin, PinType } from "../data/pin-row";
import type { Wgs84 } from "../lib/coords";
import { fr } from "../i18n/fr";
import { NEW_PIN_COLOR, type PinIcon } from "../lib/pin-look";
import { PIN_COLORS, PIN_ICONS, PIN_TYPE_LABELS } from "./pin-types";

export type MarkerSpec = {
  id: string;
  point: Wgs84;
  color: string;
  icon: PinIcon;
  name: string;
  label: string;
  selected: boolean;
};

/** The pin being edited, or null for a new pin; its marker follows the draft. */
export type DraftMarker = { pinId: string | null; point: Wgs84; type: PinType | "" };

export function pinMarkers(
  pins: readonly Pin[],
  selectedId: string | null,
  draft: DraftMarker | null,
  placing: "new" | "move" | null,
): MarkerSpec[] {
  // While a pin is moved, the fixed pin on the map stands for it.
  if (placing === "move" && draft !== null) {
    const rest = pins.filter((pin) => pin.id !== draft.pinId);
    return pinMarkers(rest, selectedId, null, null);
  }
  const markers = pins.map((pin) => {
    const edited = draft !== null && pin.id === draft.pinId;
    return {
      id: pin.id,
      point: edited ? draft.point : pin.point,
      color: PIN_COLORS[pin.type],
      icon: PIN_ICONS[pin.type],
      name: pin.name,
      label: `${pin.name}, ${PIN_TYPE_LABELS[pin.type]}`,
      selected: edited || pin.id === selectedId,
    };
  });
  if (draft === null || draft.pinId !== null) return markers;
  const newPin: MarkerSpec = {
    id: "draft",
    point: draft.point,
    color: draft.type === "" ? NEW_PIN_COLOR : PIN_COLORS[draft.type],
    icon: draft.type === "" ? "plus" : PIN_ICONS[draft.type],
    name: fr.editor.draftMarker,
    label: fr.editor.draftMarker,
    selected: true,
  };
  return [...markers, newPin];
}
