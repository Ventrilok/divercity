import { expect, test, type Page } from "@playwright/test";
import type { Lv95 } from "../src/lib/coords";
import { readLv95, tapInView, viewAt, viewLink } from "./pointer";
import { expectBoudryTilesServed } from "./tiles";

const C: Lv95 = { e: 2_557_270, n: 1_201_160 };
const EAST_OF_C: Lv95 = { e: 2_557_310, n: 1_201_160 };

// The map takes keyboard focus on its canvas; an arrow key pans it by a few pixels.
async function panEast(page: Page) {
  await page.locator(".maplibregl-canvas").focus();
  await page.keyboard.press("ArrowRight");
}

test.beforeEach(async ({ request }) => {
  await expectBoudryTilesServed(request);
});

test("opens the view a link names", async ({ page }) => {
  const at = viewAt(C, 17);
  await page.goto(viewLink(at, "aerial"));
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("radio", { name: "Photo aérienne" })).toBeChecked();
  await tapInView(page, EAST_OF_C, at);
  const readout = page.getByRole("region", { name: "Lecture de la profondeur" });
  await expect(readout).toContainText("LV95");
  const tapped = readLv95((await readout.innerText()).replace(/\s+/g, " "));
  expect(Math.abs(tapped.e - EAST_OF_C.e)).toBeLessThanOrEqual(3);
  expect(Math.abs(tapped.n - EAST_OF_C.n)).toBeLessThanOrEqual(3);
});

test("keeps the address in step with the map", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await panEast(page);
  await expect(page).toHaveURL(/\?lat=\d+\.\d{5}&lon=\d+\.\d{5}&zoom=14\.0&view=bathymetry$/);
  await page.getByRole("radio", { name: "Carte nationale" }).check();
  await expect(page).toHaveURL(/view=national$/);
  await page.reload();
  await expect(page.getByRole("radio", { name: "Carte nationale" })).toBeChecked();
});

test("ignores a broken link", async ({ page }) => {
  await page.goto("/?lat=91&lon=6.87&zoom=abc&view=sonar");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("radio", { name: "Bathymétrie" })).toBeChecked();
  expect(page.url()).toContain("lat=91");
  await panEast(page);
  await expect(page).toHaveURL(/\?lat=46\.95239&lon=\d+\.\d{5}&zoom=14\.0&view=bathymetry$/);
});

test("keeps the fragment", async ({ page }) => {
  await page.goto(`${viewLink(viewAt(C, 17))}#keep`);
  await page.waitForLoadState("networkidle");
  const before = page.url();
  await panEast(page);
  await expect(page).not.toHaveURL(before);
  await expect(page).toHaveURL(/#keep$/);
});
