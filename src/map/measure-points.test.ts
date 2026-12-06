import { describe, expect, it } from "vitest";
import { addMeasurePoint } from "./measure-points";

const X = { lat: 46.1, lon: 6.1 };
const Y = { lat: 46.2, lon: 6.2 };
const Z = { lat: 46.3, lon: 6.3 };

describe("addMeasurePoint", () => {
  it("opens a measure with the first point", () => {
    expect(addMeasurePoint(null, X)).toEqual({ from: X, to: null });
  });

  it("ends the measure with the second point", () => {
    expect(addMeasurePoint({ from: X, to: null }, Y)).toEqual({ from: X, to: Y });
  });

  it("starts a new measure with a third point", () => {
    expect(addMeasurePoint({ from: X, to: Y }, Z)).toEqual({ from: Z, to: null });
  });
});
