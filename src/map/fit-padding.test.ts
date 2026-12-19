import { expect, it } from "vitest";
import { fitPaddingPx } from "./fit-padding";

it("keeps what it fits clear of the controls, and leaves it half of a short map", () => {
  expect(fitPaddingPx(700)).toEqual({ top: 120, right: 76, bottom: 100, left: 16 });
  // A phone held sideways: the controls alone would take 220 px of these 220.
  expect(fitPaddingPx(220)).toEqual({ top: 60, right: 76, bottom: 50, left: 16 });
});
