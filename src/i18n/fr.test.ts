import { describe, expect, it } from "vitest";
import { fr } from "./fr";

describe("fr.editor.changed", () => {
  it("names the changed fields in parentheses", () => {
    expect(fr.editor.changed("nom, note")).toContain("l'éditiez (nom, note). Votre saisie");
  });

  it("drops the parentheses when no field differs", () => {
    expect(fr.editor.changed("")).toContain("l'éditiez. Votre saisie est gardée");
  });
});

describe("fr.editor.noSite", () => {
  it("has the diver close the form first, as « + Ajouter » is hidden while it is open", () => {
    expect(fr.editor.noSite).toContain("Fermez le formulaire, puis");
    expect(fr.editor.noSite).toContain(
      `«\u00a0+ ${fr.add.button}\u00a0» › «\u00a0${fr.add.site}\u00a0»`,
    );
  });
});

describe("a group of sites", () => {
  it("counts its sites and its shown pins, none left unsaid", () => {
    expect(fr.sites.group(3)).toBe("3 sites");
    expect(fr.sites.groupLabel(3, 45)).toBe("3 sites, 45 épingles, agrandir");
    expect(fr.sites.groupLabel(3, 1)).toBe("3 sites, 1 épingle, agrandir");
    expect(fr.sites.groupLabel(3, 0)).toBe("3 sites, agrandir");
  });
});
