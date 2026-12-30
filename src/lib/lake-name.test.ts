import { expect, it } from "vitest";
import { namedIn } from "./lake-name";

const constance = {
  id: "constance",
  name: "Lac de Constance",
  names: { fr: "Lac de Constance", de: "Bodensee", en: "Lake Constance" },
};
const orbe = { id: "orbe", name: "L'Orbe", names: { fr: "L'Orbe", de: null, en: null } };

it("names each water body in the language, in French where that name is missing", () => {
  const shown = (language: "fr" | "de" | "en") =>
    namedIn([constance, orbe], language).map(({ name }) => name);
  expect(shown("de")).toEqual(["Bodensee", "L'Orbe"]);
  expect(shown("en")).toEqual(["Lake Constance", "L'Orbe"]);
  expect(shown("fr")).toEqual(["Lac de Constance", "L'Orbe"]);
});

it("goes from one language to another, keeping everything else", () => {
  expect(namedIn(namedIn([constance], "de"), "fr")).toEqual([constance]);
});
