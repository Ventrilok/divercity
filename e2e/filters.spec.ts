import type { Locator, Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { BACK_TO_LIST, openPanel } from "./panel";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

async function openPanelOnSite(page: Page) {
  await page.goto("/");
  await openPanel(page);
  return page.locator(".pins-panel");
}

// Each pill's number equals the rows left when only its type is checked (other tests share the site: no fixed totals).
async function expectCountsMatchRows(panel: Locator) {
  const pills = panel.locator(".pin-filter");
  const labels = Object.values(fr.pinTypes);
  const shown: number[] = [];
  for (const label of labels) {
    const count = pills.filter({ hasText: label }).locator(".pin-filter-count");
    shown.push(Number(await count.textContent()));
  }
  for (const [index, label] of labels.entries()) {
    for (const other of labels) {
      const box = panel.getByRole("checkbox", { name: other });
      await (other === label ? box.check() : box.uncheck());
    }
    await expect(panel.locator(".pin-item")).toHaveCount(shown[index] ?? -1);
  }
  for (const label of labels) await panel.getByRole("checkbox", { name: label }).check();
}

test("filters the map and the list by type", async ({ browser, page, testPins }, testInfo) => {
  const stamp = `${sizeOf(testInfo)} ${Date.now()}`;
  const wreck = `Filtre épave ${stamp}`;
  const hazard = `Filtre danger ${stamp}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  await testPins.create(diver.token, { name: wreck, type: "wreck", at: STACK });
  await testPins.create(diver.token, { name: hazard, type: "hazard", at: STACK });
  try {
    const panel = await openPanelOnSite(page);
    const map = page.locator(".map-area");
    const wreckItem = panel.getByRole("button", { name: wreck });
    const wreckMarker = map.getByRole("button", { name: `${wreck}, ${fr.pinTypes.wreck}` });
    const hazardMarker = map.getByRole("button", { name: `${hazard}, ${fr.pinTypes.hazard}` });
    await expect(wreckItem).toBeVisible();
    await expect(panel.getByRole("button", { name: hazard })).toBeVisible();

    await panel.getByRole("checkbox", { name: fr.pinTypes.wreck }).uncheck();
    await expect(wreckItem).toHaveCount(0);
    await expect(wreckMarker).toHaveCount(0);
    await expect(panel.getByRole("button", { name: hazard })).toBeVisible();
    await expect(hazardMarker).toBeVisible();

    await panel.getByRole("checkbox", { name: fr.pinTypes.wreck }).check();
    await expect(wreckItem).toBeVisible();
    await expect(wreckMarker).toBeVisible();
    await expectCountsMatchRows(panel);
  } finally {
    await diver.close();
  }
});

test("says when the filters hide every pin", async ({ browser, page, testPins }, testInfo) => {
  const name = `Filtre tout ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  try {
    const panel = await openPanelOnSite(page);
    await expect(panel.getByRole("button", { name })).toBeVisible();
    for (const label of Object.values(fr.pinTypes)) {
      await panel.getByRole("checkbox", { name: label }).uncheck();
    }
    await expect(panel.getByText(fr.pins.noMatch)).toBeVisible();
    await expect(page.locator(".map-area .pin-marker")).toHaveCount(0);
    await expect(panel.getByRole("checkbox", { name: fr.pinTypes.wreck })).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("keeps the focus on a filter after coming back from a sheet", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const name = `Filtre focus ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  try {
    const panel = await openPanelOnSite(page);
    await panel.getByRole("button", { name }).click();
    await panel.getByRole("button", { name: BACK_TO_LIST }).click();
    await expect(panel.getByRole("button", { name })).toBeFocused();

    for (const label of Object.values(fr.pinTypes)) {
      await panel.getByRole("checkbox", { name: label }).uncheck();
    }
    const wreck = panel.getByRole("checkbox", { name: fr.pinTypes.wreck });
    await wreck.check();
    await expect(panel.getByRole("button", { name })).toBeVisible();
    await expect(wreck).toBeFocused();
  } finally {
    await diver.close();
  }
});

test("keeps the icon of an unchecked pill", async ({ page }) => {
  const panel = await openPanelOnSite(page);
  const pill = panel.locator(".pin-filter").filter({ hasText: fr.pinTypes.wreck });
  await panel.getByRole("checkbox", { name: fr.pinTypes.wreck }).uncheck();
  await expect(pill.locator(".pin-badge")).toBeVisible();
});
