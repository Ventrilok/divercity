import { expect, test, type Page } from "@playwright/test";
import type { Lv95 } from "../src/lib/coords";
import { readWgs84AsLv95, tapInView, viewAt, viewLink } from "./pointer";
import { expectLakeTilesServed } from "./tiles";
import { chooseView, viewChoice } from "./views";

const C: Lv95 = { e: 2_557_270, n: 1_201_160 };
const EAST_OF_C: Lv95 = { e: 2_557_310, n: 1_201_160 };

// The map takes keyboard focus on its canvas; an arrow key pans it by a few pixels.
async function panEast(page: Page) {
  await page.locator(".maplibregl-canvas").focus();
  await page.keyboard.press("ArrowRight");
}

test.beforeEach(async ({ request }) => {
  await expectLakeTilesServed(request);
});

test("opens the view a link names", async ({ page }) => {
  const at = viewAt(C, 17);
  await page.goto(viewLink(at, "aerial"));
  await page.waitForLoadState("networkidle");
  await expect(viewChoice(page, "Photo aérienne")).toBeChecked();
  await tapInView(page, EAST_OF_C, at);
  const readout = page.getByRole("region", { name: "Lecture de la profondeur" });
  await expect(readout).toContainText(/\d+\.\d{5}, \d+\.\d{5}/);
  const tapped = readWgs84AsLv95((await readout.innerText()).replace(/\s+/g, " "));
  expect(Math.abs(tapped.e - EAST_OF_C.e)).toBeLessThanOrEqual(3);
  expect(Math.abs(tapped.n - EAST_OF_C.n)).toBeLessThanOrEqual(3);
});

test("keeps the address in step with the map", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await panEast(page);
  await expect(page).toHaveURL(/\?lat=\d+\.\d{5}&lon=\d+\.\d{5}&zoom=14\.0&view=national$/);
  await chooseView(page, "Bathymétrie");
  await expect(page).toHaveURL(/view=bathymetry$/);
  await page.reload();
  await expect(viewChoice(page, "Bathymétrie")).toBeChecked();
});

test("ignores a broken link", async ({ page }) => {
  await page.goto("/?lat=91&lon=6.87&zoom=abc&view=sonar");
  await page.waitForLoadState("networkidle");
  await expect(viewChoice(page, "Carte nationale")).toBeChecked();
  expect(page.url()).toContain("lat=91");
  await panEast(page);
  await expect(page).toHaveURL(/\?lat=46\.95239&lon=\d+\.\d{5}&zoom=14\.0&view=national$/);
});

test("keeps the fragment", async ({ page }) => {
  await page.goto(`${viewLink(viewAt(C, 17))}#keep`);
  await page.waitForLoadState("networkidle");
  const before = page.url();
  await panEast(page);
  await expect(page).not.toHaveURL(before);
  await expect(page).toHaveURL(/#keep$/);
});
