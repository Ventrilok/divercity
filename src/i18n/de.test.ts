import { describe, expect, it } from "vitest";
import { de } from "./de";
import { fr } from "./fr";

// Texts that are the same word in both languages.
const SAME_IN_BOTH = new Set([
  "appName",
  "readout/noDepth",
  "mapMenu/shareTitle",
  "pinTypes/statue",
  "pinTypes/relief",
  "screens/titles/profile",
  "locate/dismiss",
  "position/format/lv95",
  "position/format/lv03",
]);
// The long pages have their own test.
const LONG_PAGES = new Set(["about", "contact", "privacy", "terms"]);

/** Every string of `text` with its path; functions are covered one by one below. */
function stringLeaves(text: object, path = ""): [string, string][] {
  return Object.entries(text).flatMap(([key, value]): [string, string][] => {
    const at = path ? `${path}/${key}` : key;
    if (typeof value === "string") return [[at, value]];
    if (typeof value === "object" && value !== null) return stringLeaves(value, at);
    return [];
  });
}

const french = new Map(stringLeaves(fr));

describe("de", () => {
  it("translates every string of the interface", () => {
    const untranslated = stringLeaves(de)
      .filter(([path]) => !LONG_PAGES.has(path.replace(/\/.*/, "")) && !SAME_IN_BOTH.has(path))
      .filter(([path, text]) => text === french.get(path))
      .map(([path]) => path);
    expect(untranslated).toEqual([]);
  });

  it("names the author of a change when there is one", () => {
    expect(de.pins.modified("5. Dezember 2026", "Marin")).toBe(
      "Geändert am 5. Dezember 2026 von Marin",
    );
    expect(de.pins.modified("5. Dezember 2026", null)).toBe("Geändert am 5. Dezember 2026");
    expect(de.sites.modified("5. Dezember 2026", null)).toBe("Geändert am 5. Dezember 2026");
  });

  it("names the changed fields in parentheses, or drops them", () => {
    expect(de.editor.changed("Name, Notiz")).toContain(
      "bearbeitet haben (Name, Notiz). Ihre Eingabe",
    );
    expect(de.editor.changed("")).toContain("bearbeitet haben. Ihre Eingabe bleibt erhalten");
  });

  it("quotes the menu path to add a site as the menu shows it", () => {
    expect(de.editor.noSite).toContain(`«+ ${de.add.button}» › «${de.add.site}»`);
  });

  it("counts pins in the singular for one and the plural otherwise", () => {
    expect(de.sites.pinCount(0)).toBe("Keine Pins");
    expect(de.sites.pinCount(1)).toBe("1 Pin");
    expect(de.sites.pinCount(3)).toBe("3 Pins");
    expect(de.sites.seePins(1)).toBe("Pin ansehen");
    expect(de.sites.seePins(3)).toBe("3 Pins ansehen");
    expect(de.sites.group(3)).toBe("3 Tauchplätze");
    expect(de.sites.groupLabel(3, 45)).toBe("3 Tauchplätze, 45 Pins, vergrössern");
    expect(de.sites.groupLabel(3, 1)).toBe("3 Tauchplätze, 1 Pin, vergrössern");
    expect(de.sites.groupLabel(3, 0)).toBe("3 Tauchplätze, vergrössern");
    expect(de.sites.stranded(1)).toBe("1 Pin wäre mehr als 1\u00a0km vom neuen Einstieg entfernt.");
    expect(de.pinsPage.summary("Boudry plage", 1)).toBe("Boudry plage · 1 Pin");
    expect(de.pinsPage.summary("Boudry plage", 4)).toBe("Boudry plage · 4 Pins");
    expect(de.authPage.pictureText("Boudry plage", 1)).toMatch(/^Boudry plage · 1 Pin · Tiefen/);
    expect(de.sightings.byDivers(1)).toBe("von 1 Taucher");
    expect(de.sightings.byDivers(4)).toBe("von 4 Tauchern");
  });

  it("translates the remaining sentences built from values", () => {
    expect(de.welcome.title("Marin")).toBe("Willkommen bei DiverCity, Marin!");
    expect(de.welcome.title(null)).toBe("Willkommen bei DiverCity!");
    expect(de.mapMenu.pinLabel("Epave")).toBe("Aktionen für «Epave»");
    expect(de.measure.bearing("120°", "300°")).toBe("Magnetkurs 120°, Rückkurs 300°");
    expect(de.theme.label("Hell")).toBe("Design: Hell");
  });

  it("uses Swiss spelling and no space inside quotation marks", () => {
    const texts = stringLeaves(de).filter(([path]) => !LONG_PAGES.has(path.replace(/\/.*/, "")));
    expect(texts.filter(([, text]) => text.includes("ß"))).toEqual([]);
    expect(texts.filter(([, text]) => /«\s|\s»/.test(text))).toEqual([]);
  });
});
