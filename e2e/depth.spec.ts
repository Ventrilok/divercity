import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { lv95ToWgs84 } from "../src/lib/coords";
import {
  expectNoDiversPinAt,
  mapBox,
  pointAt,
  screenPosition,
  tapInView,
  viewAt,
  viewLink,
} from "./pointer";
import { DEPTH_POINTS } from "./spots";
import { expectLakeTilesServed } from "./tiles";

const { deep: DEEP, plateau: PLATEAU, land: LAND, north: NORTH } = DEPTH_POINTS;
const CENTRE_TILE = "ch.swisstopo.pixelkarte-farbe/default/current/3857/15/17009/11531.jpeg";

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

// The depth comes first in the readout, on its own.
function depthOf(page: Page) {
  return readoutOf(page).locator(".depth-readout-value");
}

test.beforeEach(async ({ request }) => {
  await expectLakeTilesServed(request);
});

test("reads 121,4 m at the deep reference point", async ({ page }) => {
  await openReadyMap(page);
  await pointAt(page, DEEP);
  await expect(depthOf(page)).toHaveText("121,4 m");
});

test("reads 2,1 m on the plateau", async ({ page }) => {
  const at = viewAt(PLATEAU, 14);
  await page.goto(viewLink(at));
  await page.waitForLoadState("networkidle");
  await tapInView(page, PLATEAU, at);
  await expect(depthOf(page)).toHaveText("2,1 m");
});

// A point in the water off Vaumarcus, 5 km west of Boudry: only the lake's own tiles cover it.
test("reads the depth off Vaumarcus", async ({ page }) => {
  const vaumarcus = { e: 2_551_000, n: 1_194_500 };
  const at = viewAt(vaumarcus, 14);
  await page.goto(viewLink(at));
  await page.waitForLoadState("networkidle");
  await tapInView(page, vaumarcus, at);
  await expect(depthOf(page)).toHaveText(/^\d+,\d m$/);
});

test("shows no depth on land", async ({ page }) => {
  await openReadyMap(page);
  await pointAt(page, LAND);
  await expect(depthOf(page)).toHaveText("—");
});

// Opened on the point itself: at the initial view it is far off the map.
test("shows no depth outside every lake", async ({ page }) => {
  const at = viewAt(NORTH, 14);
  await page.goto(viewLink(at));
  await page.waitForLoadState("networkidle");
  await tapInView(page, NORTH, at);
  await expect(depthOf(page)).toHaveText("—");
});

test("shows the point in WGS 84 decimal", async ({ page }) => {
  await openReadyMap(page);
  await pointAt(page, DEEP);
  const readout = readoutOf(page);
  await expect(readout).toContainText(/\d+\.\d{5}, \d+\.\d{5}/);
  const text = (await readout.innerText()).replace(/\s+/g, " ");
  const match = text.match(/(\d+\.\d{5}), (\d+\.\d{5})/);
  expect(match, `no position in "${text}"`).not.toBeNull();
  const [lat, lon] = [match?.[1], match?.[2]].map(Number);
  const deep = lv95ToWgs84(DEEP);
  expect(Math.abs((lat ?? 0) - deep.lat)).toBeLessThanOrEqual(0.0001);
  expect(Math.abs((lon ?? 0) - deep.lon)).toBeLessThanOrEqual(0.0001);
  // A screen reader hears what the two numbers are.
  await expect(readout.locator(".depth-readout-position")).toMatchAriaSnapshot(
    `- paragraph: /${fr.position.label} \\d+\\.\\d{5}, \\d+\\.\\d{5}/`,
  );
});

test("marks the tapped point", async ({ page }) => {
  test.skip(!test.info().project.use.hasTouch, "Desktop is covered by the click test below");
  await openReadyMap(page);
  await pointAt(page, DEEP);
  await expect(page.locator(".tap-marker")).toBeVisible();
});

test("marks the clicked point until the mouse moves", async ({ page }) => {
  test.skip(!!test.info().project.use.hasTouch, "Touch is covered by the tap test above");
  await openReadyMap(page);
  const { x, y } = screenPosition(DEEP, await mapBox(page));
  await expectNoDiversPinAt(page, { x, y });
  await page.mouse.click(x, y);
  await expect(page.locator(".tap-marker")).toHaveCount(1);
  await expect(page.locator(".tap-marker")).toBeVisible();
  await page.mouse.move(x + 6, y + 6);
  await expect(page.locator(".tap-marker")).toHaveCount(0);
});

test("shows no depth when the depth file is missing", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/tiles/neuchatel/depth.pmtiles", (route) => route.fulfill({ status: 404 }));
  await openReadyMap(page);
  await pointAt(page, DEEP);
  await expect(depthOf(page)).toHaveText("—");
  expect(errors).toEqual([]);
});
