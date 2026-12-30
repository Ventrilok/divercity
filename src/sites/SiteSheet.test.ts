import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Lake } from "../data/lake-row";
import { NO_FACTS } from "../data/site-row";
import { SiteSheet, type SiteSheetProps } from "./SiteSheet";

// Reads the database, which a test does not have.
vi.mock("./useNearbyPlaces", () => ({
  useNearbyPlaces: () => ({ status: "loading", places: [], retry: () => {} }),
}));

const nothing = () => {};
const remove = {
  confirming: false,
  removing: false,
  onAsk: nothing,
  onKeep: nothing,
  onRemove: nothing,
};
const props: SiteSheetProps = {
  site: {
    id: "boudry",
    name: "Boudry plage",
    description: "",
    lakeId: null,
    facts: NO_FACTS,
    entry: { lat: 46.94897, lon: 6.87079 },
    updatedAt: "2026-12-20T10:00:00+00:00",
    authorName: "Test-01",
  },
  lake: null,
  deepest: null,
  pinCount: 0,
  pinsLink: null,
  actions: { onEdit: nothing, onMove: nothing, remove },
  invite: false,
  failure: null,
  onClose: nothing,
};

const lake: Lake = {
  id: "neuchatel",
  name: "Lac de Neuchâtel",
  names: { fr: "Lac de Neuchâtel", de: null, en: null },
  kind: "lake",
  tilesUrl: "/tiles/neuchatel",
  bounds: null,
};

/** The words of the sheet, a bar between two elements. */
const wordsOf = (changed: Partial<SiteSheetProps> = {}) =>
  renderToStaticMarkup(createElement(SiteSheet, { ...props, ...changed }))
    .replace(/<[^>]+>/g, "|")
    .replace(/\s*\|[\s|]*/g, "|");

describe("SiteSheet", () => {
  it("names the site's water above its name and under « Y aller », or leaves it out", () => {
    expect(wordsOf({ lake })).toMatch(
      /^\|Site de plongée, Lac de Neuchâtel\|Boudry plage\|.*\|Y aller\|Lac de Neuchâtel\|Coordonnées\|/,
    );
    expect(wordsOf()).toMatch(/^\|Site de plongée\|Boudry plage\|.*\|Y aller\|Coordonnées\|/);
  });

  it("says the kind of a river or a pond, and that a water body has no depth map", () => {
    const place = (changed: Partial<Lake>) =>
      wordsOf({ lake: { ...lake, ...changed } }).match(/\|Y aller(\|.*\|)Coordonnées/)?.[1];
    expect(place({ name: "La Sarine", kind: "river", tilesUrl: null })).toBe(
      "|La Sarine · Rivière|Pas de carte des profondeurs|",
    );
    expect(place({ name: "Gravière", kind: "pond" })).toBe("|Gravière · Étang|");
    expect(place({ tilesUrl: null })).toBe("|Lac de Neuchâtel|Pas de carte des profondeurs|");
  });

  it("says there is no pin and no depth, without a link", () => {
    expect(wordsOf()).toContain(
      "|Épingle la plus profonde|Aucune profondeur|Épingles|Aucune épingle|Y aller|",
    );
  });

  it("ends with the emergency numbers before the foot, even with nothing filled in", () => {
    expect(wordsOf()).toMatch(
      /\|En cas d&#x27;accident\|144\|Ambulance\|1414\|Rega\|Modifié le [^|]+\|par Test-01\|/,
    );
  });

  it("puts « Supprimer » at the foot, after the last change and its author", () => {
    expect(wordsOf()).toMatch(/\|Modifié le 20 décembre 2026\|par Test-01\|Supprimer\|$/);
    expect(wordsOf().match(/Supprimer/g)).toHaveLength(1);
  });

  it("says why a deletion was refused beside its question", () => {
    const asked = { onEdit: nothing, onMove: nothing, remove: { ...remove, confirming: true } };
    expect(wordsOf({ actions: asked, failure: { status: "in-use" } })).toMatch(
      /\|par Test-01\|Ce site a encore des épingles [^|]+\|Supprimer ce site[^|]+\|Garder\|Supprimer\|$/,
    );
  });
});
