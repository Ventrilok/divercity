import { describe, expect, it } from "vitest";
import { en } from "./en";
import { fr } from "./fr";

describe("en.pins.modified", () => {
  it("names the author when there is one", () => {
    expect(en.pins.modified("5 December 2026", "Marin")).toBe("Edited on 5 December 2026 by Marin");
  });

  it("leaves the author out when unknown", () => {
    expect(en.pins.modified("5 December 2026", null)).toBe("Edited on 5 December 2026");
  });
});

describe("en.editor.changed", () => {
  it("names the changed fields in parentheses", () => {
    expect(en.editor.changed("name, note")).toContain("editing it (name, note). Your input");
  });

  it("drops the parentheses when no field differs", () => {
    expect(en.editor.changed("")).toContain("editing it. Your input is kept");
  });
});

describe("en.editor.noSite", () => {
  it("has the diver close the form first, as “+ Add” is hidden while it is open", () => {
    expect(en.editor.noSite).toContain("Close the form, then");
    expect(en.editor.noSite).toContain(`“+ ${en.add.button}” › “${en.add.site}”`);
  });
});

describe("English plurals", () => {
  it("counts one pin without an s, and none or many with one", () => {
    expect(en.sites.pinCount(0)).toBe("No pins");
    expect(en.sites.pinCount(1)).toBe("1 pin");
    expect(en.sites.pinCount(2)).toBe("2 pins");
    expect(en.sites.seePins(1)).toBe("See the pin");
    expect(en.sites.seePins(2)).toBe("See the 2 pins");
    expect(en.sites.group(3)).toBe("3 sites");
    expect(en.sites.groupLabel(3, 45)).toBe("3 sites, 45 pins, zoom in");
    expect(en.sites.groupLabel(3, 1)).toBe("3 sites, 1 pin, zoom in");
    expect(en.sites.groupLabel(3, 0)).toBe("3 sites, zoom in");
    expect(en.authPage.pictureText("Lake map", 0)).toContain("Lake map · 0 pins · ");
    expect(en.pinsPage.summary("Boudry", 1)).toBe("Boudry · 1 pin");
    expect(en.sightings.byDivers(1)).toBe("by 1 diver");
    expect(en.sightings.byDivers(4)).toBe("by 4 divers");
  });
});

// The long pages have their own test.
const FRENCH_PAGES = new Set(["about", "contact", "privacy", "terms"]);
// Words that are the same in both languages.
const SAME_IN_BOTH = new Set([
  "appName",
  "readout.noDepth",
  "mapMenu.shareTitle",
  "editor.type",
  "editor.note",
  "editor.site",
  "editor.fieldNames.type",
  "editor.fieldNames.position",
  "editor.fieldNames.note",
  "filters.legend",
  "filters.type",
  "pinTypes.structure",
  "pinTypes.statue",
  "pinsPage.columns.actions",
  "screens.titles.contact",
  "menu.label",
  "sites.description",
  "locate.dismiss",
  "position.format.lv95",
  "position.format.lv03",
]);

function strings(value: unknown, path: string, found: Map<string, string>) {
  if (typeof value === "string") found.set(path, value);
  else if (typeof value === "object" && value !== null)
    for (const [key, child] of Object.entries(value))
      strings(child, path ? `${path}.${key}` : key, found);
  return found;
}

describe("en", () => {
  it("leaves no French text in the interface", () => {
    const french = strings(fr, "", new Map());
    const english = strings(en, "", new Map());
    const untranslated = [...english].filter(
      ([path, text]) =>
        !FRENCH_PAGES.has(path.split(".")[0] ?? "") &&
        !SAME_IN_BOTH.has(path) &&
        text === french.get(path),
    );
    expect(untranslated).toEqual([]);
  });
});
