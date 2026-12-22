import { describe, expect, it } from "vitest";
import { directionsUrl } from "./directions";

describe("directionsUrl", () => {
  it("asks Google Maps the way to the point, with 5 decimals and nothing else", () => {
    expect(directionsUrl({ lat: 46.9523881, lon: 6.8 })).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=46.95239,6.80000",
    );
  });
});
