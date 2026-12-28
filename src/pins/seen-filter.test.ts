import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import type { PinSighting } from "../ui/pin-sighting";
import { filterBySeen, type SeenChoice } from "./seen-filter";

const pin = (id: string): Pin => ({
  id,
  siteId: "boudry",
  name: id,
  type: "wreck",
  point: { lat: 46.95, lon: 6.87 },
  depthM: null,
  depthTyped: false,
  note: "",
  updatedAt: "2026-12-01T10:00:00+00:00",
  authorName: null,
  createdBy: null,
});
const badge = (seen: boolean) => ({ seen, old: false, lines: ["", ""] as const, value: "" });
const at = "2026-12-20T10:00:00+00:00";
const onToggle = () => {};
const SIGHTINGS: Record<string, PinSighting> = {
  byMe: { badge: badge(true), lastSeenAt: at, mineAt: at, onToggle },
  byOthers: { badge: badge(true), lastSeenAt: at, mineAt: null, onToggle },
  never: { badge: badge(false), lastSeenAt: null, mineAt: null, onToggle },
  myOwn: { badge: badge(false), lastSeenAt: null, mineAt: null, onToggle: null },
};
const UNREAD: PinSighting = { badge: null, lastSeenAt: null, mineAt: null, onToggle: null };
const PINS = [...Object.keys(SIGHTINGS), "unread"].map(pin);
const left = (choice: SeenChoice) =>
  filterBySeen(PINS, choice, ({ id }) => SIGHTINGS[id] ?? UNREAD).map(({ id }) => id);

describe("filterBySeen", () => {
  it("keeps every pin, unread sightings included, without a choice", () => {
    expect(left("all")).toEqual(["byMe", "byOthers", "never", "myOwn", "unread"]);
  });

  it("tells the pins a diver has seen from those nobody has", () => {
    expect(left("seen")).toEqual(["byMe", "byOthers"]);
    expect(left("never")).toEqual(["never", "myOwn"]);
  });

  it("keeps what the diver has yet to see, without the pins they placed", () => {
    expect(left("mine")).toEqual(["byOthers", "never"]);
  });
});
