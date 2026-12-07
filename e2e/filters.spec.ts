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

// « Type », over the map, opens the types to show.
async function openTypes(page: Page) {
  await page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) }).click();
  const types = page.locator(".type-filter-list");
  await expect(types).toBeVisible();
  return types;
}

// Each type's number equals the rows left when only it is checked (other tests share the site: no fixed totals).
async function expectCountsMatchRows(types: Locator, panel: Locator) {
  const pills = types.locator(".pin-filter");
  const labels = Object.values(fr.pinTypes);
  const shown: number[] = [];
  for (const label of labels) {
    const count = pills.filter({ hasText: label }).locator(".pin-filter-count");
    shown.push(Number(await count.textContent()));
  }
  for (const [index, label] of labels.entries()) {
    for (const other of labels) {
      const box = types.getByRole("checkbox", { name: other });
      await (other === label ? box.check() : box.uncheck());
    }
    await expect(panel.locator(".pin-item")).toHaveCount(shown[index] ?? -1);
  }
  for (const label of labels) await types.getByRole("checkbox", { name: label }).check();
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

    const types = await openTypes(page);
    await types.getByRole("checkbox", { name: fr.pinTypes.wreck }).uncheck();
    await expect(wreckItem).toHaveCount(0);
    await expect(wreckMarker).toHaveCount(0);
    await expect(panel.getByRole("button", { name: hazard })).toBeVisible();
    await expect(hazardMarker).toBeVisible();

    await types.getByRole("checkbox", { name: fr.pinTypes.wreck }).check();
    await expect(wreckItem).toBeVisible();
    await expect(wreckMarker).toBeVisible();
    await expectCountsMatchRows(types, panel);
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
    const types = await openTypes(page);
    for (const label of Object.values(fr.pinTypes)) {
      await types.getByRole("checkbox", { name: label }).uncheck();
    }
    await expect(panel.getByText(fr.pins.noMatch)).toBeVisible();
    await expect(page.locator(".map-area .pin-marker")).toHaveCount(0);
    await expect(types.getByRole("checkbox", { name: fr.pinTypes.wreck })).toBeVisible();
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

    const types = await openTypes(page);
    for (const label of Object.values(fr.pinTypes)) {
      await types.getByRole("checkbox", { name: label }).uncheck();
    }
    const wreck = types.getByRole("checkbox", { name: fr.pinTypes.wreck });
    await wreck.check();
    await expect(panel.getByRole("button", { name })).toBeVisible();
    await expect(wreck).toBeFocused();
  } finally {
    await diver.close();
  }
});

test("keeps the icon of an unchecked type", async ({ page }) => {
  await page.goto("/");
  const types = await openTypes(page);
  const pill = types.locator(".pin-filter").filter({ hasText: fr.pinTypes.wreck });
  await types.getByRole("checkbox", { name: fr.pinTypes.wreck }).uncheck();
  await expect(pill.locator(".pin-badge")).toBeVisible();
});

test("says on « Type » which types show", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) });
  await expect(button).toHaveText(`${fr.filters.type}${fr.filters.all}`);
  const types = await openTypes(page);
  await types.getByRole("checkbox", { name: fr.pinTypes.wreck }).uncheck();
  await expect(button).toHaveText(`${fr.filters.type}${fr.filters.some(6)}`);
  for (const label of Object.values(fr.pinTypes)) {
    if (label !== fr.pinTypes.hazard) await types.getByRole("checkbox", { name: label }).uncheck();
  }
  await expect(button).toHaveText(`${fr.filters.type}${fr.pinTypes.hazard}`);
  await page.keyboard.press("Escape");
  await expect(types).toBeHidden();
  await expect(button).toBeFocused();
});
