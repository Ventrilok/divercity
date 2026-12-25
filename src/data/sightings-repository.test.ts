import { beforeEach, describe, expect, it, vi } from "vitest";
import { withdrawSighting } from "./sightings-repository";

type MyRow = { pin_id: string; seen_at: string };

const answers = vi.hoisted(() => ({
  erased: { data: [] as { id: string }[] | null, error: null as { code: string } | null },
  mine: { data: [] as MyRow[] | null, error: null as { code: string } | null },
}));

vi.mock("./supabase", () => ({
  supabase: {
    from: () => ({
      delete: () => ({
        eq: () => ({ select: () => Promise.resolve({ status: 200, ...answers.erased }) }),
      }),
      select: () => Promise.resolve(answers.mine),
    }),
  },
}));

const mine: MyRow = { pin_id: "wreck", seen_at: "2026-12-05T06:37:41+00:00" };

describe("withdrawing a sighting", () => {
  beforeEach(() => {
    answers.erased = { data: [], error: null };
    answers.mine = { data: [], error: null };
  });

  it("is done once the row is erased", async () => {
    answers.erased.data = [{ id: "wreck" }];
    expect((await withdrawSighting("wreck")).status).toBe("saved");
  });

  it("is done too when the sighting was already gone", async () => {
    expect((await withdrawSighting("wreck")).status).toBe("saved");
  });

  it("tells a deleted account, whose token erases nothing without an error, that its session is over", async () => {
    answers.mine.data = [mine];
    expect((await withdrawSighting("wreck")).status).toBe("signed-out");
  });

  it("fails when the database refuses, or cannot say whether the sighting is gone", async () => {
    answers.mine = { data: null, error: { code: "XX000" } };
    expect((await withdrawSighting("wreck")).status).toBe("failed");
    answers.erased = { data: null, error: { code: "XX000" } };
    expect((await withdrawSighting("wreck")).status).toBe("failed");
  });
});
