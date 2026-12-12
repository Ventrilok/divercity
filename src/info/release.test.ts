import { describe, expect, it } from "vitest";
import { releaseOf } from "./release";

describe("releaseOf", () => {
  it("shows the number without its v and links to the release notes", () => {
    expect(releaseOf("v1.1.0")).toEqual({
      number: "1.1.0",
      url: "https://github.com/Ventrilok/divercity/releases/tag/v1.1.0",
    });
  });

  it("has no version when the site was not built from a release", () => {
    expect(releaseOf(undefined)).toBeUndefined();
    expect(releaseOf("")).toBeUndefined();
  });
});
