import { expect, it, vi } from "vitest";
import { createPointerReading } from "./pointer-reading";

const FIRST = { lon: 6.87, lat: 46.95 };
const SECOND = { lon: 6.88, lat: 46.94 };

// Promise.withResolvers needs the ES2024 library; the project targets ES2022.
function deferred() {
  let resolve: (depthM: number | null) => void = () => {};
  const promise = new Promise<number | null>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}

it("shows the newest reading even when an older one finishes last", async () => {
  const first = deferred();
  const second = deferred();
  const show = vi.fn();
  const readAt = createPointerReading(
    (point) => (point === FIRST ? first.promise : second.promise),
    show,
  );
  readAt(FIRST, false);
  readAt(SECOND, false);
  second.resolve(5);
  first.resolve(7);
  await Promise.all([first.promise, second.promise]);
  await Promise.resolve();
  expect(show.mock.calls).toEqual([[{ point: SECOND, depthM: 5, fromTap: false }]]);
});

it("marks readings that come from a tap", async () => {
  const show = vi.fn();
  createPointerReading(async () => 3.2, show)(FIRST, true);
  await vi.waitFor(() =>
    expect(show).toHaveBeenCalledWith({ point: FIRST, depthM: 3.2, fromTap: true }),
  );
});
