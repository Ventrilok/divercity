import type { Browser, Page, TestInfo } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { lv95ToWgs84 } from "../src/lib/coords";
import { sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { mapBox } from "./pointer";
import { SPOTS } from "./spots";

// Geolocation is set per browser context, so each test builds one with the size of its project.
async function openMap(browser: Browser, testInfo: TestInfo, granted: boolean): Promise<Page> {
  const { viewport, isMobile, hasTouch, baseURL } = testInfo.project.use;
  const here = lv95ToWgs84(SPOTS.depthTap[sizeOf(testInfo)]);
  const context = await browser.newContext({
    baseURL,
    viewport,
    isMobile,
    hasTouch,
    ...(granted && {
      permissions: ["geolocation"],
      geolocation: { latitude: here.lat, longitude: here.lon },
    }),
  });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  return page;
}

test("shows where the diver is", async ({ browser }, testInfo) => {
  const page = await openMap(browser, testInfo, true);
  await page.getByRole("button", { name: fr.mapLibre["GeolocateControl.FindMyLocation"] }).click();
  const dot = page.locator(".maplibregl-user-location-dot");
  await expect(dot).toBeVisible();

  // The map flies to the position: wait until the dot rests at the centre of the map area.
  await expect
    .poll(async () => {
      const [box, map] = [await dot.boundingBox(), await mapBox(page)];
      if (!box) return Infinity;
      return Math.hypot(
        box.x + box.width / 2 - (map.x + map.width / 2),
        box.y + box.height / 2 - (map.y + map.height / 2),
      );
    })
    .toBeLessThanOrEqual(10);
  await page.context().close();
});

test("explains when the position is refused", async ({ browser }, testInfo) => {
  const page = await openMap(browser, testInfo, false);
  await page.getByRole("button", { name: fr.mapLibre["GeolocateControl.FindMyLocation"] }).click();
  const alert = page.getByRole("alert");
  await expect(alert).toContainText(fr.locate.unavailable);

  const ok = alert.getByRole("button", { name: fr.locate.dismiss });
  expect((await ok.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await ok.click();
  await expect(alert).toBeHidden();
  await page.context().close();
});
