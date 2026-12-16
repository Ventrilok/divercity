import { expect, test } from "@playwright/test";
import type { Lv95 } from "../src/lib/coords";
import { SITE_RADIUS_M } from "../src/lib/nearest-sites";
import {
  DEPTH_POINTS,
  LONG_PRESS_SPOTS,
  MEASURE,
  MEASURE_PINS,
  PIN_MENU_SPOTS,
  SPOTS,
  STACK,
  STATUS_B,
  TEST_SITE,
  TYPED_SPOTS,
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
    const target = row === "depthTap" || row === "deselectBare" ? touches : pins;
    target[`${row}.${size}`] = sizes[size];
  }
}
for (const size of SIZES) {
  const { names, marker } = SPOTS;
  pins[`names+160.${size}`] = { e: names[size].e, n: names[size].n + 160 };
  touches[`marker bare.${size}`] = { e: marker[size].e, n: 1_200_500 };
  touches[`long press.${size}`] = LONG_PRESS_SPOTS[size];
  pins[`pin menu.${size}`] = PIN_MENU_SPOTS[size];
  pins[`typed.${size}`] = TYPED_SPOTS.pin[size];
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
    // The two pins of « names every pin » are 160 m apart on purpose.
    if (a.startsWith("names") && b.startsWith("names")) continue;
    // Nothing clicks the second pin: its marker only must not cover another.
    const min = a.startsWith("names+") || b.startsWith("names+") ? 150 : MIN_APART_M;
    expect(apartM(pa, pb), `${a} and ${b}`).toBeGreaterThanOrEqual(min);
  }
});

// The pins with a test site of their own lie elsewhere; every other one goes on a site at TEST_SITE.
const ownSite = /^(pinP|pinQ|pin menu|typed)/;

test("keeps every pin without a site of its own within 1 km of the test site", () => {
  for (const [name, point] of Object.entries(pins).filter(([name]) => !ownSite.test(name))) {
    expect(apartM(point, TEST_SITE), name).toBeLessThanOrEqual(SITE_RADIUS_M);
  }
});
