import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { Lake } from "../data/lake-row";
import { fr } from "../i18n/fr";
import { CLOSED, startNew } from "./site-panel-state";
import type { LakesState } from "./useLakes";
import { optionsOf, WaterBodyField } from "./WaterBodyField";

const body = (name: string, kind: Lake["kind"]): Lake => ({
  id: name,
  name,
  names: { fr: name, de: null, en: null },
  kind,
  tilesUrl: null,
  bounds: null,
});
const lakes = [
  body("Sarine", "river"),
  body("Morat", "lake"),
  body("Orbe", "river"),
  body("Égelsee", "lake"),
];

const drawn = (status: LakesState["status"]) => {
  const { form } = startNew(CLOSED);
  if (!form) throw new Error("No form");
  const state = {
    status,
    lakes: status === "loaded" ? lakes : [],
    retry: () => {},
    reload: async () => {},
  };
  return renderToStaticMarkup(
    createElement(WaterBodyField, { form, lakes: state, onChange: () => {} }),
  );
};

it("groups the water bodies by kind and sorts them by name", () => {
  expect(optionsOf(lakes).map(({ group, name }) => `${group} ${name}`)).toEqual([
    "Lacs Égelsee",
    "Lacs Morat",
    "Rivières Orbe",
    "Rivières Sarine",
  ]);
});

it("says that the list is being read, or that it cannot be and offers to try again", () => {
  expect(drawn("loading")).toContain(`placeholder="${fr.sites.lakeReading}"`);
  expect(drawn("loading")).not.toContain(fr.pins.retry);
  expect(drawn("failed")).toContain(fr.pins.retry);
  expect(drawn("failed")).not.toContain("<input");
});
