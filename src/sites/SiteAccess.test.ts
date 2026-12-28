import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Place } from "../data/places-repository";
import { NO_FACTS } from "../data/site-row";
import { SiteAccess } from "./SiteAccess";

const place = (kind: Place["kind"], changed: Partial<Place> = {}): Place => ({
  kind,
  name: "",
  openingHours: null,
  point: { lat: 46.95, lon: 6.87 },
  distanceM: 154,
  collectedOn: "2026-12-28",
  ...changed,
});
const access = (accessNote: string, places: readonly Place[]) =>
  renderToStaticMarkup(
    createElement(SiteAccess, {
      site: {
        id: "boudry",
        name: "Boudry plage",
        description: "",
        lakeId: null,
        facts: { ...NO_FACTS, accessNote },
        entry: { lat: 46.94897, lon: 6.87079 },
        updatedAt: "2026-12-20T10:00:00+00:00",
        authorName: null,
      },
      lake: null,
      places,
    }),
  );
/** The words after the position, a bar between two elements. */
const wordsOf = (html: string) =>
  html
    .replaceAll("&#x27;", "'")
    .replace(/<[^>]+>/g, "|")
    .replace(/\s*\|[\s|]*/g, "|")
    .replace(/^\|Y aller\|Coordonnées\|[^|]+/, "");
const SOURCE = "Distances à vol d'oiseau. Source\u00a0:|OpenStreetMap|, décembre 2026.|";
const WAY = "S'y rendre (Google Maps)";

describe("SiteAccess", () => {
  it("shares one line between the parking place and the text on it, or shows either alone", () => {
    const parking = place("parking");
    expect(wordsOf(access("Payant.", []))).toBe("|Accès et parking|Payant.|");
    expect(wordsOf(access(" ", [parking]))).toBe(`|Parking|150 m|${WAY}|${SOURCE}`);
    expect(wordsOf(access("Payant.", [parking]))).toBe(`|Parking|150 m|${WAY}|Payant.|${SOURCE}`);
  });

  it("adds the stop, then the toilets, with the hours when known", () => {
    const toilets = place("toilets", { openingHours: "24/7", distanceM: 88 });
    const stop = place("stop", { name: "Boudry, Littorail", distanceM: 420 });
    expect(wordsOf(access("", [toilets, stop]))).toBe(
      `|Transports publics|420 m|Boudry, Littorail|${WAY}|Toilettes|90 m|Jour et nuit|${WAY}|${SOURCE}`,
    );
  });

  it("leaves the defibrillator, and a source for it alone, to the emergency numbers", () => {
    expect(wordsOf(access("", [place("defibrillator")]))).toBe("|");
  });

  it("opens the way in Google Maps, in a new tab", () => {
    const html = access("", [place("parking")]).replaceAll("&amp;", "&");
    expect(html).toContain(
      'href="https://www.google.com/maps/dir/?api=1&destination=46.95000,6.87000" target="_blank" rel="noopener noreferrer"',
    );
    expect(html).toContain('href="https://www.openstreetmap.org/copyright"');
  });

  it("keeps a place's name as text", () => {
    expect(access("", [place("stop", { name: "<b>Gare</b>" })])).toContain(
      "&lt;b&gt;Gare&lt;/b&gt;",
    );
  });
});
