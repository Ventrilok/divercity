import { expect, test } from "@playwright/test";
import { expectBoudryTilesServed } from "./tiles";

test.beforeEach(async ({ request }) => {
  await expectBoudryTilesServed(request);
});

test("opens on the bathymetry view", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("radio", { name: "Bathymétrie" })).toBeChecked();
});

test("switches to the aerial photo", async ({ page }) => {
  await page.goto("/");
  const photo = page.waitForResponse(
    (response) => response.url().includes("ch.swisstopo.swissimage") && response.status() === 200,
  );
  await page.getByText("Photo aérienne").click();
  await expect(page.getByRole("radio", { name: "Photo aérienne" })).toBeChecked();
  await photo;
});

test("switches to the national map", async ({ page }) => {
  await page.goto("/");
  const colourMap = page.waitForResponse(
    (response) =>
      response.url().includes("ch.swisstopo.pixelkarte-farbe") && response.status() === 200,
  );
  await page.getByText("Carte nationale").click();
  await expect(page.getByRole("radio", { name: "Carte nationale" })).toBeChecked();
  await colourMap;
});

test("offers view buttons at least 44 px tall", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Bathymétrie", "Photo aérienne", "Carte nationale"]) {
    const box = await page.locator("label").filter({ hasText: name }).boundingBox();
    expect(box?.height, name).toBeGreaterThanOrEqual(44);
  }
});

test("keeps every view button fully inside the screen", async ({ page }) => {
  await page.goto("/");
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("The viewport size is not set");
  for (const name of ["Bathymétrie", "Photo aérienne", "Carte nationale"]) {
    const box = await page.locator("label").filter({ hasText: name }).boundingBox();
    expect(box?.x, name).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0), name).toBeLessThanOrEqual(viewport.width);
  }
});

test("keeps the view buttons inside a 360 px wide screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  for (const name of ["Bathymétrie", "Photo aérienne", "Carte nationale"]) {
    const box = await page.locator("label").filter({ hasText: name }).boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0), name).toBeLessThanOrEqual(360);
    expect(box?.height, name).toBeGreaterThanOrEqual(44);
  }
});
