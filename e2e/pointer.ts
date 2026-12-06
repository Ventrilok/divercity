import { test, type Page } from "@playwright/test";
import { lv95ToWgs84, type Lv95, type Wgs84 } from "../src/lib/coords";
import { BOUDRY } from "../src/map/site";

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

// Where the point sits on screen when `centreOn` is at the centre of the map area: Boudry, at the initial view.
// Opening a pin recentres the map on it, so a test that opens a pin passes the pin's point.
export function screenPosition(point: Lv95, map: Box, centreOn?: Lv95): { x: number; y: number } {
  const target = worldPosition(lv95ToWgs84(point), BOUDRY.zoom);
  const centre = worldPosition(centreOn ? lv95ToWgs84(centreOn) : BOUDRY.center, BOUDRY.zoom);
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

export async function tapInView(page: Page, point: Lv95, at: MapViewAt): Promise<void> {
  const { x, y } = screenPositionInView(point, await mapBox(page), at);
  if (test.info().project.use.hasTouch) {
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.click(x, y);
  }
}

// Touches the screen on a touch project, clicks otherwise, where the point sits at the initial view.
export async function tapAt(page: Page, point: Lv95, centreOn?: Lv95): Promise<void> {
  const { x, y } = screenPosition(point, await mapBox(page), centreOn);
  if (test.info().project.use.hasTouch) {
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.click(x, y);
  }
}

// Reads a position as the panel writes it: "2'557'000, 1'200'300".
export function readLv95(text: string): Lv95 {
  const found = /(\d{1,3}(?:'\d{3})*), (\d{1,3}(?:'\d{3})*)/.exec(text);
  if (!found?.[1] || !found[2]) throw new Error(`No position in: ${text}`);
  return { e: Number(found[1].replaceAll("'", "")), n: Number(found[2].replaceAll("'", "")) };
}

// A finger held on the screen for 700 ms, sent through the Chrome protocol: Playwright has no long touch.
export async function longPressAt(page: Page, point: Lv95): Promise<void> {
  const { x, y } = screenPosition(point, await mapBox(page));
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await new Promise((resolve) => setTimeout(resolve, 700));
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await session.detach();
}

export async function pointAt(page: Page, point: Lv95): Promise<void> {
  const { x, y } = screenPosition(point, await mapBox(page));
  if (test.info().project.use.hasTouch) {
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.move(x, y);
  }
}
