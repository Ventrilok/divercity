import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Place } from "../data/places-repository";
import type { Wgs84 } from "../lib/coords";
import { SiteEmergency } from "./SiteEmergency";
import type { NearbyPlaces } from "./useNearbyPlaces";

const BOUDRY = { lat: 46.9524, lon: 6.8738 };
const EVIAN = { lat: 46.4015, lon: 6.5885 };
const SWISS_CALLS = [
  ["tel:144", "144 Ambulance"],
  ["tel:1414", "1414 Rega"],
];

const nearby = (status: NearbyPlaces["status"], places: Place[] = []): NearbyPlaces => ({
  status,
  places,
  retry: () => {},
});
const draw = (point: Wgs84, state: NearbyPlaces) =>
  renderToStaticMarkup(createElement(SiteEmergency, { point, nearby: state }));
/** Each number called, and its words. */
const callsIn = (html: string) =>
  [...html.matchAll(/<a [^>]*href="(tel:[^"]+)"[^>]*>(.*?)<\/a>/g)].map(
    ([, href = "", words = ""]) => [href, words.replace(/<[^>]+>/g, "")],
  );
/** What follows the numbers, a bar between two elements. */
const afterCalls = (html: string) =>
  html
    .replaceAll("&#x27;", "'")
    .replace(/^.*Rega/, "")
    .replace(/<[^>]+>/g, "|")
    .replace(/\s*\|[\s|]*/g, "|");

const aed: Place = {
  kind: "defibrillator",
  name: "Réception de l'hôtel\nà gauche",
  openingHours: "24/7",
  point: { lat: 46.95, lon: 6.87 },
  distanceM: 123.4,
  collectedOn: "2026-12-28",
};
const WAY = "S'y rendre (Google Maps)";
const SOURCE = "Distances à vol d'oiseau. Source\u00a0:|OpenStreetMap|, décembre 2026.|";

describe("SiteEmergency", () => {
  it("calls the ambulance and Rega in Switzerland, while the places load or cannot be read too", () => {
    for (const status of ["loading", "failed", "loaded"] as const) {
      expect(callsIn(draw(BOUDRY, nearby(status)))).toEqual(SWISS_CALLS);
    }
  });

  it("calls 112 elsewhere", () => {
    expect(callsIn(draw(EVIAN, nearby("failed")))).toEqual([["tel:112", "112 Urgences"]]);
  });

  it("gives the defibrillator, its written location and its hours, and the source", () => {
    expect(afterCalls(draw(BOUDRY, nearby("loaded", [aed])))).toBe(
      `|Défibrillateur|120 m|${aed.name}|Jour et nuit|${WAY}|${SOURCE}`,
    );
  });

  it("keeps a defibrillator whose hours are unknown, and leaves the source to « Y aller »", () => {
    const unknown = { ...aed, name: "", openingHours: null };
    const places = [unknown, { ...unknown, kind: "parking" as const }];
    expect(afterCalls(draw(BOUDRY, nearby("loaded", places)))).toBe(
      `|Défibrillateur|120 m|Horaires inconnus|${WAY}|`,
    );
  });

  it("says that the places could not be read, with « Réessayer », and nothing when there are none", () => {
    expect(afterCalls(draw(BOUDRY, nearby("failed")))).toMatch(
      /^\|Les lieux proches [^|]+ n'ont pas pu être lus\.\|Réessayer\|$/,
    );
    expect(afterCalls(draw(BOUDRY, nearby("loaded")))).toBe("|");
    expect(afterCalls(draw(BOUDRY, nearby("loading")))).toBe("|");
  });
});
