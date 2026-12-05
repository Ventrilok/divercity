import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LONG_PRESS_MS, LONG_PRESS_TOLERANCE_PX, startLongPress } from "./long-press";

describe("long press", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("fires after 500 ms, not before", () => {
    const onLongPress = vi.fn();
    startLongPress(100, 100, onLongPress);
    vi.advanceTimersByTime(LONG_PRESS_MS - 1);
    expect(onLongPress).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it("still fires after a finger move of 9 px", () => {
    const onLongPress = vi.fn();
    const press = startLongPress(100, 100, onLongPress);
    press.move(100 + LONG_PRESS_TOLERANCE_PX - 1, 100);
    vi.advanceTimersByTime(LONG_PRESS_MS);
    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it("no longer fires after a finger move of 11 px", () => {
    const onLongPress = vi.fn();
    const press = startLongPress(100, 100, onLongPress);
    press.move(100, 100 + LONG_PRESS_TOLERANCE_PX + 1);
    vi.advanceTimersByTime(LONG_PRESS_MS);
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it("measures the move from where the finger came down, in any direction", () => {
    const onLongPress = vi.fn();
    const press = startLongPress(100, 100, onLongPress);
    press.move(108, 108);
    vi.advanceTimersByTime(LONG_PRESS_MS);
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it("does not fire once cancelled", () => {
    const onLongPress = vi.fn();
    const press = startLongPress(100, 100, onLongPress);
    vi.advanceTimersByTime(LONG_PRESS_MS - 1);
    press.cancel();
    vi.advanceTimersByTime(LONG_PRESS_MS);
    expect(onLongPress).not.toHaveBeenCalled();
  });
});
