import type { DepthSource, PinType } from "../data/pin-row";
import type { Wgs84 } from "../lib/coords";

/** A point chosen on the map, with the depth the model gives there. */
export type Place = { point: Wgs84; depthM: number | null };

export type PinDraft = {
  name: string;
  type: PinType | "";
  point: Wgs84;
  depthText: string;
  depthSource: DepthSource | null;
  note: string;
};

export function newDraft(place: Place): PinDraft {
  const tenths = place.depthM === null ? 0 : Math.round(place.depthM * 10);
  const hasDepth = tenths >= 1;
  return {
    name: "",
    type: "",
    point: place.point,
    depthText: hasDepth ? (tenths / 10).toFixed(1) : "",
    depthSource: hasDepth ? "model" : null,
    note: "",
  };
}
