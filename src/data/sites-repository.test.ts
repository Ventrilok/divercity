import { expect, it, vi } from "vitest";
import type { Site } from "./site-row";
import { createSite, removeSite, updateSite } from "./sites-repository";

const sent = vi.hoisted(() => ({ rows: [] as unknown[] }));

// Every write is refused as a foreign key violation.
vi.mock("./supabase", () => {
  const refused = Promise.resolve({ data: null, error: { code: "23503" }, status: 409 });
  const write = (row: unknown) => {
    sent.rows.push(JSON.parse(JSON.stringify(row)));
    return { select: () => refused, eq: () => ({ eq: () => ({ select: () => refused }) }) };
  };
  return { supabase: { from: () => ({ insert: write, update: write }) } };
});

const fields = { name: "Port", description: "", entry: { lat: 46.9, lon: 6.8 } };
const site: Site = { ...fields, id: "s1", lakeId: "orbe", updatedAt: "", authorName: null };

it("tells a water body that is gone, on a save, from live pins, on a deletion", async () => {
  expect(await createSite({ ...fields, lakeId: "orbe" })).toEqual({ status: "unknown-lake" });
  expect(await updateSite(site, fields)).toEqual({ status: "unknown-lake" });
  expect(await removeSite(site)).toEqual({ status: "in-use" });
});

it("sends the water body only when it is given, none included", async () => {
  sent.rows = [];
  await updateSite(site, fields);
  await updateSite(site, { ...fields, lakeId: null });
  expect(sent.rows[0]).not.toHaveProperty("lake_id");
  expect(sent.rows[1]).toMatchObject({ lake_id: null });
});
