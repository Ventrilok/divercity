import { describe, expect, it } from "vitest";
import { badgeOf } from "./sighting-badge";

const seen = {
  divers: 4,
  lastSeenAt: "2026-11-02T10:00:00+00:00",
  since: "2026-10-01T10:00:00+00:00",
};
const never = { divers: 0, lastSeenAt: null, since: "2026-12-11T10:00:00+00:00" };

describe("badgeOf", () => {
  it("says when a pin was last seen and by how many divers", () => {
    expect(badgeOf(seen)).toEqual({ seen: true, lines: ["Vue le 2 nov. 2026", "par 4 plongeurs"] });
    expect(badgeOf({ ...seen, divers: 1 }).lines[1]).toBe("par 1 plongeur");
  });

  it("says since when nobody saw it, from the day the count starts", () => {
    expect(badgeOf(never)).toEqual({
      seen: false,
      lines: ["Jamais revue", "depuis le 11 déc. 2026"],
    });
  });
});
