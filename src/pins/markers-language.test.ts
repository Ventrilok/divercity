import { afterEach, describe, expect, it, vi } from "vitest";
import type { Pin } from "../data/pin-row";
import { setLanguage } from "../i18n/text";
import { pinMarkers } from "./markers";

// A second text under the only key there is, so a switch shows while French is the one language.
vi.mock("../i18n/languages", async (importOriginal) => {
  const real = await importOriginal<typeof import("../i18n/languages")>();
  const switched = { ...real.LANGUAGES.fr.pinTypes, wreck: "Wreck" };
  return { ...real, LANGUAGES: { fr: { ...real.LANGUAGES.fr, pinTypes: switched } } };
});

const wreck: Pin = {
  id: "p1",
  siteId: "boudry",
  name: "Lake wreck",
  type: "wreck",
  point: { lat: 46.95, lon: 6.85 },
  depthM: null,
  depthTyped: false,
  note: "",
  updatedAt: "2026-12-05T10:00:00+00:00",
  authorName: null,
  createdBy: null,
};

describe("pinMarkers after a language switch", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("names the pin's type in the new language", () => {
    expect(pinMarkers([wreck], null, null, null)[0]?.kind).toBe("Épave");
    vi.stubGlobal("document", { documentElement: { lang: "" } });
    vi.stubGlobal("localStorage", { setItem: vi.fn() });
    setLanguage("fr");
    const [marker] = pinMarkers([wreck], null, null, null);
    expect(marker?.kind).toBe("Wreck");
    expect(marker?.label).toBe("Lake wreck, Wreck");
  });
});
