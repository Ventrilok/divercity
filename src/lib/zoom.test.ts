import { expect, test } from "vitest";
import { MAX_ZOOM } from "./zoom";

test("lets the map zoom to level 20", () => {
  expect(MAX_ZOOM).toBe(20);
});
