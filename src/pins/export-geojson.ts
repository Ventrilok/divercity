import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import { wgs84ToLv95 } from "../lib/coords";
import { roundDepthM } from "../lib/format";

function round6(degrees: number): number {
  return Number(degrees.toFixed(6));
}

function feature(pin: Pin) {
  const lv95 = wgs84ToLv95(pin.point);
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [round6(pin.point.lon), round6(pin.point.lat)] },
    properties: {
      id: pin.id,
      name: pin.name,
      type: pin.type,
      depth_m: pin.depthM === null ? null : roundDepthM(pin.depthM),
      depth_typed: pin.depthTyped,
      note: pin.note,
      lv95_e: Math.round(lv95.e),
      lv95_n: Math.round(lv95.n),
      updated_at: pin.updatedAt,
    },
  };
}

export function pinsGeoJson(pins: readonly Pin[]): string {
  return JSON.stringify({
    type: "FeatureCollection",
    attribution: text.export.attribution,
    features: pins.map(feature),
  });
}
