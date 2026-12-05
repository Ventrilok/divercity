import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadFile, exportFileName } from "./export-file";

describe("exportFileName", () => {
  it("names the file after the site and the Zurich day", () => {
    expect(exportFileName("boudry", new Date("2026-12-05T23:30:00Z"), "csv")).toBe(
      "divercity-boudry-2026-12-06.csv",
    );
  });
});

describe("downloadFile", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("keeps the file address alive for 40 s, so Safari can start the download", () => {
    vi.useFakeTimers();
    const revoke = vi.fn();
    vi.stubGlobal("URL", { createObjectURL: () => "blob:file", revokeObjectURL: revoke });
    vi.stubGlobal("document", { createElement: () => ({ click: () => undefined }) });
    downloadFile("a", "text/csv", "a.csv");
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(40_000);
    expect(revoke).toHaveBeenCalledWith("blob:file");
  });
});
