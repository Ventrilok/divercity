import { describe, expect, it } from "vitest";
import { keyMove } from "./type-keys";

const labels = ["Épave", "Structure", "Statue", "Relief"];

describe("keyMove", () => {
  it("moves with the arrows, and stops at both ends", () => {
    expect(keyMove("ArrowDown", 1, labels)).toEqual({ kind: "show", index: 2 });
    expect(keyMove("ArrowDown", 3, labels)).toEqual({ kind: "show", index: 3 });
    expect(keyMove("ArrowUp", 0, labels)).toEqual({ kind: "show", index: 0 });
  });

  it("jumps to the first and the last choice", () => {
    expect(keyMove("Home", 2, labels)).toEqual({ kind: "show", index: 0 });
    expect(keyMove("End", 0, labels)).toEqual({ kind: "show", index: 3 });
  });

  it("chooses on Enter and Space, and closes on Escape and Tab", () => {
    expect(keyMove("Enter", 1, labels)).toEqual({ kind: "choose" });
    expect(keyMove(" ", 1, labels)).toEqual({ kind: "choose" });
    expect(keyMove("Escape", 1, labels)).toEqual({ kind: "close" });
    expect(keyMove("Tab", 1, labels)).toEqual({ kind: "close" });
  });

  it("goes to the next choice that starts with a letter typed, round the list", () => {
    expect(keyMove("s", 0, labels)).toEqual({ kind: "show", index: 1 });
    expect(keyMove("S", 1, labels)).toEqual({ kind: "show", index: 2 });
    expect(keyMove("s", 2, labels)).toEqual({ kind: "show", index: 1 });
  });

  it("ignores a letter no choice starts with, and other keys", () => {
    expect(keyMove("z", 0, labels)).toBeNull();
    expect(keyMove("Shift", 0, labels)).toBeNull();
  });
});
