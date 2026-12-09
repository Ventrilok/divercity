import { describe, expect, it } from "vitest";
import { parseThemeChoice, resolveTheme } from "./theme-choice";

describe("parseThemeChoice", () => {
  it.each(["auto", "light", "dark"] as const)("keeps a stored « %s »", (stored) => {
    expect(parseThemeChoice(stored)).toBe(stored);
  });

  it.each([null, "", "sombre", "DARK"])("falls back to the device for %j", (stored) => {
    expect(parseThemeChoice(stored)).toBe("auto");
  });
});

describe("resolveTheme", () => {
  it("follows the device when the choice is automatic", () => {
    expect(resolveTheme("auto", true)).toBe("dark");
    expect(resolveTheme("auto", false)).toBe("light");
  });

  it("keeps a chosen theme whatever the device prefers", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});
