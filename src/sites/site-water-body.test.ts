import { describe, expect, it } from "vitest";
import type { Lake } from "../data/lake-row";
import { NO_FACTS, type Site } from "../data/site-row";
import {
  CLOSED,
  cancelMove,
  draftChanged,
  entryFollowed,
  lakeChosen,
  startEdit,
  startMove,
  startNew,
  writeEnded,
  type SiteForm,
  type SitePanelState,
} from "./site-panel-state";
import { fieldsOf, lakeElsewhere, mustChooseLake, shownLake } from "./site-water-body";
import type { LakesState } from "./useLakes";

const mapped = (id: string, west: number): Lake => ({
  id,
  name: id,
  names: { fr: id, de: null, en: null },
  kind: "lake",
  tilesUrl: `/tiles/${id}`,
  bounds: { west, east: west + 1, south: 46, north: 47 },
});
const orbe: Lake = { ...mapped("orbe", 0), kind: "river", tilesUrl: null, bounds: null };
const lakes = [mapped("morat", 7), mapped("neuchatel", 6), orbe];
const onNeuchatel = { lat: 46.5, lon: 6.5 };
const onMorat = { lat: 46.5, lon: 7.5 };
const offLakes = { lat: 45, lon: 9 };

const site: Site = {
  id: "s1",
  lakeId: "neuchatel",
  name: "Vaumarcus",
  description: "",
  entry: onNeuchatel,
  facts: { ...NO_FACTS, fromShore: true },
  updatedAt: "2026-12-15T08:00:00+00:00",
  authorName: null,
};
const newAt = (point: typeof onMorat) => entryFollowed(startNew(CLOSED), point);
const editing = startEdit(CLOSED, site);
const unfiled = startEdit(CLOSED, { ...site, lakeId: null });

function formOf({ form }: SitePanelState): SiteForm {
  if (!form) throw new Error("No form");
  return form;
}
const shown = (state: SitePanelState) => shownLake(formOf(state), lakes);
const elsewhere = (state: SitePanelState) => lakeElsewhere(formOf(state), lakes)?.id ?? null;
const lakeWritten = (state: SitePanelState, read = lakes) => fieldsOf(formOf(state), read)?.lakeId;
const mustChoose = (state: SitePanelState, status: LakesState["status"], read = lakes) =>
  mustChooseLake(formOf(state), { status, lakes: read, retry: () => {}, reload: async () => {} });

describe("shownLake", () => {
  it("follows the map on a new site until the diver chooses", () => {
    expect(shown(startNew(CLOSED))).toBeUndefined();
    expect(shown(newAt(onNeuchatel))).toBe("neuchatel");
    expect(shown(entryFollowed(newAt(onNeuchatel), onMorat))).toBe("morat");
    for (const choice of ["orbe", null]) {
      const chosen = lakeChosen(newAt(onNeuchatel), choice);
      expect(shown(entryFollowed(chosen, onMorat))).toBe(choice);
    }
  });

  it("suggests nothing on an existing site, and keeps its water body when the entry moves", () => {
    expect(shown(unfiled)).toBeUndefined();
    expect(shown(entryFollowed(startMove(editing), onMorat))).toBe("neuchatel");
  });
});

describe("lakeElsewhere", () => {
  it("names the mapped lake the entry has come onto since the choice, or since the form opened", () => {
    const chosen = lakeChosen(newAt(onNeuchatel), "orbe");
    expect(elsewhere(chosen)).toBeNull();
    expect(elsewhere(entryFollowed(chosen, onMorat))).toBe("morat");
    expect(elsewhere(entryFollowed(lakeChosen(newAt(offLakes), null), onMorat))).toBe("morat");
    const moved = entryFollowed(startMove(editing), onMorat);
    expect(elsewhere(moved)).toBe("morat");
    expect(elsewhere(cancelMove(moved, site))).toBeNull();
  });

  it("says nothing once the diver has chosen again, on the chosen lake, or off every mapped one", () => {
    const moved = entryFollowed(lakeChosen(newAt(onNeuchatel), "orbe"), onMorat);
    expect(elsewhere(lakeChosen(moved, null))).toBeNull();
    expect(elsewhere(entryFollowed(lakeChosen(newAt(offLakes), "morat"), onMorat))).toBeNull();
    expect(elsewhere(entryFollowed(startMove(editing), offLakes))).toBeNull();
    expect(elsewhere(entryFollowed(startMove(unfiled), onMorat))).toBeNull();
  });
});

describe("mustChooseLake", () => {
  it("asks for a choice on a new site with none, and on a chosen water body that is gone", () => {
    expect(mustChoose(newAt(offLakes), "loaded")).toBe(true);
    expect(mustChoose(newAt(onNeuchatel), "loaded")).toBe(false);
    expect(mustChoose(lakeChosen(newAt(offLakes), null), "loaded")).toBe(false);
    expect(mustChoose(lakeChosen(editing, "gone"), "loaded")).toBe(true);
    expect(mustChoose(unfiled, "loaded")).toBe(false);
  });

  it("holds only a new site while the list is read, and nothing once it has failed", () => {
    expect(mustChoose(newAt(onNeuchatel), "loading", [])).toBe(true);
    expect(mustChoose(editing, "loading", [])).toBe(false);
    expect(mustChoose(newAt(onNeuchatel), "failed", [])).toBe(false);
  });
});

describe("fieldsOf", () => {
  it("trims the name and keeps the description as typed", () => {
    const typed = { ...formOf(editing).draft, name: "  Port  ", description: " Ligne 1\nLigne 2 " };
    expect(fieldsOf(formOf(draftChanged(editing, typed)), lakes)).toEqual({
      name: "Port",
      description: " Ligne 1\nLigne 2 ",
      entry: onNeuchatel,
      facts: site.facts,
    });
  });

  it("has nothing to save before the map gives a new site's entry", () => {
    expect(fieldsOf(formOf(startNew(CLOSED)), lakes)).toBeNull();
  });

  it("writes a new site's water body, suggested, chosen or none", () => {
    expect(lakeWritten(newAt(onNeuchatel))).toBe("neuchatel");
    expect(lakeWritten(lakeChosen(newAt(onNeuchatel), "orbe"))).toBe("orbe");
    expect(lakeWritten(lakeChosen(newAt(onNeuchatel), null))).toBeNull();
    expect(lakeWritten(newAt(onNeuchatel), [])).toBeNull();
  });

  it("writes an existing site's water body only when the diver chose one", () => {
    expect(lakeWritten(entryFollowed(startMove(editing), onMorat))).toBeUndefined();
    expect(lakeWritten(editing, [])).toBeUndefined();
    expect(lakeWritten(lakeChosen(editing, "orbe"))).toBe("orbe");
    expect(lakeWritten(lakeChosen(editing, null))).toBeNull();
  });
});

it("drops a refused save's message once another water body is chosen", () => {
  const refused = writeEnded(lakeChosen(editing, "gone"), { status: "unknown-lake" });
  expect(refused.form?.draft.name).toBe("Vaumarcus");
  expect(lakeChosen(refused, "orbe").failure).toBeNull();
});

it("keeps the entry and the water body that change just as the diver types, before the form shows them", () => {
  const chosen = lakeChosen(entryFollowed(newAt(onNeuchatel), onMorat), "orbe");
  expect(draftChanged(chosen, { name: "Pont" }).form?.draft).toMatchObject({
    name: "Pont",
    entry: onMorat,
    lakeId: "orbe",
  });
});
