import { describe, expect, it } from "vitest";
import { NO_FACTS } from "../data/site-row";
import { CLOSED, openSite, startEdit, startNew, toggleFold } from "../sites/site-panel-state";
import { shownPlace } from "./shown-place";

const point = { lat: 46.95, lon: 6.87 };
const site = {
  id: "plage",
  lakeId: null,
  facts: NO_FACTS,
  name: "Plage",
  description: "",
  entry: { lat: 46.96, lon: 6.88 },
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
};
const noPin = { form: null, sheet: null, open: false };
const noSite = { site: null, state: CLOSED };
const sheet = { pin: { id: "wreck", point } };
const form = { editor: { pinId: "wreck", draft: { point } } };

describe("shownPlace", () => {
  it("is nothing with no pin and no site, or with a new site before the map gives its entry", () => {
    expect(shownPlace(noPin, noSite)).toBeNull();
    expect(shownPlace(noPin, { site: null, state: startNew(CLOSED) })).toBeNull();
  });

  it("is the pin, under a new key for its card, its sheet and its form", () => {
    const card = shownPlace({ ...noPin, sheet }, noSite);
    expect(card).toMatchObject({ point, marker: "pin" });
    const whole = shownPlace({ ...noPin, sheet, open: true }, noSite);
    const editing = shownPlace({ ...noPin, form, open: true }, noSite);
    expect(new Set([card?.key, whole?.key, editing?.key]).size).toBe(3);
  });

  it("is the site, under a new key for its card, its sheet and its form", () => {
    const keys = [
      openSite(CLOSED, site.id),
      toggleFold(openSite(CLOSED, site.id)),
      startEdit(openSite(CLOSED, site.id), site),
    ].map((state) => {
      const shown = shownPlace(noPin, { site, state });
      expect(shown).toMatchObject({ point: site.entry, marker: "site" });
      return shown?.key;
    });
    expect(new Set(keys).size).toBe(3);
  });
});
