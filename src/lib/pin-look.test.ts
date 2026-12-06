import { describe, expect, it } from "vitest";
import { NEW_PIN_COLOR, PIN_ICON_PATHS, pinOutline, type PinIcon } from "./pin-look";

const ICONS: PinIcon[] = ["anchor", "cube", "peak", "fish", "flag", "warning", "dot", "plus"];

describe("PIN_ICON_PATHS", () => {
  it.each(ICONS)("has a path for %s", (icon) => {
    expect(PIN_ICON_PATHS[icon]).toMatch(/^M/);
  });
});

describe("pinOutline", () => {
  it("is thin and white when not chosen", () => {
    expect(pinOutline("#6B4E9B", false)).toEqual({ color: "#fff", widthPx: 2 });
  });

  it("is accent and 3 px on a chosen wreck", () => {
    expect(pinOutline("#6B4E9B", true)).toEqual({ color: NEW_PIN_COLOR, widthPx: 3 });
  });

  it("stays white on a chosen new pin, whose drop is the accent", () => {
    expect(pinOutline(NEW_PIN_COLOR, true)).toEqual({ color: "#fff", widthPx: 3 });
  });
});
