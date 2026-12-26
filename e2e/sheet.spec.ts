import { fr } from "../src/i18n/fr";
import { lv95ToWgs84 } from "../src/lib/coords";
import { formatDay } from "../src/lib/format";
import { formatPosition } from "../src/lib/position-format";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { CLOSE_SHEET, openPinSheet, sheetOf, showWholeSheet } from "./panel";
import { pseudonymOf } from "./pins-api";
import { STACK_CLOSE_UP } from "./pointer";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("opens a pin's sheet and gives the keyboard back to its marker", async ({
  browser,
  page,
  request,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Fiche ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  const id = await testPins.create(diver.token, {
    name,
    type: "wreck",
    at: STACK,
    depthM: 12.5,
    note: "Ligne 1\nLigne 2",
  });
  try {
    const author = await pseudonymOf(request, diver.token);
    // Let go, the pin stays alone at the closest zoom: other tests' pins share its spot.
    await page.goto(`${STACK_CLOSE_UP}&pin=${id}`);
    await showWholeSheet(page, name);

    const sheet = sheetOf(page);
    const title = sheet.getByRole("heading", { level: 3, name });
    await expect(title).toBeFocused();
    await expect(sheet.getByText(fr.pinTypes.wreck, { exact: true })).toBeVisible();
    // Its site shows under « Localisation », not under its name.
    await expect(sheet.locator(".pin-place")).toHaveCount(0);
    await expect(sheet.getByText("13 m", { exact: true })).toBeVisible();
    await expect(sheet.getByText(fr.position.label, { exact: true })).toBeVisible();
    await expect(sheet.getByText(formatPosition(lv95ToWgs84(STACK), "wgs84"))).toBeVisible();
    const note = sheet.locator(".pin-note");
    expect(
      await note.evaluate((element) => element instanceof HTMLElement && element.innerText),
    ).toBe("Ligne 1\nLigne 2");
    const modified = fr.pins.modified(formatDay(new Date().toISOString(), "fr-CH"));
    await expect(sheet.locator(".pin-modified")).toHaveText(
      `${modified} ${fr.pinsPage.by(author)}`,
    );

    await sheet.getByRole("button", CLOSE_SHEET).click();
    await expect(sheet).toHaveCount(0);
    // The keyboard goes back to the pin's marker.
    const marker = page
      .locator(".map-area")
      .getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
    await expect(marker).toBeFocused();
  } finally {
    await diver.close();
  }
});

test("shows a pin without depth or note", async ({ browser, page, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Nue ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  await testPins.create(diver.token, { name, type: "hazard", at: STACK });
  try {
    await openPinSheet(page, name);
    const sheet = sheetOf(page);
    await expect(sheet.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(sheet.getByText(fr.pins.noDepth)).toBeVisible();
    await expect(sheet.locator(".pin-note")).toHaveCount(0);
  } finally {
    await diver.close();
  }
});
