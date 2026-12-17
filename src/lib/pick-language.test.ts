import { describe, expect, it } from "vitest";
import { pickLanguage } from "./pick-language";

const ALL = ["fr", "de", "en"] as const;

describe("pickLanguage", () => {
  it("follows the first browser language on offer", () => {
    expect(pickLanguage(null, ["de-CH", "fr"], ALL)).toBe("de");
  });

  it("falls back to English when no browser language is on offer", () => {
    expect(pickLanguage(null, ["it-CH"], ALL)).toBe("en");
  });

  it("keeps the language chosen on this device over the browser's", () => {
    expect(pickLanguage("fr", ["de"], ALL)).toBe("fr");
  });

  it("ignores a stored value that is no language on offer", () => {
    expect(pickLanguage("xx", ["fr-CH"], ALL)).toBe("fr");
  });

  it("falls back to French while it is the only language", () => {
    expect(pickLanguage(null, ["it-CH"], ["fr"])).toBe("fr");
  });
});
