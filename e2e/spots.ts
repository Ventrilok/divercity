import type { Lv95 } from "../src/lib/coords";
import type { Size } from "./divers";

// Where tests put or touch pins. Tests share one database and run at the same time, so points stay 200 m
// (about 60 px at the initial zoom) from one another and from the points of depth.spec.ts, inside the part
// of a phone screen that no control covers. Tests that reach their pins through the list put them on STACK.
export const STACK: Lv95 = { e: 2_557_400, n: 1_200_900 };
export const SPOTS = {
  marker: {
    phone: { e: 2_556_600, n: 1_200_900 },
    tablet: { e: 2_556_800, n: 1_200_900 },
    desktop: { e: 2_557_000, n: 1_200_900 },
  },
  sheet: {
    phone: { e: 2_556_600, n: 1_200_700 },
    tablet: { e: 2_556_800, n: 1_200_700 },
    desktop: { e: 2_557_000, n: 1_200_700 },
  },
  label: {
    phone: { e: 2_556_600, n: 1_201_100 },
    tablet: { e: 2_556_800, n: 1_201_100 },
    desktop: { e: 2_557_000, n: 1_201_100 },
  },
  create: {
    phone: { e: 2_557_200, n: 1_199_900 },
    tablet: { e: 2_557_500, n: 1_199_900 },
    desktop: { e: 2_557_200, n: 1_199_500 },
  },
  link: {
    phone: { e: 2_556_600, n: 1_200_300 },
    tablet: { e: 2_556_800, n: 1_200_300 },
    desktop: { e: 2_556_800, n: 1_200_100 },
  },
  // In deep water, where the model gives a depth. No test saves a pin here: placement.spec.ts reads a depth, then opens a form it never saves.
  depthTap: {
    phone: { e: 2_557_100, n: 1_200_400 },
    tablet: { e: 2_557_200, n: 1_199_700 },
    desktop: { e: 2_557_300, n: 1_200_400 },
  },
  // In deep water, where the model gives a depth.
  move: {
    phone: { e: 2_557_500, n: 1_199_500 },
    tablet: { e: 2_556_900, n: 1_199_600 },
    desktop: { e: 2_556_900, n: 1_199_900 },
  },
} satisfies Record<string, Record<Size, Lv95>>;

// Where measure.spec.ts taps, at zoom 17. No pin is ever saved here: the line and its two ends must stay clear of markers.
export const MEASURE = {
  a: { e: 2_557_240, n: 1_201_120 },
  b: { e: 2_557_300, n: 1_201_200 },
  centre: { e: 2_557_270, n: 1_201_160 },
} satisfies Record<string, Lv95>;

// Two pins 300 m apart, for a measure from pin to pin. The line between them runs along the southern edge of the data, where some points have no depth.
export const MEASURE_PINS = {
  p: { e: 2_556_700, n: 1_199_300 },
  q: { e: 2_557_000, n: 1_199_300 },
} satisfies Record<string, Lv95>;

// Where a long press (touch) or a right click (mouse) starts a placement. No pin is saved here.
export const LONG_PRESS_SPOTS = {
  phone: { e: 2_557_200, n: 1_200_100 },
  tablet: { e: 2_557_500, n: 1_200_100 },
  desktop: { e: 2_557_500, n: 1_200_100 },
} satisfies Record<Size, Lv95>;
