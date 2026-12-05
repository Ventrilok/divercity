import { describe, expect, it } from "vitest";
import { newDraft } from "./draft";

const point = { lat: 46.95, lon: 6.87 };

describe("newDraft", () => {
  it("starts empty, with the model depth rounded to a tenth", () => {
    expect(newDraft({ point, depthM: 12.345 })).toEqual({
      name: "",
      type: "",
      point,
      depthText: "12.3",
      depthSource: "model",
      note: "",
    });
  });

  it("has no depth and no source when the model has no depth there", () => {
    const draft = newDraft({ point, depthM: null });
    expect(draft.depthText).toBe("");
    expect(draft.depthSource).toBeNull();
  });

  it("drops a depth that rounds below a tenth", () => {
    const draft = newDraft({ point, depthM: 0.04 });
    expect(draft.depthText).toBe("");
    expect(draft.depthSource).toBeNull();
  });

  it("keeps a depth that rounds up to a tenth", () => {
    const draft = newDraft({ point, depthM: 0.06 });
    expect(draft.depthText).toBe("0.1");
    expect(draft.depthSource).toBe("model");
  });
});
