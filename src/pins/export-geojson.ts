import type { Pin } from "../data/pin-row";
// The export is a data file: its words stay French, whatever the interface language.
import { fr } from "../i18n/fr";
import { wgs84ToLv95 } from "../lib/coords";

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
      depth_m: pin.depthM,
      depth_source: pin.depthSource,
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
    attribution: fr.export.attribution,
    features: pins.map(feature),
  });
}
