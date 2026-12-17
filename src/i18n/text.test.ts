import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fr } from "./fr";
import { LANGUAGES } from "./languages";
import { setLanguage, text, useLanguage } from "./text";

// A second text under the only key there is, so a switch shows while French is the one language.
vi.mock("./languages", async (importOriginal) => {
  const real = await importOriginal<typeof import("./languages")>();
  return { ...real, LANGUAGES: { fr: { ...real.LANGUAGES.fr, appName: "Switched" } } };
});

function LanguageProbe() {
  return useLanguage();
}

describe("setLanguage", () => {
  beforeEach(() => {
    vi.stubGlobal("document", { documentElement: { lang: "" } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("switches the text, the page's language and the hook's value", () => {
    vi.stubGlobal("localStorage", { setItem: vi.fn() });
    expect(text).toBe(fr);
    setLanguage("fr");
    expect(text).toBe(LANGUAGES.fr);
    expect(text.appName).toBe("Switched");
    expect(document.documentElement.lang).toBe("fr");
    expect(renderToStaticMarkup(createElement(LanguageProbe))).toBe("fr");
    expect(localStorage.setItem).toHaveBeenCalledWith("divercity.language", "fr");
  });

  it("still switches when the device refuses to store the choice", () => {
    vi.stubGlobal("localStorage", {
      setItem: () => {
        throw new Error("refused");
      },
    });
    expect(() => setLanguage("fr")).not.toThrow();
    expect(document.documentElement.lang).toBe("fr");
  });
});
