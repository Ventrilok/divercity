import type { Lv95 } from "../src/lib/coords";
import type { Size } from "./divers";

// The entry of the test site of every pin put near Boudry without a site of its own (see `testPins` in fixtures.ts):
// within 1 km of all of them. Where Boudry plage's entry was seeded, the centre of the initial view: its label, at
// the height of the map's middle, takes the place tests already left to Boudry plage's.
export const TEST_SITE: Lv95 = { e: 2_557_000, n: 1_200_300 };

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
  // Two pins 10 m apart (markers.spec.ts « keeps the chosen pin on top »), at zoom 18 only, where they do not group.
  crowd: {
    phone: { e: 2_556_350, n: 1_200_650 },
    tablet: { e: 2_557_550, n: 1_200_750 },
    desktop: { e: 2_556_400, n: 1_199_900 },
  },
  // deselect.spec.ts: a pin here, and a touch on bare water (deselectBare).
  deselect: {
    phone: { e: 2_557_200, n: 1_200_600 },
    tablet: { e: 2_556_650, n: 1_199_950 },
    desktop: { e: 2_556_440, n: 1_200_100 },
  },
  // 400 m south of the pin; on a phone 300 m west and 90 m south, as the open sheet leaves a short map whose
  // top and bottom the view buttons and the depth card cover; on a desktop up and to the right, beside
  // the pin's card, which stands above it.
  deselectBare: {
    phone: { e: 2_556_900, n: 1_200_510 },
    tablet: { e: 2_556_650, n: 1_199_550 },
    desktop: { e: 2_557_100, n: 1_200_400 },
  },
  // pin-preview.spec.ts: a pin the mouse rests on and the keyboard reaches, or a finger taps. On a phone, south of the
  // test site's label, whose pill reaches 200 px east of the map's middle.
  preview: {
    phone: { e: 2_557_050, n: 1_200_050 },
    tablet: { e: 2_557_650, n: 1_199_700 },
    desktop: { e: 2_556_400, n: 1_199_650 },
  },
  // In deep water, where the model gives a depth.
  move: {
    phone: { e: 2_557_500, n: 1_199_500 },
    tablet: { e: 2_556_900, n: 1_199_600 },
    desktop: { e: 2_556_900, n: 1_199_900 },
  },
} satisfies Record<string, Record<Size, Lv95>>;

// Open water 4 to 5 km south of Boudry, where create.spec.ts opens the form of a pin far from Boudry plage: its own
// test sites, 400 m north and 900 m south, are the only ones within 1 km, as those of the other screen sizes, of
// sites.spec.ts and of pins-page.spec.ts lie 1.2 km away at least. edit.spec.ts puts a pin here, with its site
// 500 m north.
export const NEW_SITE_SPOTS = {
  phone: { e: 2_557_000, n: 1_195_500 },
  tablet: { e: 2_558_500, n: 1_195_500 },
  desktop: { e: 2_560_000, n: 1_195_500 },
} satisfies Record<Size, Lv95>;

// 5 km east of Boudry, off Neuchâtel, where position.spec.ts types the position of a pin, whose test site is 300 m
// north, and, 1 km south, of a new site: far from every other test's pins, touches and sites.
export const TYPED_SPOTS = {
  pin: {
    phone: { e: 2_562_000, n: 1_200_000 },
    tablet: { e: 2_562_500, n: 1_200_000 },
    desktop: { e: 2_563_000, n: 1_200_000 },
  },
  site: {
    phone: { e: 2_562_000, n: 1_199_000 },
    tablet: { e: 2_562_500, n: 1_199_000 },
    desktop: { e: 2_563_000, n: 1_199_000 },
  },
} satisfies Record<string, Record<Size, Lv95>>;

// The second pin of « does not bring a pin's share status back », desktop only.
export const STATUS_B: Lv95 = { e: 2_557_450, n: 1_200_550 };

// Where depth.spec.ts points. Known readings: DEEP 121,4 m, PLATEAU 2,1 m, LAND and NORTH none. No pin is saved here.
export const DEPTH_POINTS = {
  deep: { e: 2_557_400, n: 1_199_700 },
  // On the shallows of the southern shore, 6 km from Boudry plage, whose shelf divers fill with pins: read on a
  // map opened there.
  plateau: { e: 2_560_990, n: 1_195_570 },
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

// Two pins 300 m apart, for a measure from pin to pin. The line between them runs 15 km north of Boudry, beyond the tiles of every lake, where no point has a depth.
// Their test site, off every lake, is 300 m north of the line's middle.
export const MEASURE_PINS = {
  p: { e: 2_557_100, n: 1_216_000 },
  q: { e: 2_557_400, n: 1_216_000 },
} satisfies Record<string, Lv95>;

// Where pin-menu.spec.ts puts its pin, seen at zoom 17: in corners of the site, 280 m from any other pin or
// touch. « keeps an open form » adds a second pin 40 m north of it. Its test site lies 600 m away, off screen and
// away from the other tests' spots: north of the two northern spots, south of the southern one.
export const PIN_MENU_SPOTS = {
  phone: { e: 2_556_400, n: 1_201_300 },
  tablet: { e: 2_557_600, n: 1_201_300 },
  desktop: { e: 2_556_400, n: 1_199_400 },
} satisfies Record<Size, Lv95>;

// Where a long press (touch) or a right click (mouse) opens the menu. No pin is saved here. On a phone, north of the
// test site's label and in open water 200 m east of the shore, where map-menu.spec.ts presses again once the map has
// moved 60 px east: away from the pins divers put along the shore at Boudry plage.
export const LONG_PRESS_SPOTS = {
  phone: { e: 2_557_290, n: 1_200_410 },
  tablet: { e: 2_557_500, n: 1_200_100 },
  desktop: { e: 2_557_500, n: 1_200_100 },
} satisfies Record<Size, Lv95>;
