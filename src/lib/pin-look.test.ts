import { describe, expect, it } from "vitest";
import {
  NEW_PIN_COLOR,
  PIN_ICON_PATHS,
  PIN_RING_COLOR,
  pinOutline,
  type PinIcon,
} from "./pin-look";

const WRECK = "var(--pin-epave)";

const ICONS: PinIcon[] = [
  "anchor",
  "cube",
  "bust",
  "peak",
  "fish",
  "flag",
  "warning",
  "dot",
  "plus",
];

describe("PIN_ICON_PATHS", () => {
  it.each(ICONS)("has a path for %s", (icon) => {
    expect(PIN_ICON_PATHS[icon]).toMatch(/^M/);
  });
});

describe("pinOutline", () => {
  it("is a thin ring when not chosen", () => {
    expect(pinOutline(WRECK, false)).toEqual({ color: PIN_RING_COLOR, widthPx: 2 });
  });

  it("is accent and 3 px on a chosen wreck", () => {
    expect(pinOutline(WRECK, true)).toEqual({ color: NEW_PIN_COLOR, widthPx: 3 });
  });

  it("stays the ring colour on a chosen new pin, whose drop is the accent", () => {
    expect(pinOutline(NEW_PIN_COLOR, true)).toEqual({ color: PIN_RING_COLOR, widthPx: 3 });
  });
});
