import type { Browser, TestInfo } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openPinSheet, sheetOf } from "./panel";
import { distanceM, formPosition, mapReaches, placementForm, settledPosition } from "./placement";
import type { TestPin } from "./pins-api";
import { dragMap, readWgs84AsLv95 } from "./pointer";
import { SPOTS, STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("marks depths read from the map", async ({ browser, page, testPins }, testInfo) => {
  const stamp = `${sizeOf(testInfo)} ${Date.now()}`;
  const names = { model: `Modèle ${stamp}`, measured: `Mesure ${stamp}`, none: `Sans ${stamp}` };
  const preparer = await openAsDiver(browser, testInfo, "c");
  const { token } = preparer;
  await testPins.create(token, {
    name: names.model,
    type: "wreck",
    at: STACK,
    depthM: 6.5,
    depthSource: "model",
  });
  await testPins.create(token, {
    name: names.measured,
    type: "wreck",
    at: STACK,
    depthM: 18.5,
    depthSource: "measured",
  });
  await testPins.create(token, { name: names.none, type: "landmark", at: STACK });
  try {
    await page.goto("/map/pins");
    const rowOf = (name: string) => page.locator(".pins-table tbody tr").filter({ hasText: name });
    // Rounded to the metre: an estimate claims no decimetre.
    await expect(rowOf(names.model)).toContainText(/≈\s7 m/);
    await expect(rowOf(names.measured)).toContainText("18,5 m");
    await expect(rowOf(names.measured)).not.toContainText("≈");
    await expect(rowOf(names.none)).not.toContainText("≈");

    await openPinSheet(page, names.none);
    const sheet = sheetOf(page);
    await expect(sheet.getByText(fr.pins.noDepth)).toBeVisible();
    // The type name is text, not the pin's colour: Repère's yellow on white is too pale to read.
    const typeColor = await sheet.locator(".pin-type").evaluate((e) => getComputedStyle(e).color);
    expect(typeColor).toBe("rgb(17, 17, 17)");
    await expect(sheet).not.toContainText("≈");
  } finally {
    await preparer.close();
  }
});

test("moves a pin from its sheet", async ({ browser, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const spot = SPOTS.move[size];
  const name = `Déplacée ${size} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "c");
  await testPins.create(preparer.token, { name, type: "wreck", at: spot });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await openPinSheet(page, name);
    await sheetOf(page).getByRole("button", { name: fr.pins.move }).click();

    await placementForm(page);
    await mapReaches(page, spot);
    await expect.poll(async () => distanceM(await settledPosition(page), spot)).toBeLessThan(5);
    // Where the pin stood stays marked, under the pin until the map is dragged, then where the map took it.
    const origin = page.locator(".origin-marker");
    await expect(origin).toBeVisible();
    await dragMap(page, 40, 0);
    await expect.poll(async () => distanceM(await formPosition(page), spot)).toBeGreaterThan(20);
    const [left, tip] = [
      await origin.boundingBox(),
      await page.locator(".placement-pin").boundingBox(),
    ];
    expect(Math.abs((left?.x ?? 0) - (tip?.x ?? 0))).toBeGreaterThan(30);
    const moved = await settledPosition(page);
    expect(Math.hypot(moved.e - spot.e, moved.n - spot.n)).toBeGreaterThan(20);

    await page.getByRole("button", { name: fr.editor.save }).click();
    const sheet = page.locator(".pin-sheet");
    await expect(sheet.getByRole("heading", { level: 3, name })).toBeFocused();
    await expect(origin).toHaveCount(0);
    const saved = readWgs84AsLv95((await sheet.locator(".pin-fact-position").textContent()) ?? "");
    expect(Math.hypot(saved.e - moved.e, saved.n - moved.n)).toBeLessThanOrEqual(1);
  } finally {
    await diver.close();
    await preparer.close();
  }
});

async function openSheetAsDiver(
  browser: Browser,
  testInfo: TestInfo,
  testPins: { create: (token: string, pin: TestPin) => Promise<string> },
  label: string,
) {
  const size = sizeOf(testInfo);
  const name = `${label} ${size} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "c");
  await testPins.create(preparer.token, { name, type: "wreck", at: STACK });
  const diver = await openAsDiver(browser, testInfo, "a");
  await openPinSheet(diver.page, name);
  return {
    page: diver.page,
    close: async () => {
      await diver.close();
      await preparer.close();
    },
  };
}

test("shows delete directly", async ({ browser, testPins }, testInfo) => {
  const { page, close } = await openSheetAsDiver(browser, testInfo, testPins, "Plus");
  try {
    const sheet = sheetOf(page);
    const remove = sheet.getByRole("button", { name: fr.pins.remove });
    await expect(remove).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Autres actions" })).toHaveCount(0);

    await remove.click();
    await sheet.getByRole("button", { name: fr.deletion.keep }).click();
    await expect(remove).toBeFocused();
  } finally {
    await close();
  }
});
