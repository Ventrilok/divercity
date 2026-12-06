import { expect, it } from "vitest";
import { FINGER_TOLERANCE_PX, pressTolerance } from "./press-tolerance";

it("gives a finger more room than MapLibre's default", () => {
  expect(pressTolerance(true)).toBe(FINGER_TOLERANCE_PX);
});

it("leaves MapLibre's default to a mouse", () => {
  expect(pressTolerance(false)).toBeUndefined();
});
