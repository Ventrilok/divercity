import { expect, test, type Locator, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { lv95ToWgs84, wgs84ToLv95, type Lv95, type Wgs84 } from "../src/lib/coords";
import { MAX_ZOOM } from "../src/lib/zoom";
import { START } from "../src/map/site";
import { STACK } from "./spots";

function worldPosition(point: Wgs84, zoom: number): { x: number; y: number } {
  const worldSizePx = 512 * 2 ** zoom;
  const latRad = (point.lat * Math.PI) / 180;
  return {
    x: ((point.lon + 180) / 360) * worldSizePx,
    y: (0.5 - Math.log(Math.tan(Math.PI / 4 + latRad / 2)) / (2 * Math.PI)) * worldSizePx,
  };
}

export type Box = { x: number; y: number; width: number; height: number };

export async function mapBox(page: Page): Promise<Box> {
  const box = await page.locator(".map-area").boundingBox();
  if (!box) throw new Error("The map area is not displayed");
  return box;
}

// Waits for a map opened on a linked pin: it goes to the pin only once its tiles are there.
export async function settleOnLink(page: Page, marker: Locator): Promise<void> {
  await page.waitForLoadState("networkidle");
  await stillBox(marker);
}

// Where an element of the map sits once the map is still: two reads of its place, 500 ms apart, agree:
// a busy page may draw nothing for longer than a shorter pause.
export async function stillBox(element: Locator): Promise<Box> {
  // The first look comes at once and settles nothing: the second one, 500 ms later, may.
  let box: Box | null = null;
  await expect
    .poll(
      async () => {
        const before = box;
        box = await element.boundingBox();
        return box !== null && before?.x === box.x && before.y === box.y;
      },
      { intervals: [500] },
    )
    .toBe(true);
  if (!box) throw new Error("The element is not displayed");
  return box;
}

// Where the point sits on screen when `centreOn` is at the centre of the map area: Boudry, at the initial view.
// A map that centres on a pin, from a link, the search or « Déplacer », takes the pin's point.
export function screenPosition(point: Lv95, map: Box, centreOn?: Lv95): { x: number; y: number } {
  const target = worldPosition(lv95ToWgs84(point), START.zoom);
  const centre = worldPosition(centreOn ? lv95ToWgs84(centreOn) : START.center, START.zoom);
  return {
    x: map.x + map.width / 2 + (target.x - centre.x),
    y: map.y + map.height / 2 + (target.y - centre.y),
  };
}

// A view a link names: the centre is rounded to 5 decimals, as a link writes it.
export type MapViewAt = { centre: Wgs84; zoom: number };

export function viewAt(centre: Lv95, zoom: number): MapViewAt {
  const { lat, lon } = lv95ToWgs84(centre);
  return { centre: { lat: Number(lat.toFixed(5)), lon: Number(lon.toFixed(5)) }, zoom };
}

export function viewLink(at: MapViewAt, layer?: string): string {
  const view = layer ? `&view=${layer}` : "";
  return `/?lat=${at.centre.lat.toFixed(5)}&lon=${at.centre.lon.toFixed(5)}&zoom=${at.zoom.toFixed(1)}${view}`;
}

// The map on STACK at its closest zoom, where no pins group: other tests' pins lie on STACK too.
export const STACK_CLOSE_UP = viewLink(viewAt(STACK, MAX_ZOOM));

// Where a point sits on screen on a map opened on `at`. Works from the rounded centre: going back to LV95 would add metres of error.
export function screenPositionInView(
  point: Lv95,
  map: Box,
  at: MapViewAt,
): { x: number; y: number } {
  const target = worldPosition(lv95ToWgs84(point), at.zoom);
  const centre = worldPosition(at.centre, at.zoom);
  return {
    x: map.x + map.width / 2 + (target.x - centre.x),
    y: map.y + map.height / 2 + (target.y - centre.y),
  };
}

// Test names end with "<size> <13-digit stamp>"; a pin's label adds its type after a comma.
const TEST_NAME = / (phone|tablet|desktop) \d{13}(,|$)/;

/**
 * Fails at once when a pin or site no test made lies under the touch: divers fill the shore at Boudry plage with
 * pins, and a touch on one of theirs would make the test fail later for no clear reason.
 */
export async function expectNoDiversPinAt(page: Page, { x, y }: { x: number; y: number }) {
  const under = await page.evaluate(
    ([px, py]) =>
      document
        .elementFromPoint(px, py)
        ?.closest(".pin-marker, .pin-group, .site-marker")
        ?.getAttribute("aria-label") ?? null,
    [x, y] as const,
  );
  if (under !== null && !TEST_NAME.test(under)) {
    throw new Error(
      `« ${under} », which no test made, lies under the touch at ${Math.round(x)}, ${Math.round(y)} px: ` +
        "move this test's spot (e2e/spots.ts) away from it.",
    );
  }
}

export async function tapInView(page: Page, point: Lv95, at: MapViewAt): Promise<void> {
  const { x, y } = screenPositionInView(point, await mapBox(page), at);
  await expectNoDiversPinAt(page, { x, y });
  if (test.info().project.use.hasTouch) {
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.click(x, y);
  }
}

// Touches the screen on a touch project, clicks otherwise, where the point sits at the initial view.
export async function tapAt(page: Page, point: Lv95, centreOn?: Lv95): Promise<void> {
  const { x, y } = screenPosition(point, await mapBox(page), centreOn);
  await expectNoDiversPinAt(page, { x, y });
  if (test.info().project.use.hasTouch) {
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.click(x, y);
  }
}

// Reads a position as the panel writes it, in WGS 84 decimal: "46.53996, 6.59242".
export function readWgs84AsLv95(text: string): Lv95 {
  const found = /(\d+\.\d+), (\d+\.\d+)/.exec(text);
  if (!found?.[1] || !found[2]) throw new Error(`No position in: ${text}`);
  return wgs84ToLv95({ lat: Number(found[1]), lon: Number(found[2]) });
}

// Where a point sits on screen: at the initial view, or in the view a link named.
function screenOf(point: Lv95, map: Box, at?: MapViewAt) {
  return at ? screenPositionInView(point, map, at) : screenPosition(point, map);
}

// A finger held on the screen, sent through the Chrome protocol: Playwright has no long touch. MapLibre calls it
// a long press after 500 ms; `whileHeld` runs at 900 ms, before the finger lifts, and may move the finger.
export async function holdFinger(
  page: Page,
  { x, y }: { x: number; y: number },
  whileHeld?: (finger: Finger) => Promise<void>,
): Promise<void> {
  await expectNoDiversPinAt(page, { x, y });
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await new Promise((resolve) => setTimeout(resolve, 900));
  await whileHeld?.(async (dx) => {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x + dx, y }],
    });
  });
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await session.detach();
}

