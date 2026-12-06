import { expect, test } from "@playwright/test";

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
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check("16px 'IBM Plex Sans'"))).toBe(true);
  const family = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(family.startsWith('"IBM Plex Sans"')).toBe(true);
});
