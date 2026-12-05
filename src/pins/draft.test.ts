import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { depthEdited, draftFromPin, fieldsFromDraft, movedDraft, newDraft } from "./draft";

const point = { lat: 46.95, lon: 6.87 };

describe("newDraft", () => {
  it("starts empty, with the model depth rounded to a tenth", () => {
    expect(newDraft({ point, depthM: 12.345 })).toEqual({
      name: "",
      type: "",
      point,
      depthText: "12,3",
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
    expect(draft.depthText).toBe("0,1");
    expect(draft.depthSource).toBe("model");
  });
});

describe("depthEdited", () => {
  const draft = newDraft({ point, depthM: 12.3 });

  it("marks a typed depth as measured", () => {
    expect(depthEdited(draft, "21.4")).toEqual({
      ...draft,
      depthText: "21.4",
      depthSource: "measured",
    });
  });

  it("drops the source when the depth is cleared", () => {
    expect(depthEdited(draft, "")).toEqual({ ...draft, depthText: "", depthSource: null });
  });
});

describe("fieldsFromDraft", () => {
  const filled = { ...newDraft({ point, depthM: null }), name: "Épave", type: "wreck" as const };

  it("trims the name", () => {
    expect(fieldsFromDraft({ ...filled, name: "  Épave  " })?.name).toBe("Épave");
  });

  it("reads the depth as a number rounded to a tenth", () => {
    const fields = fieldsFromDraft({ ...filled, depthText: "12.34", depthSource: "measured" });
    expect(fields?.depthM).toBe(12.3);
    expect(fields?.depthSource).toBe("measured");
  });

  it("reads a comma as a decimal point", () => {
    expect(fieldsFromDraft({ ...filled, depthText: "21,4", depthSource: "measured" })?.depthM).toBe(
      21.4,
    );
  });

  it("gives no depth for an empty text", () => {
    expect(fieldsFromDraft(filled)?.depthM).toBeNull();
  });

  it("gives nothing without a type", () => {
    expect(fieldsFromDraft({ ...filled, type: "" })).toBeNull();
  });
});

describe("movedDraft", () => {
  const elsewhere = { lat: 46.96, lon: 6.88 };
  const typed = { ...newDraft({ point, depthM: 5 }), name: "Épave", type: "wreck" as const };

  it("reads the model depth again at the new point", () => {
    const moved = movedDraft(typed, { point: elsewhere, depthM: 30.04 });
    expect(moved).toEqual({ ...typed, point: elsewhere, depthText: "30,0", depthSource: "model" });
  });

  it("leaves no depth when the model has none at the new point", () => {
    const moved = movedDraft(typed, { point: elsewhere, depthM: null });
    expect(moved.depthText).toBe("");
    expect(moved.depthSource).toBeNull();
  });

  it("keeps a measured depth and its source", () => {
    const measured = depthEdited(typed, "12,5");
    expect(movedDraft(measured, { point: elsewhere, depthM: 30 })).toEqual({
      ...measured,
      point: elsewhere,
    });
  });
});

describe("draftFromPin", () => {
  const pin: Pin = {
    id: "wreck",
    name: "Épave",
    type: "wreck",
    point,
    depthM: 12.5,
    depthSource: "measured",
    note: "Bouée",
    updatedAt: "2026-12-05T06:37:41.209274+00:00",
    authorName: null,
  };

  it("copies the pin, writing the depth with a comma", () => {
    expect(draftFromPin(pin)).toEqual({
      name: "Épave",
      type: "wreck",
      point,
      depthText: "12,5",
      depthSource: "measured",
      note: "Bouée",
    });
  });

  it("gives an empty depth text for a pin without depth", () => {
    const draft = draftFromPin({ ...pin, depthM: null, depthSource: null });
    expect(draft.depthText).toBe("");
    expect(draft.depthSource).toBeNull();
  });
});
