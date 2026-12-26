import { describe, expect, it, vi } from "vitest";
import type { DepthRead } from "../lib/depth-read";
import { depthInLakes, type CoveringLake } from "./depth-in-lakes";

// Western Lake Morat, inside the Neuchâtel archive's rectangle but outside its water.
const MORAT = { lon: 7.06, lat: 46.93 };

function lake(
  bounds: { minLon: number; maxLon: number; minLat: number; maxLat: number },
  depthM: DepthRead,
): CoveringLake {
  return { bounds: null, archive: { getHeader: async () => bounds }, read: async () => depthM };
}

const unreadable = (bounds: CoveringLake["bounds"]): CoveringLake => ({
  bounds,
  archive: { getHeader: () => Promise.reject(new Error("404")) },
  read: async () => 40,
});
const AROUND_MORAT = { west: 7.0, east: 7.2, south: 46.85, north: 47.0 };
const AROUND_ZURICH = { west: 8.4, east: 8.8, south: 47.1, north: 47.4 };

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

  it("keeps the depth another lake gives when an archive cannot be read", async () => {
    const lakes = [unreadable(AROUND_MORAT), lake(MORAT_RECTANGLE, 32.5)];
    expect(await depthInLakes(lakes, MORAT)).toBe(32.5);
  });

  it("says the read failed when the archive of a lake at the point cannot be read", async () => {
    const lakes = [unreadable(AROUND_MORAT), lake(NEUCHATEL_RECTANGLE, null)];
    expect(await depthInLakes(lakes, MORAT)).toBe("failed");
  });

  it("says the read failed when an unreadable archive may hold the point", async () => {
    expect(await depthInLakes([unreadable(null)], MORAT)).toBe("failed");
  });

  it("says the read failed when a lake's tile cannot be read", async () => {
    expect(await depthInLakes([lake(MORAT_RECTANGLE, "failed")], MORAT)).toBe("failed");
  });

  it("does not ask for the archive of a lake elsewhere, which cannot fail the read", async () => {
    const elsewhere = unreadable(AROUND_ZURICH);
    const getHeader = vi.spyOn(elsewhere.archive, "getHeader");
    expect(await depthInLakes([elsewhere], MORAT)).toBeNull();
    expect(getHeader).not.toHaveBeenCalled();
  });

  it("gives no depth when no covering lake has one", async () => {
    expect(await depthInLakes([lake(NEUCHATEL_RECTANGLE, null)], MORAT)).toBeNull();
  });
});
