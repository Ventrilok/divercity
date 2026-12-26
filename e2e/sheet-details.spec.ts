import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import {
  chosenSiteOf,
  CLOSE_SHEET,
  expectNothingCutOff,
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
const PARTS = [
  "h3",
  ".sheet-actions",
  ".pin-note",
  ".sheet-tile-depth",
  "ul.sheet-info:has(.pin-fact-position)",
  ".pin-remove-link",
];
const TITLES = [fr.sheetTitles.note, fr.sheetTitles.location];
const titlesIn = (page: Page) => sheetOf(page).getByRole("heading", { level: 4 });

test("lays out a pin's sheet: actions, description, tiles, location, then its foot", async ({
  browser,
  page: visitor,
  testPins,
}, testInfo) => {
  const name = `Détails ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "f");
  try {
    const { page } = diver;
    const note = "<b>Plan</b> (www.audetat.net/a), www.audetat.net/b et www.audetat.net/a.";
    const pin = { name, type: "wreck", at: STACK, depthM: 9.5, note } as const;
    await testPins.create(diver.token, pin);
    await openPinSheet(page, name);
    const sheet = sheetOf(page);
    await expect(sheet.locator(".pin-remove-link")).toBeVisible();
    const tops = await Promise.all(
      PARTS.map(async (part) => (await sheet.locator(part).boundingBox())?.y ?? NaN),
    );
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(tops).not.toContain(NaN);
    await expect(titlesIn(page)).toHaveText(TITLES);
    await expect(sheet.locator(".sheet-tile-label")).toHaveText([
      fr.pins.depthLabel,
      fr.sightings.last,
    ]);

    // The text stays as written, its addresses follow it, each once.
    await expect(sheet.locator(".pin-note")).toHaveText(note);
    const links = sheet.getByRole("link");
    await expect(links).toHaveText(["www.audetat.net", "www.audetat.net"]);
    const addresses = ["https://www.audetat.net/a", "https://www.audetat.net/b"];
    for (const address of addresses) {
      const link = sheet.getByRole("link", { name: address, exact: true });
      await expect(link).toHaveAttribute("href", address);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "nofollow ugc noopener noreferrer");
    }

    // Every control in turn, from the title, which has the keyboard.
    await expect(sheet.getByRole("heading", { level: 3, name })).toBeFocused();
    const button = (control: string | RegExp) =>
      sheet.getByRole("button", { name: control, exact: true });
    for (const control of [
      ...[fr.pins.close, fr.mapMenu.measureFrom, fr.share.button].map(button),
      ...[fr.pins.edit, fr.pins.move].map(button),
      ...addresses.map((address) => sheet.getByRole("link", { name: address, exact: true })),
      ...[/^Essais .+ \d+ épingles?$/, fr.position.copy, fr.pins.remove].map(button),
    ]) {
      await page.keyboard.press("Tab");
      await expect(control).toBeFocused();
    }
    await expectNothingCutOff(page);

    await openPinSheet(visitor, name);
    await expect(titlesIn(visitor)).toHaveText(TITLES);
    await expect(sheetOf(visitor).getByText(fr.pins.signInToEdit)).toBeVisible();
    for (const change of [fr.pins.edit, fr.pins.move, fr.pins.remove]) {
      await expect(sheetOf(visitor).getByRole("button", { name: change })).toHaveCount(0);
    }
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
  // Without a note, no description.
  await expect(titlesIn(page)).toHaveText([fr.sheetTitles.location]);
  const shown = await sheet.locator(".pin-fact-position").textContent();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shown);

  const site = sheet.locator(".sheet-info-link");
  const siteName = (await site.innerText()).split("\n")[0]?.trim() ?? "";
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
