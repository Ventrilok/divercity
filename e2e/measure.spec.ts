import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver } from "./divers";
import { expect, test } from "./fixtures";
import { expectClearAtEverySize } from "./layout";
import { openPanel } from "./panel";
import { mapBox, screenPositionInView, tapInView, viewAt, viewLink } from "./pointer";
import { MEASURE } from "./spots";
import { expectSupabaseRunning } from "./supabase";

const AT = viewAt(MEASURE.centre, 17);

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

async function openMeasure(page: Page) {
  await page.goto(viewLink(AT));
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: fr.measure.start }).click();
  return page.getByRole("region", { name: fr.measure.label });
}

test("measures the distance and the bearing between two taps", async ({ page }) => {
  const bar = await openMeasure(page);
  await expect(bar).toContainText(fr.measure.from);
  await tapInView(page, MEASURE.a, AT);
  await expect(bar).toContainText(fr.measure.to);
  await tapInView(page, MEASURE.b, AT);

  await expect(bar).toContainText(fr.measure.again);
  const text = await bar.innerText();
  const distance = Number(/(\d+) m à plat/.exec(text)?.[1]);
  expect(distance).toBeGreaterThanOrEqual(99);
  expect(distance).toBeLessThanOrEqual(101);
  // The declination model moves 0.13° a year: these values hold within 1° until about 2030.
  const bearing = /Cap magnétique (\d+)°, retour (\d+)°/.exec(text);
  expect(Math.abs(Number(bearing?.[1]) - 33)).toBeLessThanOrEqual(1);
  expect(Math.abs(Number(bearing?.[2]) - 213)).toBeLessThanOrEqual(1);
});

test("starts again on a third tap", async ({ page }) => {
  const bar = await openMeasure(page);
  await tapInView(page, MEASURE.a, AT);
  await tapInView(page, MEASURE.b, AT);
  await expect(bar).toContainText(fr.measure.again);
  await tapInView(page, MEASURE.a, AT);
  await expect(bar).toContainText(fr.measure.to);
});

test("ends with « Terminer » or Escape", async ({ page }) => {
  const bar = await openMeasure(page);
  const readout = page.getByRole("region", { name: fr.readout.label });
  await expect(readout).toBeHidden();
  await bar.getByRole("button", { name: fr.measure.finish }).click();
  await expect(bar).toBeHidden();
  await expect(page.getByRole("button", { name: fr.measure.start })).toBeVisible();
  await expect(readout).toBeVisible();

  await page.getByRole("button", { name: fr.measure.start }).click();
  await expect(bar).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(bar).toBeHidden();
});

test("ends when a pin placement starts", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    const bar = await openMeasure(page);
    await openPanel(page);
    await page.getByRole("button", { name: fr.pins.add }).click();
    await expect(page.getByRole("region", { name: fr.placement.label })).toBeVisible();
    await expect(bar).toBeHidden();
  } finally {
    await diver.close();
  }
});

test("keeps the measure controls within reach", async ({ page }) => {
  const start = page.getByRole("button", { name: fr.measure.start });
  await page.goto(viewLink(AT));
  expect((await start.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await start.click();
  const bar = page.getByRole("region", { name: fr.measure.label });
  const finish = bar.getByRole("button", { name: fr.measure.finish });
  expect((await finish.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expectClearAtEverySize(page, bar);
});

test("marks both ends on the map", async ({ page }) => {
  await openMeasure(page);
  await tapInView(page, MEASURE.a, AT);
  await tapInView(page, MEASURE.b, AT);

  const ends = page.locator(".measure-point");
  await expect(ends).toHaveCount(2);
  const map = await mapBox(page);
  for (const [index, point] of [MEASURE.a, MEASURE.b].entries()) {
    const box = await ends.nth(index).boundingBox();
    const tapped = screenPositionInView(point, map, AT);
    expect(Math.abs((box?.x ?? 0) + (box?.width ?? 0) / 2 - tapped.x)).toBeLessThanOrEqual(4);
    expect(Math.abs((box?.y ?? 0) + (box?.height ?? 0) / 2 - tapped.y)).toBeLessThanOrEqual(4);
  }
});

test("leaves no stray end when both taps hit the same point", async ({ page }) => {
  await openMeasure(page);
  await tapInView(page, MEASURE.a, AT);
  // Two touches closer than this are read as a double tap, which zooms instead of clicking.
  await page.waitForTimeout(500);
  await tapInView(page, MEASURE.a, AT);
  await expect(page.locator(".measure-point")).toHaveCount(2);
  await tapInView(page, MEASURE.b, AT);
  await expect(page.locator(".measure-point")).toHaveCount(1);
});
