import type { Locator, Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { chosenPinOf, CLOSE_SHEET } from "./panel";
import { STACK_CLOSE_UP } from "./pointer";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// « Type », over the map, opens the types to show.
async function openTypes(page: Page) {
  await page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) }).click();
  const types = page.locator(".type-filter-list");
  await expect(types).toBeVisible();
  return types;
}

// Each type's number equals the pins left on the map when only it is checked (other tests share the site: no fixed
// totals).
async function expectCountsMatchMarkers(types: Locator, page: Page) {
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
    await expect(page.locator(".map-area .pin-marker")).toHaveCount(shown[index] ?? -1);
  }
  for (const label of labels) await types.getByRole("checkbox", { name: label }).check();
}

test("filters the map by type", async ({ browser, page, testPins }, testInfo) => {
  const stamp = `${sizeOf(testInfo)} ${Date.now()}`;
  const wreck = `Filtre épave ${stamp}`;
  const hazard = `Filtre danger ${stamp}`;
  const diver = await openAsDiver(browser, testInfo, "d");
  await testPins.create(diver.token, { name: wreck, type: "wreck", at: STACK });
  await testPins.create(diver.token, { name: hazard, type: "hazard", at: STACK });
  try {
    // No pins group there: each type's count equals its markers.
    await page.goto(STACK_CLOSE_UP);
    const map = page.locator(".map-area");
    const wreckMarker = map.getByRole("button", { name: `${wreck}, ${fr.pinTypes.wreck}` });
    const hazardMarker = map.getByRole("button", { name: `${hazard}, ${fr.pinTypes.hazard}` });
    await expect(wreckMarker).toBeVisible();
    await expect(hazardMarker).toBeVisible();

    const types = await openTypes(page);
    await types.getByRole("checkbox", { name: fr.pinTypes.wreck }).uncheck();
    await expect(wreckMarker).toHaveCount(0);
    await expect(hazardMarker).toBeVisible();

    await types.getByRole("checkbox", { name: fr.pinTypes.wreck }).check();
    await expect(wreckMarker).toBeVisible();
    await expectCountsMatchMarkers(types, page);
  } finally {
    await diver.close();
  }
});

test("shows a statue alone when only its type is checked", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const stamp = `${sizeOf(testInfo)} ${Date.now()}`;
  const statue = `Filtre statue ${stamp}`;
  const structure = `Filtre structure ${stamp}`;
  const diver = await openAsDiver(browser, testInfo, "d");
  await testPins.create(diver.token, { name: statue, type: "statue", at: STACK });
  await testPins.create(diver.token, { name: structure, type: "structure", at: STACK });
  try {
    await page.goto(STACK_CLOSE_UP);
    const map = page.locator(".map-area");
    const statueMarker = map.getByRole("button", { name: `${statue}, ${fr.pinTypes.statue}` });
    const structureMarker = map.getByRole("button", {
      name: `${structure}, ${fr.pinTypes.structure}`,
    });
    await expect(statueMarker).toBeVisible();
    await expect(structureMarker).toBeVisible();

    const types = await openTypes(page);
    await types.getByRole("button", { name: fr.filters.uncheckAll }).click();
    await types.getByRole("checkbox", { name: fr.pinTypes.statue }).check();
    await expect(statueMarker).toBeVisible();
    await expect(structureMarker).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("hides every pin when no type is checked", async ({ browser, page, testPins }, testInfo) => {
  const name = `Filtre tout ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "d");
  await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  try {
    await page.goto(STACK_CLOSE_UP);
    await expect(
      page.locator(".map-area").getByRole("button", { name: new RegExp(`^${name}`) }),
    ).toBeVisible();
    const types = await openTypes(page);
    for (const label of Object.values(fr.pinTypes)) {
      await types.getByRole("checkbox", { name: label }).uncheck();
    }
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
  const diver = await openAsDiver(browser, testInfo, "d");
  const id = await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  try {
    await page.goto(`${STACK_CLOSE_UP}&pin=${id}`);
    await chosenPinOf(page).getByRole("button", CLOSE_SHEET).click();

    const types = await openTypes(page);
    for (const label of Object.values(fr.pinTypes)) {
      await types.getByRole("checkbox", { name: label }).uncheck();
    }
    const wreck = types.getByRole("checkbox", { name: fr.pinTypes.wreck });
    await wreck.check();
    await expect(
      page.locator(".map-area").getByRole("button", { name: new RegExp(`^${name}`) }),
    ).toBeVisible();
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
  await expect(button).toHaveText(`${fr.filters.type}${fr.filters.some(7)}`);
  for (const label of Object.values(fr.pinTypes)) {
    if (label !== fr.pinTypes.hazard) await types.getByRole("checkbox", { name: label }).uncheck();
  }
  await expect(button).toHaveText(`${fr.filters.type}${fr.pinTypes.hazard}`);
  await page.keyboard.press("Escape");
  await expect(types).toBeHidden();
  await expect(button).toBeFocused();
});

test("checks and unchecks every type at once", async ({ page }) => {
  await page.goto("/");
  const types = await openTypes(page);
  const boxes = types.getByRole("checkbox");
  await types.getByRole("button", { name: fr.filters.uncheckAll }).click();
  for (const box of await boxes.all()) await expect(box).not.toBeChecked();
  await expect(page.locator(".map-area .pin-marker")).toHaveCount(0);

  await types.getByRole("button", { name: fr.filters.checkAll }).click();
  for (const box of await boxes.all()) await expect(box).toBeChecked();
  await expect(types.getByRole("button", { name: fr.filters.uncheckAll })).toBeVisible();
});
