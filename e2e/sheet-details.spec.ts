import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import {
  chosenSiteOf,
  CLOSE_SHEET,
  focusedName,
  openPinSheet,
  panelBeside,
  sheetOf,
} from "./panel";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// The parts of a pin's sheet, top to bottom, for a diver.
const PARTS = [".sheet-actions", ".card-depth", ".pin-note", "ul.sheet-info", ".pin-remove-link"];

test("lays out a pin's sheet: actions, depth, description, details, then « Supprimer »", async ({
  browser,
  testPins,
}, testInfo) => {
  const name = `Détails ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    const { page } = diver;
    await testPins.create(diver.token, {
      name,
      type: "wreck",
      at: STACK,
      depthM: 9.5,
      depthSource: "measured",
      note: "Ancre au nord.",
    });
    await openPinSheet(page, name);
    const sheet = sheetOf(page);
    const tops = await Promise.all(
      PARTS.map(async (part) => (await sheet.locator(part).boundingBox())?.y ?? NaN),
    );
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(tops).not.toContain(NaN);
    const details = sheet.locator("ul.sheet-info > li");
    await expect(details).toHaveCount(3);
    await expect(details.nth(0)).toHaveText(/^Essais .+ · \d+ épingles?$/);
    await expect(details.nth(1).locator(".pin-fact-position")).toBeVisible();
    await expect(details.nth(2)).toHaveText(/^Modifiée le /);
  } finally {
    await diver.close();
  }
});

test("copies a pin's position, then opens its site from the details", async ({
  page,
  browser,
  testPins,
}, testInfo) => {
  const name = `Copie ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "c");
  await diver.close();
  await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await openPinSheet(page, name);
  const sheet = sheetOf(page);

  await sheet.getByRole("button", { name: fr.position.copy, exact: true }).click();
  await expect(sheet.getByRole("button", { name: fr.position.copied, exact: true })).toBeVisible();
  const shown = await sheet.locator(".pin-fact-position").textContent();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shown);

  const site = sheet.locator(".sheet-info-link");
  const siteName = (await site.textContent())?.split(" · ")[0] ?? "";
  expect(siteName).toMatch(/^Essais /);
  await site.click();
  // Its whole sheet beside the map; below it, its short card.
  await expect(chosenSiteOf(page).getByRole("heading", { level: 3, name: siteName })).toBeVisible();
  await expect(focusedName(page)).toHaveText(siteName);
});

test("slides the panel beside the map shut, out of the keyboard's way, then takes it away", async ({
  page,
  browser,
  testPins,
}, testInfo) => {
  test.skip(!panelBeside(sizeOf(testInfo)), "Below the map, the panel goes at once");
  const name = `Glisse ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "c");
  await diver.close();
  await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  await openPinSheet(page, name);
  const panel = page.locator(".pins-panel");
  // The page's clock stands still, or on a slow machine the slide ends before both are read.
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
  await panel.getByRole("button", CLOSE_SHEET).click();
  await expect(panel).toHaveAttribute("data-closing", "true");
  await expect(panel).toHaveAttribute("inert", "");
  await page.clock.resume();
  await expect(panel).toHaveCount(0);
});
