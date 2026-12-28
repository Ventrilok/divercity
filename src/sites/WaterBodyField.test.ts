import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { Lake } from "../data/lake-row";
import { fr } from "../i18n/fr";
import { CLOSED, startNew } from "./site-panel-state";
import type { LakesState } from "./useLakes";
import { WaterBodyField } from "./WaterBodyField";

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

it("groups the water bodies by kind and sorts them by name, « not in the list » last", () => {
  const labels = [...drawn("loaded").matchAll(/<optgroup label="([^"]+)"|<option[^>]*>([^<]+)/g)];
  expect(labels.map(([, group, option]) => group ?? option?.replaceAll("&#x27;", "'"))).toEqual([
    fr.sites.lakeToChoose,
    "Lacs",
    "Égelsee",
    "Morat",
    "Rivières",
    "Orbe",
    "Sarine",
    fr.sites.lakeNotListed,
  ]);
});

it("says that the list is being read, or that it cannot be and offers to try again", () => {
  expect(drawn("loading")).toContain(fr.sites.lakeReading);
  expect(drawn("loading")).not.toContain(fr.pins.retry);
  expect(drawn("failed")).toContain(fr.pins.retry);
  expect(drawn("failed")).not.toContain("<select");
});
