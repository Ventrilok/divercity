import { expect, test } from "@playwright/test";
import { expectBoudryTilesServed } from "./tiles";

const CREDIT = "Source : Office fédéral de topographie swisstopo";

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
  await expect(page.getByText(CREDIT)).toBeVisible();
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
  await expect(page.getByText(CREDIT)).toBeVisible();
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

test("labels the map controls in French", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "phone", "The zoom buttons are hidden on a phone");
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Zoom avant" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Zoom arrière" })).toBeVisible();
});

test("offers navigation buttons at least 44 px square on touch screens", async ({ page }) => {
  test.skip(!test.info().project.use.hasTouch, "The 44 px rule applies to touch screens");
  await page.goto("/");
  const buttons = page.locator(".maplibregl-ctrl-group button:visible");
  await expect(buttons.first()).toBeVisible();
  for (const button of await buttons.all()) {
    const box = await button.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
});

test("hides the radio dots and keeps the checked choice dark", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "phone", "The phone hid the dots already");
  await page.goto("/");
  const radio = page.getByRole("radio", { name: "Bathymétrie" });
  const shape = await radio.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return { width: box.width, height: box.height, opacity: getComputedStyle(element).opacity };
  });
  expect(shape).toEqual({ width: 1, height: 1, opacity: "0" });
  const fill = await page
    .locator("label")
    .filter({ hasText: "Bathymétrie" })
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(fill).toBe("rgb(17, 17, 17)");
  await radio.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Photo aérienne" })).toBeChecked();
});
