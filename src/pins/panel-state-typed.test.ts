import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { NO_FACTS } from "../data/site-row";
import { draftFromPin } from "./draft";
import {
  INITIAL_PANEL,
  cancelEditor,
  openEditor,
  placed,
  pointTyped,
  selectPin,
  startPlacing,
  type PanelState,
} from "./panel-state";

const start = { lat: 46.9, lon: 6.8 };
const typed = { lat: 46.95, lon: 6.87 };
const sites = [
  {
    id: "start",
    lakeId: "neuchatel",
    facts: NO_FACTS,
    name: "Départ",
    entry: start,
    updatedAt: "",
    description: "",
    authorName: null,
  },
  {
    id: "typed",
    lakeId: "neuchatel",
    facts: NO_FACTS,
    name: "Saisi",
    entry: typed,
    updatedAt: "",
    description: "",
    authorName: null,
  },
];
const pin: Pin = {
  id: "wreck",
  siteId: "start",
  name: "Épave",
  type: "wreck",
  point: start,
  depthM: 5,
  depthTyped: false,
  note: "",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
  createdBy: null,
};

const draftOf = (state: PanelState) =>
  state.view.kind === "editor" ? state.view.editor.draft : null;

describe("typing a position in the form", () => {
  const form = placed(startPlacing(INITIAL_PANEL, "new"), { point: start, depthM: 3 }, sites);

  it("gives a new pin the typed point and its nearest site at once, without the old point's depth", () => {
    const draft = draftOf(pointTyped(form, typed, sites));
    expect(draft).toMatchObject({ point: typed, site: "typed" });
    expect(draft?.depthM).toBeUndefined();
  });

  it("takes the depth once the map reads it at the typed point", () => {
    const state = placed(pointTyped(form, typed, sites), { point: typed, depthM: 41.2 }, sites);
    expect(draftOf(state)).toMatchObject({ depthM: 41.2 });
  });

  it("asks the map to jump to the typed point, each time a new request", () => {
    const once = pointTyped(form, typed, sites);
    expect(once.focus).toEqual({ point: typed, key: 1, instant: true });
    expect(pointTyped(once, typed, sites).focus?.key).toBe(2);
  });

  it("moves a saved pin's point after « Déplacer », its site kept, its depth read again", () => {
    const moving = startPlacing(openEditor(selectPin(INITIAL_PANEL, pin), pin), "move");
    const state = pointTyped(moving, typed, sites);
    expect(draftOf(state)).toEqual({ ...draftFromPin(pin), point: typed, depthM: undefined });
    const read = placed(state, { point: typed, depthM: 41.2 }, sites);
    expect(draftOf(read)).toMatchObject({ depthM: 41.2 });
  });

  it("changes nothing once the point no longer follows the map", () => {
    const closed = cancelEditor(form);
    expect(pointTyped(closed, typed, sites)).toBe(closed);
  });
});
