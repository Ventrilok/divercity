import { expect, it } from "vitest";
import { NO_FACTS, type Site } from "../data/site-row";
import { rebased } from "./rebased-form";
import {
  CLOSED,
  draftChanged,
  entryFollowed,
  startEdit,
  startMove,
  startNew,
} from "./site-panel-state";

const before: Site = {
  id: "s1",
  lakeId: null,
  name: "Vaumarcus",
  description: "",
  entry: { lat: 46.88, lon: 6.76 },
  facts: NO_FACTS,
  updatedAt: "2026-12-15T08:00:00+00:00",
  authorName: null,
};
/** Another diver's version, saved while the form was open. */
const after: Site = {
  ...before,
  lakeId: "neuchatel",
  description: "Entrée au port.",
  entry: { lat: 46.89, lon: 6.77 },
  facts: { ...NO_FACTS, byBoat: true, dangers: "Filets." },
};
const editing = startEdit(CLOSED, before);

it("takes the other diver's version of what this one left alone, and keeps what this one changed", () => {
  const typed = draftChanged(editing, {
    name: "Port",
    facts: { ...NO_FACTS, level: "beginner" },
  });
  expect(rebased(typed, before, after).form).toMatchObject({
    draft: {
      name: "Port",
      description: "Entrée au port.",
      entry: after.entry,
      facts: { ...NO_FACTS, level: "beginner", byBoat: true, dangers: "Filets." },
      lakeId: "neuchatel",
    },
    lakeFrom: after.entry,
  });
});

it("keeps an entry this diver moved", () => {
  const point = { lat: 47, lon: 7 };
  const moved = entryFollowed(startMove(editing), point);
  expect(rebased(moved, before, after).form?.draft.entry).toEqual(point);
});

it("leaves a new site's form alone", () => {
  const creating = startNew(CLOSED);
  expect(rebased(creating, before, after)).toBe(creating);
});
