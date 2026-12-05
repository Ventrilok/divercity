import { describe, expect, it } from "vitest";
import { exportFileName } from "./export-file";

describe("exportFileName", () => {
  it("names the file after the site and the Zurich day", () => {
    expect(exportFileName("boudry", new Date("2026-12-05T23:30:00Z"), "csv")).toBe(
      "divercity-boudry-2026-12-06.csv",
    );
  });
});
