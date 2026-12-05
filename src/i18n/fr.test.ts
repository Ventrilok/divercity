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
