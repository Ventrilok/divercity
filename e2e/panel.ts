import { expect, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";

// Opens the pins panel where it can be closed: on desktop it is always open and has no toggle.
export async function openPanel(page: Page): Promise<void> {
  const toggle = page.locator(".pins-toggle");
  if ((await toggle.isVisible()) && (await toggle.getAttribute("aria-expanded")) === "false") {
    await toggle.click();
  }
}

/** Opens a pin's sheet on the map the way a diver finds a pin by its name: from the pins page, « Voir sur la carte ». */
export async function openPinSheet(page: Page, name: string): Promise<void> {
  await page.goto("/map/pins");
  await page.getByRole("link", { name: fr.pinsPage.seeOnMapNamed(name), exact: true }).click();
  await showWholeSheet(page, name);
}

/** Below 1024 px a pin chosen on the map shows a short card at its foot: « Voir la fiche » unfolds the whole sheet. */
export async function showWholeSheet(page: Page, name: string): Promise<void> {
  await expect(page.getByRole("heading", { level: 3, name })).toBeVisible();
  const open = page.getByRole("button", { name: fr.pins.openSheet });
  if (await open.isVisible()) await open.click();
  await expect(sheetOf(page).getByRole("heading", { level: 3, name })).toBeVisible();
}

/** The chosen pin's sheet: a card on the map from 768 px, in the panel on a phone. */
export const sheetOf = (page: Page) => page.locator(".pin-sheet");

/** The chosen pin's sheet, or below 1024 px its short card at the foot of the map while the panel is folded. */
export const chosenPinOf = (page: Page) => page.locator(".pin-sheet, .pin-summary");

/** The cross that closes the sheet. */
export const CLOSE_SHEET = { name: fr.pins.close, exact: true };

/** Wider than a phone, the sheet is a card on the map. */
export const cardOnMap = (size: string) => size !== "phone";

/** The share button reads "Lien" on a phone and "Copier le lien" from 600 px. */
export const SHARE_BUTTON = /^(Lien|Copier le lien)$/;

/** Chooses a pin's type in the form's own list of types. */
export async function chooseType(page: Page, label: string): Promise<void> {
  await page.getByRole("combobox", { name: fr.editor.type }).click();
  await page.getByRole("option", { name: label, exact: true }).click();
}
