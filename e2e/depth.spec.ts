import { expect, test, type Page } from "@playwright/test";
import type { Lv95 } from "../src/lib/coords";
import { pointAt } from "./pointer";
import { expectBoudryTilesServed } from "./tiles";

const CENTRE_TILE = "ch.swisstopo.pixelkarte-grau/default/current/3857/15/17009/11531.jpeg";

const DEEP: Lv95 = { e: 2557400, n: 1199700 };
const PLATEAU: Lv95 = { e: 2556932, n: 1200276 };
const LAND: Lv95 = { e: 2556800, n: 1200400 };
const NORTH: Lv95 = { e: 2557200, n: 1201400 };

// Pointing before the map is ready would land before MapLibre listens.
async function openReadyMap(page: Page) {
  const centreTile = page.waitForResponse(
    (response) => response.url().includes(CENTRE_TILE) && response.status() === 200,
  );
  await page.goto("/");
  await centreTile;
  await page.waitForLoadState("networkidle");
}

function readoutOf(page: Page) {
  return page.getByRole("region", { name: "Lecture de la profondeur" });
}

test.beforeEach(async ({ request }) => {
  await expectBoudryTilesServed(request);
});

test("reads 121,4 m at the deep reference point", async ({ page }) => {
  await openReadyMap(page);
  await pointAt(page, DEEP);
  await expect(readoutOf(page)).toContainText("121,4 m");
});

test("reads 3,2 m on the plateau", async ({ page }) => {
  await openReadyMap(page);
  await pointAt(page, PLATEAU);
  await expect(readoutOf(page)).toContainText("3,2 m");
});

test("shows no depth on land", async ({ page }) => {
  await openReadyMap(page);
  await pointAt(page, LAND);
  await expect(readoutOf(page)).toContainText("Profondeur —");
});

test("shows no depth north of the surveyed area", async ({ page }) => {
  await openReadyMap(page);
  await pointAt(page, NORTH);
  await expect(readoutOf(page)).toContainText("Profondeur —");
});

test("shows the LV95 coordinates of the point", async ({ page }) => {
  await openReadyMap(page);
  await pointAt(page, DEEP);
  const readout = readoutOf(page);
  await expect(readout).toContainText("LV95");
  const text = (await readout.innerText()).replace(/\s+/g, " ");
  const match = text.match(/LV95 ([\d']+), ([\d']+)/);
  expect(match, `no LV95 coordinates in "${text}"`).not.toBeNull();
  const [east, north] = [match?.[1], match?.[2]].map((digits) => Number(digits?.replace(/'/g, "")));
  expect(Math.abs((east ?? 0) - DEEP.e)).toBeLessThanOrEqual(3);
  expect(Math.abs((north ?? 0) - DEEP.n)).toBeLessThanOrEqual(3);
});

test("marks the tapped point", async ({ page }) => {
  test.skip(!test.info().project.use.hasTouch, "The marker only shows after a tap");
  await openReadyMap(page);
  await pointAt(page, DEEP);
  await expect(page.locator(".maplibregl-marker")).toBeVisible();
});

test("shows no depth when the depth file is missing", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/tiles/boudry/depth.pmtiles", (route) => route.fulfill({ status: 404 }));
  await openReadyMap(page);
  await pointAt(page, DEEP);
  await expect(readoutOf(page)).toContainText("Profondeur —");
  expect(errors).toEqual([]);
});
