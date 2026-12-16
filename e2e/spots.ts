import type { Lv95 } from "../src/lib/coords";
import type { Size } from "./divers";

// Where tests put or touch pins. Tests share one database and run at the same time, and a marker is a 44 px
// target (about 70 m across, 140 m north of its tip), so points stay 200 m (about 60 px at the initial zoom)
// from one another, inside the part of a phone screen that no control covers. e2e/spots.spec.ts checks it. Tests that reach their pins through the list put them on STACK.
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
    tablet: { e: 2_556_750, n: 1_199_750 },
    desktop: { e: 2_556_800, n: 1_200_100 },
  },
  // In deep water, where the model gives a depth. No test saves a pin here: placement.spec.ts reads a depth, then opens a form it never saves.
  depthTap: {
    phone: { e: 2_557_100, n: 1_200_400 },
    tablet: { e: 2_557_200, n: 1_199_700 },
    desktop: { e: 2_557_300, n: 1_200_400 },
  },
  // « names every pin »: a pin here and another 100 m north of it, which only has to be 150 m from the rest.
  names: {
    phone: { e: 2_557_200, n: 1_200_850 },
    tablet: { e: 2_557_600, n: 1_200_300 },
    desktop: { e: 2_556_350, n: 1_200_300 },
  },
  // Two pins 10 m apart (markers.spec.ts « keeps the chosen pin on top »), at zoom 17 only.
  crowd: {
    phone: { e: 2_556_350, n: 1_200_650 },
    tablet: { e: 2_557_550, n: 1_200_750 },
    desktop: { e: 2_556_400, n: 1_199_900 },
  },
  // deselect.spec.ts: a pin here, and a touch on bare water (deselectBare).
  deselect: {
    phone: { e: 2_557_200, n: 1_200_600 },
    tablet: { e: 2_556_650, n: 1_199_950 },
    desktop: { e: 2_556_500, n: 1_200_100 },
  },
  // 400 m south of the pin; on a phone 300 m west and 90 m south, as the open sheet leaves a short map whose
  // top and bottom the view buttons and the depth card cover; on a desktop up and to the right, as the pin's card
  // hangs under it.
  deselectBare: {
    phone: { e: 2_556_900, n: 1_200_510 },
    tablet: { e: 2_556_650, n: 1_199_550 },
    desktop: { e: 2_557_100, n: 1_200_400 },
  },
  // In deep water, where the model gives a depth.
  move: {
    phone: { e: 2_557_500, n: 1_199_500 },
    tablet: { e: 2_556_900, n: 1_199_600 },
    desktop: { e: 2_556_900, n: 1_199_900 },
  },
} satisfies Record<string, Record<Size, Lv95>>;

// The second pin of « does not bring a pin's share status back », desktop only.
export const STATUS_B: Lv95 = { e: 2_557_450, n: 1_200_550 };

// Where depth.spec.ts points. Known readings: DEEP 121,4 m, PLATEAU 3,2 m, LAND and NORTH none. No pin is saved here.
export const DEPTH_POINTS = {
  deep: { e: 2_557_400, n: 1_199_700 },
  plateau: { e: 2_556_932, n: 1_200_276 },
  land: { e: 2_556_800, n: 1_200_400 },
  // 15 km north of Boudry, beyond the tiles of the lake. East enough to stay clear of the view buttons on a 600 px
  // map, as at 1280 px beside the menu and the panel.
  north: { e: 2_557_400, n: 1_215_000 },
} satisfies Record<string, Lv95>;

// Where measure.spec.ts taps, at zoom 17. No pin is ever saved here: the line and its two ends must stay clear of markers.
export const MEASURE = {
  a: { e: 2_557_240, n: 1_201_120 },
  b: { e: 2_557_300, n: 1_201_200 },
  centre: { e: 2_557_270, n: 1_201_160 },
} satisfies Record<string, Lv95>;

// Two pins 300 m apart, for a measure from pin to pin. The line between them runs 16 km north of Boudry, beyond the tiles of every lake, where no point has a depth.
export const MEASURE_PINS = {
  p: { e: 2_557_100, n: 1_216_000 },
  q: { e: 2_557_400, n: 1_216_000 },
} satisfies Record<string, Lv95>;

// Where pin-menu.spec.ts puts its pin, seen at zoom 17: in corners of the site, 280 m from any other pin or
// touch. « keeps an open form » adds a second pin 40 m north of it.
export const PIN_MENU_SPOTS = {
  phone: { e: 2_556_400, n: 1_201_300 },
  tablet: { e: 2_557_600, n: 1_201_300 },
  desktop: { e: 2_556_400, n: 1_199_400 },
} satisfies Record<Size, Lv95>;

// Where a long press (touch) or a right click (mouse) opens the menu. No pin is saved here.
export const LONG_PRESS_SPOTS = {
  phone: { e: 2_557_200, n: 1_200_100 },
  tablet: { e: 2_557_500, n: 1_200_100 },
  desktop: { e: 2_557_500, n: 1_200_100 },
} satisfies Record<Size, Lv95>;
