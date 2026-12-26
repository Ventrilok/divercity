import { describe, expect, it } from "vitest";
import { badgeOf } from "./sighting-badge";

const seen = {
  divers: 4,
  lastSeenAt: "2026-11-02T10:00:00+00:00",
  since: "2026-10-01T10:00:00+00:00",
};
const never = { divers: 0, lastSeenAt: null, since: "2026-12-11T10:00:00+00:00" };

const today = new Date("2026-12-25T10:00:00Z");

describe("badgeOf", () => {
  it("says when a pin was last seen and by how many divers", () => {
    expect(badgeOf(seen, today)).toEqual({
      seen: true,
      old: false,
      lines: ["Vue le 2 nov. 2026", "par 4 plongeurs"],
      value: "2 nov. 2026",
    });
    expect(badgeOf({ ...seen, divers: 1 }, today).lines[1]).toBe("par 1 plongeur");
  });

  it("says since when nobody saw it, from the day the count starts", () => {
    expect(badgeOf(never, today)).toEqual({
      seen: false,
      old: false,
      lines: ["Jamais revue", "depuis le 11 déc. 2026"],
      value: "Jamais revue",
    });
  });

  it("is old from one year and a day after the last sighting, whenever the count started", () => {
    const sighting = { ...seen, since: "2020-01-01T10:00:00Z" };
    expect(badgeOf(sighting, new Date("2027-11-02T22:59:00Z")).old).toBe(false);
    // Already 3 November in Zurich.
    expect(badgeOf(sighting, new Date("2027-11-02T23:00:00Z")).old).toBe(true);
  });

  it("is old from one year and a day after the count starts when nobody saw the pin", () => {
    expect(badgeOf(never, new Date("2027-12-11T10:00:00Z")).old).toBe(false);
    expect(badgeOf(never, new Date("2027-12-12T10:00:00Z")).old).toBe(true);
  });

  it("counts a year from 29 February to the end of the next 28 February", () => {
    const leapDay = { ...seen, lastSeenAt: "2028-02-29T10:00:00Z" };
    expect(badgeOf(leapDay, new Date("2029-02-28T10:00:00Z")).old).toBe(false);
    expect(badgeOf(leapDay, new Date("2029-03-01T10:00:00Z")).old).toBe(true);
    const dayBefore = { ...seen, lastSeenAt: "2027-02-28T10:00:00Z" };
    expect(badgeOf(dayBefore, new Date("2028-02-29T10:00:00Z")).old).toBe(true);
  });
});
