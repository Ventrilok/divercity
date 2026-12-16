import type { Locator } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { chosenPinOf, CLOSE_SHEET, openPinSheet, sheetOf } from "./panel";
import { addButtonOf } from "./placement";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// On a phone "Supprimer" waits behind "Autres actions".
async function askToDelete(panel: Locator): Promise<void> {
  const more = panel.getByRole("button", { name: fr.pins.more });
  if (await more.isVisible()) await more.click();
  await panel.getByRole("button", { name: fr.pins.remove }).click();
}

test("deletes a pin", async ({ browser, page, testPins }, testInfo) => {
  const name = `Suppression ${sizeOf(testInfo)} ${Date.now()}`;
  const other = await openAsDiver(browser, testInfo, "c");
  await testPins.create(other.token, { name, type: "wreck", at: STACK });
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const panel = sheetOf(diver.page);
    await openPinSheet(diver.page, name);
    await askToDelete(panel);

    await expect(panel.getByText(fr.deletion.confirm)).toBeFocused();
    await expect(panel.getByRole("button", { name: fr.pins.edit })).toHaveCount(0);
    await panel.getByRole("button", { name: fr.deletion.remove }).click();

    // The notice sits at the foot of the map, in place of the depth.
    const notice = diver.page
      .locator(".map-area")
      .getByRole("alert")
      .filter({ hasText: fr.deletion.removed });
    await expect(notice).toBeVisible();
    await expect(notice).toBeInViewport();
    await expect(addButtonOf(diver.page)).toBeFocused();
    await expect(
      diver.page.locator(".map-area").getByRole("button", { name: new RegExp(name) }),
    ).toHaveCount(0);

    await page.goto("/boudry-plage/epingles");
    // A fresh database may hold no other pin: the page then says so instead of showing the table.
    await expect(page.locator(".pins-table").or(page.getByText(fr.pins.empty))).toBeVisible();
    await expect(page.locator(".pins-table tbody tr").filter({ hasText: name })).toHaveCount(0);
  } finally {
    await diver.close();
    await other.close();
  }
});

test("brings a deleted pin back", async ({ browser, page, testPins }, testInfo) => {
  const name = `Remise ${sizeOf(testInfo)} ${Date.now()}`;
  const other = await openAsDiver(browser, testInfo, "c");
  await testPins.create(other.token, { name, type: "wreck", at: STACK });
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const panel = sheetOf(diver.page);
    await openPinSheet(diver.page, name);
    await askToDelete(panel);
    await panel.getByRole("button", { name: fr.deletion.remove }).click();

    // "Mes suppressions" sits at the foot of the pins page.
    await diver.page.goto("/boudry-plage/epingles");
    const pinsPage = diver.page.getByRole("main");
    await expect(pinsPage.getByRole("heading", { name: fr.deletion.myDeletions })).toBeVisible();
    const entry = pinsPage.locator("li").filter({ hasText: name });
    await expect(entry).toBeVisible();

    // A visitor sees neither the pin nor "Mes suppressions".
    await page.goto("/boudry-plage/epingles");
    // A fresh database may hold no other pin: the page then says so instead of showing the table.
    await expect(page.locator(".pins-table").or(page.getByText(fr.pins.empty))).toBeVisible();
    await expect(page.getByText(name, { exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: fr.deletion.myDeletions })).toHaveCount(0);

    // The restored pin opens on the map, as a pin chosen from the list does.
    await entry.getByRole("button", { name: fr.deletion.restoreNamed(name) }).click();
    await expect(chosenPinOf(diver.page).getByRole("heading", { level: 3, name })).toBeFocused();
    // The reread after the restore: the pin is no longer offered under "Mes suppressions".
    await diver.page.goBack();
    await expect(diver.page.locator(".pins-table").getByText(name, { exact: true })).toBeVisible();
    await expect(
      pinsPage.getByRole("button", { name: fr.deletion.restoreNamed(name) }),
    ).toHaveCount(0);
    await diver.page.goForward();
    await expect(
      diver.page.locator(".map-area").getByRole("button", { name: new RegExp(name) }),
    ).toBeVisible();

    // The visitor sees it again once the page is read anew.
    await page.reload();
    await expect(page.locator(".pins-table").getByText(name, { exact: true })).toBeVisible();
  } finally {
    await diver.close();
    await other.close();
  }
});

test("keeps the pin when the diver changes their mind", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const name = `Conservation ${sizeOf(testInfo)} ${Date.now()}`;
  const other = await openAsDiver(browser, testInfo, "c");
  await testPins.create(other.token, { name, type: "wreck", at: STACK });
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const panel = sheetOf(diver.page);
    await openPinSheet(diver.page, name);
    await askToDelete(panel);
    await panel.getByRole("button", { name: fr.deletion.keep }).click();

    await expect(panel.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(panel.getByText(fr.deletion.confirm)).toHaveCount(0);
    await expect(panel.getByRole("button", { name: fr.pins.remove })).toBeFocused();
    await expect(panel.getByText(fr.pins.signInToEdit)).toHaveCount(0);
    await panel.getByRole("button", CLOSE_SHEET).click();
    await expect(panel).toHaveCount(0);

    // A visitor can open the sheet, but not delete from it: it invites them to sign in.
    await openPinSheet(page, name);
    const visitorPanel = sheetOf(page);
    await expect(visitorPanel.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(visitorPanel.getByText(fr.pins.signInToEdit)).toBeVisible();
    await expect(visitorPanel.getByRole("button", { name: fr.pins.remove })).toHaveCount(0);
  } finally {
    await diver.close();
    await other.close();
  }
});
