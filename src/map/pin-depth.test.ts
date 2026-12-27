import { expect, it } from "vitest";
import { pinDepthAt } from "./pin-depth";

const galion = { point: { lat: 46.127035, lon: 7.0595643 }, depthM: 4 };
const unread = { point: { lat: 46.1269339, lon: 7.0592754 }, depthM: null };

it("gives the depth of the pin at the point", () => {
  expect(pinDepthAt([unread, galion], { ...galion.point })).toBe(4);
});

it("knows no depth beside the pins, nor on a pin without one", () => {
  expect(pinDepthAt([galion], { ...galion.point, lat: 46.12704 })).toBeNull();
  expect(pinDepthAt([galion, unread], unread.point)).toBeNull();
});
