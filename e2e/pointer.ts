import { test, type Page } from "@playwright/test";
import { lv95ToWgs84, type Lv95, type Wgs84 } from "../src/lib/coords";
import { BOUDRY } from "../src/map/site";

const WORLD_SIZE_PX = 512 * 2 ** BOUDRY.zoom;

function worldPosition(point: Wgs84): { x: number; y: number } {
  const latRad = (point.lat * Math.PI) / 180;
  return {
    x: ((point.lon + 180) / 360) * WORLD_SIZE_PX,
    y: (0.5 - Math.log(Math.tan(Math.PI / 4 + latRad / 2)) / (2 * Math.PI)) * WORLD_SIZE_PX,
  };
}

// Where the point sits on screen at the initial view: Boudry centred in the viewport.
export function screenPosition(
  point: Lv95,
  viewport: { width: number; height: number },
): { x: number; y: number } {
  const target = worldPosition(lv95ToWgs84(point));
  const centre = worldPosition(BOUDRY.center);
  return {
    x: viewport.width / 2 + (target.x - centre.x),
    y: viewport.height / 2 + (target.y - centre.y),
  };
}

export async function pointAt(page: Page, point: Lv95): Promise<void> {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("The viewport size is not set");
  const { x, y } = screenPosition(point, viewport);
  if (test.info().project.use.hasTouch) {
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.move(x, y);
  }
}
