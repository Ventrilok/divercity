import { describe, expect, it } from "vitest";
import { depthInLakes, type CoveringLake } from "./depth-in-lakes";

// Western Lake Morat, inside the Neuchâtel archive's rectangle but outside its water.
const MORAT = { lon: 7.06, lat: 46.93 };

function lake(
  bounds: { minLon: number; maxLon: number; minLat: number; maxLat: number },
  depthM: number | null,
): CoveringLake {
  return { archive: { getHeader: async () => bounds }, read: async () => depthM };
}

const NEUCHATEL_RECTANGLE = { minLon: 6.6, maxLon: 7.1, minLat: 46.7, maxLat: 47.1 };
const MORAT_RECTANGLE = { minLon: 7.0, maxLon: 7.2, minLat: 46.85, maxLat: 47.0 };

describe("depthInLakes", () => {
  it("reads the next covering lake when the first one has no depth at the point", async () => {
    const lakes = [lake(NEUCHATEL_RECTANGLE, null), lake(MORAT_RECTANGLE, 32.5)];
    expect(await depthInLakes(lakes, MORAT)).toBe(32.5);
  });

  it("keeps the first covering lake's depth", async () => {
    const lakes = [lake(NEUCHATEL_RECTANGLE, 12), lake(MORAT_RECTANGLE, 32.5)];
    expect(await depthInLakes(lakes, MORAT)).toBe(12);
  });

  it("skips a lake whose rectangle does not hold the point", async () => {
    const zurich = { minLon: 8.4, maxLon: 8.8, minLat: 47.1, maxLat: 47.4 };
    expect(await depthInLakes([lake(zurich, 40), lake(MORAT_RECTANGLE, 32.5)], MORAT)).toBe(32.5);
  });

  it("skips a lake whose archive cannot be read", async () => {
    const missing: CoveringLake = {
      archive: { getHeader: () => Promise.reject(new Error("404")) },
      read: async () => 40,
    };
    expect(await depthInLakes([missing, lake(MORAT_RECTANGLE, 32.5)], MORAT)).toBe(32.5);
  });

  it("gives no depth when no covering lake has one", async () => {
    expect(await depthInLakes([lake(NEUCHATEL_RECTANGLE, null)], MORAT)).toBeNull();
  });
});
