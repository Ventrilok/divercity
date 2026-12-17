import { describe, expect, it } from "vitest";
import { languageOnSignIn } from "./sign-in-language";

const OFFERED = ["fr", "de", "en"] as const;

describe("languageOnSignIn", () => {
  it("shows the language saved with the account", () => {
    expect(languageOnSignIn("de", "fr", OFFERED)).toEqual({ show: "de" });
  });

  it("saves the language in use when the account has none", () => {
    expect(languageOnSignIn(null, "en", OFFERED)).toEqual({ save: "en" });
  });

  it("treats a saved language that is not on offer as none", () => {
    expect(languageOnSignIn("it", "fr", OFFERED)).toEqual({ save: "fr" });
  });
});
