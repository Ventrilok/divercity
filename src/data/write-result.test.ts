import { describe, expect, it } from "vitest";
import { writeResult } from "./write-result";

describe("writeResult", () => {
  it("gives back the written row", () => {
    expect(writeResult({ error: null, status: 201, rows: [{ id: "p1" }] })).toEqual({
      status: "saved",
      row: { id: "p1" },
    });
  });

  it("reports a conflict when no row was written and nothing failed", () => {
    expect(writeResult({ error: null, status: 200, rows: [] })).toEqual({ status: "conflict" });
    expect(writeResult({ error: null, status: 200, rows: null })).toEqual({ status: "conflict" });
  });

  it("reports a refusal when a check constraint fails", () => {
    expect(writeResult({ error: { code: "23514" }, status: 400, rows: null })).toEqual({
      status: "refused",
    });
  });

  it("reports a taken site name on a unique violation", () => {
    expect(writeResult({ error: { code: "23505" }, status: 409, rows: null })).toEqual({
      status: "taken",
    });
  });

  it("reports a site in use or deleted on a foreign key violation", () => {
    expect(writeResult({ error: { code: "23503" }, status: 409, rows: null })).toEqual({
      status: "in-use",
    });
  });

  it("reports how many pins a refused site entry move would strand", () => {
    const error = { code: "DC001", details: "2" };
    expect(writeResult({ error, status: 400, rows: null })).toEqual({
      status: "stranded",
      pins: 2,
    });
  });

  it("reports a limit when the database counts too many writes", () => {
    expect(writeResult({ error: { code: "PT429" }, status: 429, rows: null })).toEqual({
      status: "limited",
    });
  });

  it("reports a signed-out diver on HTTP 401, whatever the code", () => {
    expect(writeResult({ error: { code: "PGRST301" }, status: 401, rows: null })).toEqual({
      status: "signed-out",
    });
  });

  it("reports a signed-out diver when row-level security refuses", () => {
    expect(writeResult({ error: { code: "42501" }, status: 403, rows: null })).toEqual({
      status: "signed-out",
    });
  });

  it("reports any other error, and a network failure, as failed", () => {
    expect(writeResult({ error: { code: "XX000" }, status: 500, rows: null })).toEqual({
      status: "failed",
    });
    expect(writeResult({ error: { code: "" }, status: 0, rows: null })).toEqual({
      status: "failed",
    });
  });
});
