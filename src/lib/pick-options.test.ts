import { describe, expect, it } from "vitest";
import { pickOptions } from "./pick-options";

const list = {
  first: { value: "", name: "Tous" },
  options: [
    { value: "leman", name: "Léman", names: ["Léman", "Genfersee"], group: "Lacs" },
    { value: "morat", name: "Lac de Morat", group: "Lacs" },
    { value: "orbe", name: "L'Orbe", group: "Rivières" },
    { value: "morge", name: "Morge", group: "Rivières" },
  ],
  last: { value: "_none", name: "Pas dans la liste" },
};
const offered = (typed: string) => pickOptions(list, typed).map(({ value }) => value);

describe("pickOptions", () => {
  it("offers everything while nothing is typed", () => {
    expect(offered(" ")).toEqual(["", "leman", "morat", "orbe", "morge", "_none"]);
  });

  it("keeps what matches in any name, whatever the accents and capitals, and always the last one", () => {
    expect(offered("LEM")).toEqual(["leman", "_none"]);
    expect(offered("genfer")).toEqual(["leman", "_none"]);
    expect(offered("zzz")).toEqual(["_none"]);
  });

  it("keeps the groups together, though another group has the better match", () => {
    expect(offered("mor")).toEqual(["morat", "morge", "_none"]);
  });
});
