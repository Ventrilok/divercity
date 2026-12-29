import { expect, it } from "vitest";
import { suggestedLake } from "./suggested-lake";

const lake = (
  id: string,
  west: number,
  east: number,
  tilesUrl: string | null = `/tiles/${id}`,
) => ({
  id,
  tilesUrl,
  bounds: { west, east, south: 46, north: 47 },
});
const point = { lat: 46.5, lon: 7 };

it("suggests the smallest mapped lake around the point, then the first id", () => {
  expect(suggestedLake([lake("wide", 6, 8), lake("small", 6.9, 7.1)], point)).toBe("small");
  expect(suggestedLake([lake("b", 6, 8), lake("a", 6, 8)], point)).toBe("a");
});

it("suggests nothing off every mapped lake", () => {
  const unread = { id: "unread", tilesUrl: "/tiles/unread", bounds: null };
  expect(suggestedLake([lake("east", 8, 9), lake("river", 6, 8, null), unread], point)).toBeNull();
});
