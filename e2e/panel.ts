import { expect, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";

/** Opens a pin's sheet on the map the way a diver finds a pin by its name: from the pins page, « Voir sur la carte ». */
export async function openPinSheet(page: Page, name: string): Promise<void> {
  await page.goto("/map/pins");
  await page.getByRole("link", { name: fr.pinsPage.seeOnMapNamed(name), exact: true }).click();
  await showWholeSheet(page, name);
}

/** A pin or a site chosen shows its short card: a press on it opens the whole sheet, if it does not show already. */
export async function showWholeSheet(page: Page, name: string): Promise<void> {
  await expect(chosenPinOf(page).getByRole("heading", { level: 3, name })).toBeVisible();
  const card = page.locator(".pin-summary").getByRole("button", { name, exact: true });
  if (await card.isVisible()) await card.click();
  await expect(sheetOf(page).getByRole("heading", { level: 3, name })).toBeVisible();
}

/** « Modifier » on the chosen pin: its short card has none, so from its whole sheet. */
export async function editChosenPin(page: Page, name: string): Promise<void> {
  await showWholeSheet(page, name);
  await sheetOf(page).getByRole("button", { name: fr.pins.edit }).click();
}

/** Saved, a new pin or site shows its card, with the keyboard on its name, and no panel; then opens the whole sheet. */
export async function openSavedCard(page: Page, name: string): Promise<void> {
  await expect(focusedName(page)).toHaveText(name);
  await expect(page.locator(".pins-panel")).toHaveCount(0);
  await showWholeSheet(page, name);
}

// A site's short card has no type of pin, and so no badge.
const SITE_CARD = ".pin-summary:has(.site-badge)";
const SITE_CHOSEN = `.site-sheet, ${SITE_CARD}`;

/** The whole sheet of the chosen pin or site, in the panel beside or below the map. */
export const sheetOf = (page: Page) => page.locator(".pin-sheet");

/** The chosen pin's or site's short card on the map, or its whole sheet once the card is pressed. */
export const chosenPinOf = (page: Page) => page.locator(".pin-sheet, .pin-summary");

/** A site's short card. */
export const siteCardOf = (page: Page) => page.locator(SITE_CARD);

/** The chosen site's short card or whole sheet, never a pin's. */
export const chosenSiteOf = (page: Page) => page.locator(SITE_CHOSEN);

/** A pin's short card or whole sheet, never a site's. */
export const pinOnlyOf = (page: Page) =>
  page.locator(".pin-sheet:not(.site-sheet), .pin-summary:has(.pin-badge)");

/** The name that has the keyboard: the title of a whole sheet, or the button a short card's name is. */
export const focusedName = (page: Page) => page.locator("h3:focus, h3 > button:focus");

/** The depth in a pin's whole sheet, without the sightings beside it. */
export const sheetDepth = (page: Page) => sheetOf(page).locator(".sheet-tile-depth");

/** Nothing of the sheet runs out of the panel, nor out of its tile, in either theme. */
export async function expectNothingCutOff(page: Page): Promise<void> {
  for (const theme of ["light", "dark"]) {
    await page.evaluate((chosen) => {
      document.documentElement.dataset.theme = chosen;
    }, theme);
    const wide = await page
      .locator(".pins-content, .sheet-tile, .sheet-foot")
      .evaluateAll((boxes) =>
        boxes.filter((box) => box.scrollWidth > box.clientWidth).map((box) => box.className),
      );
    expect(wide, theme).toEqual([]);
  }
}

/** The cross that closes the sheet or the short card. */
export const CLOSE_SHEET = { name: fr.pins.close, exact: true };

/** On a desktop the panel is beside the map and the short card at its marker; else both are at the map's foot. */
export const panelBeside = (size: string) => size === "desktop";

/** Chooses a pin's type in the form's own list of types. */
export async function chooseType(page: Page, label: string): Promise<void> {
  await page.getByRole("combobox", { name: fr.editor.type }).click();
  await page.getByRole("option", { name: label, exact: true }).click();
}
