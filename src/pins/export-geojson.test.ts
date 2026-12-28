import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { pinsGeoJson } from "./export-geojson";

const PIN: Pin = {
  id: "p1",
  siteId: "boudry",
  name: '=Épave; "la grande"',
  type: "wreck",
  point: { lat: 46.952388, lon: 6.873768 },
  depthM: 12.5,
  depthTyped: false,
  note: "Ligne 1\nLigne 2",
  updatedAt: "2026-12-05T23:30:00+00:00",
  authorName: "Marin",
  createdBy: null,
};

describe("pinsGeoJson", () => {
  it("writes a GeoJSON collection", () => {
    expect(JSON.parse(pinsGeoJson([PIN]))).toEqual({
      type: "FeatureCollection",
      attribution: fr.export.attribution,
      features: [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [6.873768, 46.952388] },
          properties: {
            id: "p1",
            name: PIN.name,
            type: "wreck",
            depth_m: 13,
            depth_typed: false,
            note: PIN.note,
            lv95_e: 2557001,
            lv95_n: 1200301,
            updated_at: "2026-12-05T23:30:00+00:00",
          },
        },
      ],
    });
  });

  it("says when a diver gave the depth", () => {
    const parsed: unknown = JSON.parse(pinsGeoJson([{ ...PIN, depthTyped: true }]));
    expect(parsed).toMatchObject({ features: [{ properties: { depth_typed: true } }] });
  });

  it("rounds coordinates to 6 decimals", () => {
    const pin = { ...PIN, point: { lat: 46.95238849, lon: 6.87376851 } };
    const parsed: unknown = JSON.parse(pinsGeoJson([pin]));
    expect(parsed).toMatchObject({
      features: [{ geometry: { coordinates: [6.873769, 46.952388] } }],
    });
  });
});
