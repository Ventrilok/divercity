import { describe, expect, it } from "vitest";
import { PIN_ICON_PATHS, type PinIcon } from "./pin-look";

const ICONS: PinIcon[] = ["anchor", "cube", "peak", "fish", "flag", "warning", "dot", "plus"];

describe("PIN_ICON_PATHS", () => {
  it.each(ICONS)("has a path for %s", (icon) => {
    expect(PIN_ICON_PATHS[icon]).toMatch(/^M/);
  });
});
