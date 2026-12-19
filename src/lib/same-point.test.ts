import { expect, it } from "vitest";
import { samePoint } from "./same-point";

const point = { lat: 46.95, lon: 6.87 };

it("takes a point whose last decimals changed for the same one", () => {
  expect(samePoint(point, { lat: point.lat + 1e-13, lon: point.lon - 1e-13 })).toBe(true);
});

it("tells apart points a centimetre away, north or east", () => {
  expect(samePoint(point, { ...point, lat: point.lat + 1e-7 })).toBe(false);
  expect(samePoint(point, { ...point, lon: point.lon + 1e-7 })).toBe(false);
});
