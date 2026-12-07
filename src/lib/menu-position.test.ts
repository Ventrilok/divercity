import { describe, expect, it } from "vitest";
import { menuPosition } from "./menu-position";

const MENU = { width: 200, height: 150 };
const PHONE_MAP = { width: 390, height: 700 };

describe("menuPosition", () => {
  it("puts the menu's corner on the pressed point when it fits", () => {
    expect(menuPosition({ x: 10, y: 20 }, MENU, PHONE_MAP)).toEqual({ left: 10, top: 20 });
  });

  it("ends the menu at the point near the right edge", () => {
    expect(menuPosition({ x: 300, y: 20 }, MENU, PHONE_MAP)).toEqual({ left: 100, top: 20 });
  });

  it("ends the menu at the point near the bottom edge", () => {
    expect(menuPosition({ x: 10, y: 650 }, MENU, PHONE_MAP)).toEqual({ left: 10, top: 500 });
  });

  it("ends the menu at the bottom edge when the point lies below it", () => {
    expect(menuPosition({ x: 10, y: 690 }, MENU, { width: 390, height: 650 })).toEqual({
      left: 10,
      top: 500,
    });
  });

  it("never goes past the top or left edge of a map smaller than the menu", () => {
    expect(menuPosition({ x: 100, y: 100 }, MENU, { width: 150, height: 120 })).toEqual({
      left: 0,
      top: 0,
    });
  });
});
