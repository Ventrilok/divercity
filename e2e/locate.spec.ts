import type { Browser, Page, TestInfo } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { lv95ToWgs84 } from "../src/lib/coords";
import { sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { focusedName } from "./panel";
import { mapBox, viewAt, viewLink } from "./pointer";
import { MEASURE, SPOTS } from "./spots";
import { chooseView } from "./views";

type Permission = "granted" | "unset" | "denied";

// Geolocation is set per browser context, so each test builds one with the size of its project.
async function openMap(
  browser: Browser,
  testInfo: TestInfo,
  permission: Permission,
  path = "/",
): Promise<Page> {
  const { viewport, isMobile, hasTouch, baseURL } = testInfo.project.use;
  const here = lv95ToWgs84(SPOTS.depthTap[sizeOf(testInfo)]);
  const context = await browser.newContext({
    baseURL,
    viewport,
    isMobile,
    hasTouch,
    ...(permission === "granted" && {
      permissions: ["geolocation"],
      geolocation: { latitude: here.lat, longitude: here.lon },
    }),
  });
  const page = await context.newPage();
  if (permission === "denied") {
    // What a browser reports on every visit after the diver once answered « Bloquer ».
    await page.addInitScript(() => {
      const refusal = {
        code: 1,
        message: "User denied Geolocation",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      } as const;
      const denied = Object.assign(new EventTarget(), {
        name: "geolocation",
        state: "denied",
        onchange: null,
      } as const);
      navigator.geolocation.getCurrentPosition = (_found, fail) => fail?.(refusal);
      navigator.permissions.query = () => Promise.resolve(denied);
    });
  }
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  return page;
}

const locateButton = (page: Page) =>
  page.getByRole("button", { name: fr.mapLibre["GeolocateControl.FindMyLocation"] });

async function distanceFromCentre(page: Page): Promise<number> {
  const dot = page.locator(".maplibregl-user-location-dot");
  const [box, map] = [await dot.boundingBox(), await mapBox(page)];
  if (!box) return Infinity;
  return Math.hypot(
    box.x + box.width / 2 - (map.x + map.width / 2),
    box.y + box.height / 2 - (map.y + map.height / 2),
  );
}

test("centres once on the diver without writing the address, then follows his own moves", async ({
  browser,
}, testInfo) => {
  const elsewhere = viewLink(viewAt(MEASURE.centre, 17));
  const page = await openMap(browser, testInfo, "granted", elsewhere);
  const addressBefore = page.url();
  await locateButton(page).click();
  await expect(page.locator(".maplibregl-user-location-dot")).toBeVisible();
  await expect.poll(() => distanceFromCentre(page)).toBeLessThanOrEqual(10);
  expect(page.url()).toBe(addressBefore);

  // The map does not follow the diver by itself afterwards.
  await page.waitForTimeout(1500);
  expect(await distanceFromCentre(page)).toBeLessThanOrEqual(10);
  expect(page.url()).toBe(addressBefore);

  await page.locator("canvas.maplibregl-canvas").focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => page.url()).not.toBe(addressBefore);
  await page.context().close();
});

test("keeps the diver's position out of the address when the view changes next", async ({
  browser,
}, testInfo) => {
  const at = viewAt(MEASURE.centre, 17);
  const page = await openMap(browser, testInfo, "granted", viewLink(at));
  await locateButton(page).click();
  await expect.poll(() => distanceFromCentre(page)).toBeLessThanOrEqual(10);
  await chooseView(page, fr.views.aerial);
  await expect.poll(() => new URL(page.url()).searchParams.get("view")).toBe("aerial");
  const address = new URL(page.url()).searchParams;
  expect(address.get("lat")).toBe(at.centre.lat.toFixed(5));
  expect(address.get("lon")).toBe(at.centre.lon.toFixed(5));
  await page.context().close();
});

