import { expect, test } from "@playwright/test";
import type { Lv95 } from "../src/lib/coords";
import {
  DEPTH_POINTS,
  LONG_PRESS_SPOTS,
  MEASURE,
  MEASURE_PINS,
  PIN_MENU_SPOTS,
  SPOTS,
  STACK,
  STATUS_B,
} from "./spots";

const SIZES = ["phone", "tablet", "desktop"] as const;
const MIN_APART_M = 200;

// Where pins are saved, and where a pin is touched or read (the touch spots may be near one another).
const pins: Record<string, Lv95> = {
  stack: STACK,
  statusB: STATUS_B,
  pinP: MEASURE_PINS.p,
  pinQ: MEASURE_PINS.q,
};
const touches: Record<string, Lv95> = { measure: MEASURE.centre };
for (const [row, sizes] of Object.entries(SPOTS)) {
  for (const size of SIZES) {
    const target = row === "depthTap" ? touches : pins;
    target[`${row}.${size}`] = sizes[size];
  }
}
for (const size of SIZES) {
  const { names, deselect, marker } = SPOTS;
  pins[`names+100.${size}`] = { e: names[size].e, n: names[size].n + 100 };
  touches[`deselect bare.${size}`] = { e: deselect[size].e, n: deselect[size].n - 400 };
  touches[`marker bare.${size}`] = { e: marker[size].e, n: 1_200_500 };
  touches[`long press.${size}`] = LONG_PRESS_SPOTS[size];
  pins[`pin menu.${size}`] = PIN_MENU_SPOTS[size];
}
for (const [name, point] of Object.entries(DEPTH_POINTS)) touches[`depth.${name}`] = point;

const apartM = (a: Lv95, b: Lv95) => Math.hypot(a.e - b.e, a.n - b.n);

test("keeps every test pin 200 m from every other pin and touch", () => {
  const pairs = [
    ...Object.entries(pins).flatMap(([a, pa], i) =>
      Object.entries(pins)
        .slice(i + 1)
        .map(([b, pb]) => [a, pa, b, pb] as const),
    ),
    ...Object.entries(pins).flatMap(([a, pa]) =>
      Object.entries(touches).map(([b, pb]) => [a, pa, b, pb] as const),
    ),
  ];
  for (const [a, pa, b, pb] of pairs) {
    // The two pins of « names every pin » are 100 m apart on purpose.
    if (a.startsWith("names") && b.startsWith("names")) continue;
    // Nothing clicks the second pin: its marker only must not cover another.
    const min = a.startsWith("names+") || b.startsWith("names+") ? 150 : MIN_APART_M;
    expect(apartM(pa, pb), `${a} and ${b}`).toBeGreaterThanOrEqual(min);
  }
});
