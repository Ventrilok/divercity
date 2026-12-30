import { describe, expect, it, vi } from "vitest";
import { listNearestPlaces } from "./places-repository";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("./supabase", () => ({ supabase: { rpc } }));

describe("listNearestPlaces", () => {
  it("reads the places around the site", async () => {
    const row = {
      kind: "defibrillator",
      name: "Réception de l'hôtel",
      opening_hours: null,
      lat: 46.95,
      lon: 6.87,
      distance_m: 123.4,
      collected_on: "2026-12-28",
    };
    rpc.mockResolvedValueOnce({ data: [row], error: null });
    expect(await listNearestPlaces("boudry")).toEqual([
      {
        kind: "defibrillator",
        name: "Réception de l'hôtel",
        openingHours: null,
        point: { lat: 46.95, lon: 6.87 },
        distanceM: 123.4,
        collectedOn: "2026-12-28",
      },
    ]);
    expect(rpc).toHaveBeenCalledWith("nearest_places", { site: "boudry" });
  });

  it("gives null when the database refuses or cannot be reached", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "XX000" } });
    expect(await listNearestPlaces("boudry")).toBeNull();
    rpc.mockRejectedValueOnce(new Error("offline"));
    expect(await listNearestPlaces("boudry")).toBeNull();
  });
});