test("keeps the diver's position out of the address when a site's sheet opens there, or the window changes", async ({
  browser,
}, testInfo) => {
  const page = await openMap(browser, testInfo, "granted", viewLink(viewAt(MEASURE.centre, 17)));
  const before = page.url();
  await locateButton(page).click();
  await expect.poll(() => distanceFromCentre(page)).toBeLessThanOrEqual(10);
  // Any site: the map makes room for its card, then for its sheet.
  await page.locator(".map-area .site-marker").first().press("Enter");
  await expect(focusedName(page)).toBeVisible();
  await focusedName(page).press("Enter");
  await expect(page.locator(".site-sheet")).toBeVisible();
  await page.waitForTimeout(1000);
  expect(page.url()).toBe(before);
  await page.setViewportSize({ width: 700, height: 700 });
  await page.waitForTimeout(1000);
  expect(page.url()).toBe(before);
  await page.context().close();
});

test("explains when the position is refused", async ({ browser }, testInfo) => {
  const page = await openMap(browser, testInfo, "unset");
  await locateButton(page).click();
  const alert = page.getByRole("alert");
  await expect(alert).toContainText(fr.locate.unavailable);

  const ok = alert.getByRole("button", { name: fr.locate.dismiss });
  expect((await ok.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await ok.click();
  await expect(alert).toBeHidden();
  await page.context().close();
});

test("explains a refusal the browser already reported at load", async ({ browser }, testInfo) => {
  const page = await openMap(browser, testInfo, "denied");
  await expect(page.getByRole("alert")).toBeHidden();
  await locateButton(page).click();
  const alert = page.getByRole("alert");
  await expect(alert).toContainText(fr.locate.unavailable);
  await alert.getByRole("button", { name: fr.locate.dismiss }).click();
  await expect(alert).toBeHidden();
  await page.context().close();
});

// Each search answers this error code at once, or never with `null`; the page keeps each search's timeout.
async function openWithSearch(page: Page, code: number | null) {
  await page.addInitScript((code) => {
    const timeouts: (number | undefined)[] = [];
    Reflect.set(window, "searchTimeouts", timeouts);
    navigator.geolocation.getCurrentPosition = (_found, fail, options) => {
      timeouts.push(options?.timeout);
      if (code === null) return;
      const error = {
        code,
        message: "",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      } as const;
      fail?.(error);
    };
  }, code);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
}

test("shows the search and ignores a second press while it runs", async ({ page }) => {
  await openWithSearch(page, null);
  await locateButton(page).click();
  await expect(locateButton(page)).toHaveAttribute("aria-busy", "true");
  await locateButton(page).click();
  await expect(locateButton(page)).toHaveAttribute("aria-busy", "true");
  expect(await page.evaluate(() => Reflect.get(window, "searchTimeouts"))).toEqual([15_000]);
});

// 2: no position at all, 3: none within the timeout.
for (const code of [2, 3]) {
  test(`says the position cannot be found after error ${code}`, async ({ page }) => {
    await openWithSearch(page, code);
    await locateButton(page).click();
    const alert = page.getByRole("alert");
    await expect(alert).toContainText(fr.locate.notFound);
    await expect(locateButton(page)).not.toHaveAttribute("aria-busy");
    await alert.getByRole("button", { name: fr.locate.dismiss }).click();
    await expect(alert).toBeHidden();
  });
}

test("sends no position to the server in the Referer header", async ({ page }) => {
  const referers: (string | undefined)[] = [];
  page.on("request", (request) => {
    const sameOrigin = request
      .url()
      .startsWith(new URL(test.info().project.use.baseURL ?? "").origin);
    if (sameOrigin && request.resourceType() !== "document") {
      void request.allHeaders().then((headers) => referers.push(headers["referer"]));
    }
  });
  await page.goto(viewLink(viewAt(MEASURE.centre, 17)));
  await page.waitForLoadState("networkidle");
  expect(referers.length).toBeGreaterThan(0);
  for (const referer of referers) expect(referer).not.toContain("?");
});
