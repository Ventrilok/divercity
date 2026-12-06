import { describe, expect, it } from "vitest";
import { foldPanel, INITIAL_PANEL } from "./panel-state";

describe("folding the panel", () => {
  it("folds an open panel and keeps what it shows", () => {
    const opened = { ...INITIAL_PANEL, open: true, lastPinId: "a" };
    expect(foldPanel(opened)).toEqual({ ...opened, open: false });
  });

  it("leaves a folded panel as it is", () => {
    const folded = { ...INITIAL_PANEL, open: false };
    expect(foldPanel(folded)).toEqual(folded);
  });
});
