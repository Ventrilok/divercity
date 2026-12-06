import { expect, it } from "vitest";
import { FINGER_TOLERANCE_PX, MOUSE_TOLERANCE_PX, pressTolerance } from "./press-tolerance";

it("gives a finger more room than a mouse", () => {
  expect(pressTolerance(true)).toBe(FINGER_TOLERANCE_PX);
  expect(FINGER_TOLERANCE_PX).toBeGreaterThan(MOUSE_TOLERANCE_PX);
});

it("keeps MapLibre's default of 3 px for a mouse, never undefined", () => {
  expect(pressTolerance(false)).toBe(3);
});