// A finger held where the point sits: at the initial view, or in the view a link named.
export async function longPressAt(
  page: Page,
  point: Lv95,
  options: { at?: MapViewAt; whileHeld?: (finger: Finger) => Promise<void> } = {},
): Promise<void> {
  await holdFinger(page, screenOf(point, await mapBox(page), options.at), options.whileHeld);
}

// Moves the held finger `dx` pixels to the right.
export type Finger = (dx: number) => Promise<void>;

// What opens the menu of the map: a long press on a touch screen, a right click with a mouse.
export async function pressAt(
  page: Page,
  point: Lv95,
  whileHeld?: (finger: Finger) => Promise<void>,
): Promise<void> {
  if (test.info().project.use.hasTouch) {
    await longPressAt(page, point, { whileHeld });
    return;
  }
  const { x, y } = screenPosition(point, await mapBox(page));
  await expectNoDiversPinAt(page, { x, y });
  await page.mouse.click(x, y, { button: "right" });
}

// Starts a placement at the point: opens the menu there and chooses "Ajouter une épingle".
export async function pressToPlace(
  page: Page,
  point: Lv95,
  whileHeld?: (finger: Finger) => Promise<void>,
): Promise<void> {
  await pressAt(page, point, whileHeld);
  await page.getByRole("menuitem", { name: fr.pins.add }).click();
}

export async function pointAt(page: Page, point: Lv95): Promise<void> {
  const { x, y } = screenPosition(point, await mapBox(page));
  await expectNoDiversPinAt(page, { x, y });
  if (test.info().project.use.hasTouch) {
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.move(x, y);
  }
}

// Drags the map from just above its centre, where a marker over the centre can be: while a point follows the map,
// the markers let it through. `start` moves the start from there. The finger or button is held still for 250 ms
// before it lets go, so MapLibre adds no inertia.
export async function dragMap(
  page: Page,
  dx: number,
  dy: number,
  start = { x: 0, y: 0 },
): Promise<void> {
  const box = await mapBox(page);
  const from = { x: box.x + box.width / 2 + start.x, y: box.y + box.height / 2 - 20 + start.y };
  const steps = 12;
  const at = (step: number) => ({
    x: from.x + (dx * step) / steps,
    y: from.y + (dy * step) / steps,
  });
  if (test.info().project.use.hasTouch) {
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
    for (let step = 1; step <= steps; step += 1) {
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [at(step)],
      });
      await page.waitForTimeout(16);
    }
    await page.waitForTimeout(250);
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await session.detach();
    return;
  }
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(at(steps).x, at(steps).y, { steps });
  await page.waitForTimeout(250);
  await page.mouse.up();
}
