import { expect, test } from "@playwright/test";
import { tapInView, viewAt, viewLink } from "./pointer";
import { MEASURE } from "./spots";

test("serves IBM Plex from the site itself", async ({ page, baseURL }) => {
  const fontRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith(".woff2")) fontRequests.push(request.url());
  });
  await page.goto("/");
  await page.locator(".maplibregl-canvas").waitFor();
  await page.evaluate(() => document.fonts.ready);
  expect(fontRequests.length).toBeGreaterThan(0);
  expect(fontRequests.every((url) => url.startsWith(`${baseURL}/`))).toBe(true);
});

test("draws the interface in IBM Plex Sans", async ({ page }) => {
  await page.goto("/");
  await page.locator(".maplibregl-canvas").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() =>
    [...document.fonts].some(
      (face) => face.family.includes("IBM Plex Sans") && face.status === "loaded",
    ),
  );
  expect(loaded).toBe(true);
  const family = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(family.startsWith('"IBM Plex Sans"')).toBe(true);
});

test("draws the map overlays in IBM Plex Sans", async ({ page }) => {
  const at = viewAt(MEASURE.centre, 17);
  await page.goto(viewLink(at));
  await tapInView(page, MEASURE.a, at);
  await expect(page.locator(".depth-readout .depth-readout-value")).toBeVisible();
  for (const selector of [".view-switcher label", ".depth-readout", ".maplibregl-ctrl-attrib"]) {
    const family = await page
      .locator(selector)
      .first()
      .evaluate((element) => getComputedStyle(element).fontFamily);
    expect(family.startsWith('"IBM Plex Sans"'), `${selector}: ${family}`).toBe(true);
  }
});
