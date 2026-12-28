import { describe, expect, it } from "vitest";
import { pinFromRow, pinWriteResult, type PinRow } from "./pin-row";

const row: PinRow = {
  id: "p1",
  site_id: "boudry",
  name: "Épave du Lac",
  type: "wreck",
  geom: "0101000020E6100000522AE109BD7E1B402A8D98D9E7794740",
  depth_m: 12.5,
  depth_typed: true,
  note: "Bouée jaune",
  updated_at: "2026-12-05T06:37:41.209274+00:00",
  created_by: "d1",
  author: { display_name: "Marin" },
};

describe("pinFromRow", () => {
  it("turns a row into a pin", () => {
    const pin = pinFromRow(row);
    expect(pin).toMatchObject({
      id: "p1",
      name: "Épave du Lac",
      type: "wreck",
      depthM: 12.5,
      depthTyped: true,
      note: "Bouée jaune",
      updatedAt: "2026-12-05T06:37:41.209274+00:00",
      authorName: "Marin",
      createdBy: "d1",
    });
    expect(pin?.point.lat).toBeCloseTo(46.952388, 6);
    expect(pin?.point.lon).toBeCloseTo(6.873768, 6);
  });

  it("leaves the author empty when the account is gone", () => {
    expect(pinFromRow({ ...row, author: null })?.authorName).toBeNull();
  });

  it("drops a row whose position cannot be read", () => {
    expect(pinFromRow({ ...row, geom: 42 })).toBeNull();
    expect(pinFromRow({ ...row, geom: "zz" })).toBeNull();
  });
});

describe("pinWriteResult", () => {
  it("gives back the written row as a pin", () => {
    expect(pinWriteResult({ status: "saved", row })).toEqual({
      status: "saved",
      row: pinFromRow(row),
    });
  });

  it("reports a written row whose position cannot be read as failed", () => {
    expect(pinWriteResult({ status: "saved", row: { ...row, geom: null } })).toEqual({
      status: "failed",
    });
  });

  it("passes a failure on as it is", () => {
    expect(pinWriteResult({ status: "conflict" })).toEqual({ status: "conflict" });
  });
});
