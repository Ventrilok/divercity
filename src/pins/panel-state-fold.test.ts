import { describe, expect, it } from "vitest";
import { focused, foldPanel, INITIAL_PANEL } from "./panel-state";

describe("folding the panel", () => {
  it("folds an open panel and keeps what it shows", () => {
    const opened = { ...INITIAL_PANEL, open: true };
    expect(foldPanel(opened)).toEqual({ ...opened, open: false });
  });

  it("leaves a folded panel as it is", () => {
    const folded = { ...INITIAL_PANEL, open: false };
    expect(foldPanel(folded)).toEqual(folded);
  });
});

describe("the map's focus request", () => {
  const point = { lat: 46.95, lon: 6.87 };
  const asked = { ...INITIAL_PANEL, focus: { point, key: 3 } };

  it("is cleared once the map has moved, so a return to the map keeps its view", () => {
    expect(focused(asked, asked.focus).focus).toBeNull();
    expect(focused(INITIAL_PANEL, null)).toBe(INITIAL_PANEL);
  });
});
