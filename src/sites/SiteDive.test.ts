import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NO_FACTS, type Site, type SiteFacts } from "../data/site-row";
import { fr } from "../i18n/fr";
import { SiteAccess } from "./SiteAccess";
import { SiteDive } from "./SiteDive";

const words = fr.sites.facts;
const siteWith = (facts: Partial<SiteFacts>): Site => ({
  id: "boudry",
  name: "Boudry plage",
  description: "",
  lakeId: null,
  facts: { ...NO_FACTS, ...facts },
  entry: { lat: 46.94897, lon: 6.87079 },
  updatedAt: "2026-12-20T10:00:00+00:00",
  authorName: null,
});
const dive = (facts: Partial<SiteFacts>, slot?: string) =>
  renderToStaticMarkup(createElement(SiteDive, { site: siteWith(facts) }, slot));
const access = (facts: Partial<SiteFacts>, slot?: string) =>
  renderToStaticMarkup(createElement(SiteAccess, { site: siteWith(facts), lake: null }, slot));
/** The words drawn, a bar between two elements. */
const wordsOf = (html: string) =>
  html
    .replaceAll("&#x27;", "'")
    .replace(/<[^>]+>/g, "|")
    .replace(/\s*\|[\s|]*/g, "|");

describe("SiteDive", () => {
  it("gives the level and its definition, the way in, then the dangers", () => {
    const { name, definition } = words.levels.intermediate;
    const facts = { level: "intermediate", fromShore: true, byBoat: true } as const;
    expect(wordsOf(dive({ ...facts, entryNote: "À gauche.", dangers: "Bateaux." }))).toBe(
      `|Pour plonger ici|Difficulté|${name}|Pourquoi\u00a0?|${definition}|Mise à l'eau|Du bord · En bateau|À gauche.|Dangers|Bateaux.|`,
    );
  });

  it("leaves out each fact not filled in, a text of spaces included", () => {
    expect(wordsOf(dive({ byBoat: true, dangers: " \n" }))).toBe(
      "|Pour plonger ici|Mise à l'eau|En bateau|",
    );
    expect(wordsOf(dive({ entryNote: "À gauche." }))).toBe(
      "|Pour plonger ici|Mise à l'eau|À gauche.|",
    );
    expect(wordsOf(dive({ level: "beginner" }))).not.toContain("Mise à l'eau|");
  });

  it("shows nothing without a level, a way in or dangers, unless more is put in it", () => {
    expect(dive({ accessNote: "Parking payant.", entryNote: " ", dangers: "\n" })).toBe("");
    expect(wordsOf(dive({}, "Interdictions"))).toBe("|Pour plonger ici|Interdictions|");
  });

  it("keeps a diver's text as text", () => {
    const html = dive({ dangers: "<script>alert(1)</script>\n<b>Filets</b>" });
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;\n&lt;b&gt;Filets&lt;/b&gt;");
  });
});

describe("SiteAccess", () => {
  it("puts the text on access and parking after the position, or leaves it out", () => {
    expect(wordsOf(access({ accessNote: "Parking payant." }, "Arrêt"))).toMatch(
      /^\|Y aller\|Coordonnées\|[^|]+\|Accès et parking\|Parking payant\.\|Arrêt\|$/,
    );
    expect(wordsOf(access({ accessNote: " " }))).not.toContain(words.accessNote);
  });
});
