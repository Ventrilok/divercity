import { describe, expect, it } from "vitest";
import { slideToShow, type Room } from "./slide-to-show";

const map = { width: 1000, height: 600 };
const marker = { left: -22, top: -44, right: 22, bottom: 0 };
const tool = { left: 940, top: 16, right: 984, bottom: 200 };
const credit = { left: 800, top: 576, right: 1000, bottom: 600 };
const card = { height: 150, above: 50, below: 8 };
const room: Room = { map, marker, card: null, tools: [tool], foot: [credit] };

describe("slideToShow", () => {
  it("leaves a marker in sight where it is, with its card above or below it", () => {
    expect(slideToShow({ x: 500, y: 300 }, room)).toEqual({ x: 0, y: 0 });
    expect(slideToShow({ x: 500, y: 300 }, { ...room, card })).toEqual({ x: 0, y: 0 });
    expect(slideToShow({ x: 500, y: 60 }, { ...room, card })).toEqual({ x: 0, y: 0 });
  });

  it("brings back a marker cut by an edge, or left behind it", () => {
    expect(slideToShow({ x: 990, y: 300 }, room)).toEqual({ x: -12, y: 0 });
    expect(slideToShow({ x: 1300, y: 300 }, room)).toEqual({ x: -322, y: 0 });
    expect(slideToShow({ x: 500, y: 30 }, room)).toEqual({ x: 0, y: 14 });
    expect(slideToShow({ x: -5, y: 700 }, room)).toEqual({ x: 27, y: -100 });
  });

  it("slides left of the buttons, one after the other", () => {
    expect(slideToShow({ x: 930, y: 100 }, room)).toEqual({ x: -12, y: 0 });
    const wide = { left: 800, top: 16, right: 930, bottom: 60 };
    const tools = [tool, wide];
    expect(slideToShow({ x: 950, y: 60 }, { ...room, tools })).toEqual({ x: -172, y: 0 });
  });

  it("slides above the credit, and above a card at the foot of the map", () => {
    expect(slideToShow({ x: 900, y: 590 }, room)).toEqual({ x: 0, y: -14 });
    const footCard = { left: 260, top: 400, right: 740, bottom: 560 };
    const withFootCard = { ...room, foot: [footCard, credit] };
    expect(slideToShow({ x: 500, y: 420 }, withFootCard)).toEqual({ x: 0, y: -20 });
    // Beside the card, it stays.
    expect(slideToShow({ x: 100, y: 420 }, withFootCard)).toEqual({ x: 0, y: 0 });
  });

  it("clears a button that a slide up brings it under", () => {
    const footCard = { left: 600, top: 300, right: 990, bottom: 560 };
    const crowded = { ...room, tools: [{ ...tool, bottom: 290 }], foot: [footCard] };
    expect(slideToShow({ x: 950, y: 420 }, crowded)).toEqual({ x: -32, y: -120 });
  });

  it("makes room above the marker when its card fits neither above nor below", () => {
    const low = { ...room, map: { width: 1000, height: 300 }, card, foot: [] };
    expect(slideToShow({ x: 500, y: 150 }, low)).toEqual({ x: 0, y: 51 });
    // Lower than the marker can go: the marker stays in sight.
    const lower = { ...low, map: { width: 1000, height: 180 } };
    expect(slideToShow({ x: 500, y: 90 }, lower)).toEqual({ x: 0, y: 90 });
  });
});
