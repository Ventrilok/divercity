import type { Pin } from "../data/pin-row";
import type { Wgs84 } from "../lib/coords";
import { PIN_COLORS, PIN_TYPE_LABELS } from "./pin-types";

export type MarkerSpec = {
  id: string;
  point: Wgs84;
  color: string;
  name: string;
  label: string;
  selected: boolean;
};

export function pinMarkers(pins: readonly Pin[], selectedId: string | null): MarkerSpec[] {
  return pins.map((pin) => ({
    id: pin.id,
    point: pin.point,
    color: PIN_COLORS[pin.type],
    name: pin.name,
    label: `${pin.name}, ${PIN_TYPE_LABELS[pin.type]}`,
    selected: pin.id === selectedId,
  }));
}
