import { describe, expect, it } from "vitest";
import { fr } from "./fr";

describe("fr.pins.modified", () => {
  it("names the author when there is one", () => {
    expect(fr.pins.modified("5 décembre 2026", "Marin")).toBe(
      "Modifiée le 5 décembre 2026 par Marin",
    );
  });

  it("leaves the author out when unknown", () => {
    expect(fr.pins.modified("5 décembre 2026", null)).toBe("Modifiée le 5 décembre 2026");
  });
});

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
