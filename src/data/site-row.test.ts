import { describe, expect, it } from "vitest";
import { siteFromRow, type SiteRow } from "./site-row";

const row: SiteRow = {
  id: "boudry",
  lake_id: "neuchatel",
  name: "Boudry plage",
  description: "Entrée par la plage.\nParking au port.",
  entry: "0101000020E6100000522AE109BD7E1B402A8D98D9E7794740",
  from_shore: true,
  by_boat: false,
  level: "advanced",
  access_note: "Parking payant.",
  entry_note: "À gauche du ponton.",
  dangers: "Bateaux.",
  updated_at: "2026-12-13T06:37:41.209274+00:00",
  author: { display_name: "Marine" },
};

describe("siteFromRow", () => {
  it("turns a row into a site at its entry point", () => {
    const site = siteFromRow(row);
    expect(site).toMatchObject({
      id: "boudry",
      lakeId: "neuchatel",
      name: "Boudry plage",
      description: "Entrée par la plage.\nParking au port.",
      facts: {
        fromShore: true,
        byBoat: false,
        level: "advanced",
        accessNote: "Parking payant.",
        entryNote: "À gauche du ponton.",
        dangers: "Bateaux.",
      },
      authorName: "Marine",
      updatedAt: "2026-12-13T06:37:41.209274+00:00",
    });
    expect(site?.entry.lat).toBeCloseTo(46.952388, 6);
    expect(site?.entry.lon).toBeCloseTo(6.873768, 6);
  });

  it("has no author name once the last editor's account is gone", () => {
    expect(siteFromRow({ ...row, author: null })?.authorName).toBeNull();
  });

  it("drops a row whose entry point cannot be read", () => {
    expect(siteFromRow({ ...row, entry: null })).toBeNull();
    expect(siteFromRow({ ...row, entry: "zz" })).toBeNull();
  });
});
