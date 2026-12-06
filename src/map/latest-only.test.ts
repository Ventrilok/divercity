import { describe, expect, it } from "vitest";
import { STALE, latestOnly } from "./latest-only";

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe("latestOnly", () => {
  it("keeps only the newest of overlapping reads", async () => {
    const latest = latestOnly<number>();
    const first = deferred<number>();
    const second = deferred<number>();
    const firstResult = latest(first.promise);
    const secondResult = latest(second.promise);

    second.resolve(2);
    first.resolve(1);

    expect(await firstResult).toBe(STALE);
    expect(await secondResult).toBe(2);
  });

  it("passes a lone read through", async () => {
    const latest = latestOnly<number>();
    expect(await latest(Promise.resolve(7))).toBe(7);
  });
});
