import { describe, expect, it } from "vitest";
import { searchNames } from "./search-names";

const found = (names: string[], query: string) =>
  searchNames(
    names.map((name) => ({ name })),
    query,
  ).map(({ name }) => name);

describe("searchNames", () => {
  it.each([
    ["epa", "Épave du Bouvreuil"],
    ["BOUV", "Épave du Bouvreuil"],
    ["d’ag", "Lac d'Ägeri"],
    ["d'ag", "Lac d’Ägeri"],
    ["coeur", "Cœur"],
    [" du  bouv", "Épave du Bouvreuil"],
  ])("finds, for « %s », « %s »", (query, name) => {
    expect(found([name, "Autre"], query)).toEqual([name]);
  });

  it("puts the names that start with the text first, each part in alphabetical order", () => {
    expect(found(["La Barque", "Barque 10", "Barque 2"], "bar")).toEqual([
      "Barque 2",
      "Barque 10",
      "La Barque",
    ]);
  });

  it("finds nothing for an empty text", () => {
    expect(found(["Barque"], "")).toEqual([]);
    expect(found(["Barque"], "  ")).toEqual([]);
  });

  it("keeps every item of the same name", () => {
    expect(found(["Barque", "Barque", "Barque", "Barque"], "barque")).toHaveLength(4);
  });

  it("finds an item by any of its names, those that start with the text first", () => {
    const morat = { name: "Lac de Morat", names: ["Lac de Morat", "Murtensee"] };
    const leman = { name: "Léman", names: ["Léman", "Genfersee", "Lake Geneva"] };
    const foundBy = (query: string) => searchNames([morat, leman], query, ({ names }) => names);
    expect(foundBy("genf")).toEqual([leman]);
    expect(foundBy("see")).toEqual([morat, leman]);
    expect(foundBy("la")).toEqual([morat, leman]);
    expect(foundBy("lem")).toEqual([leman]);
    expect(foundBy("m")).toEqual([morat, leman]);
  });
});
