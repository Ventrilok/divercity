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
  await page.goto("/boudry-plage/epingles");
  await page.getByRole("link", { name: fr.pinsPage.seeOnMapNamed(name), exact: true }).click();
  await expect(sheetOf(page).getByRole("heading", { level: 3, name })).toBeVisible();
}

/** The chosen pin's sheet. */
export const sheetOf = (page: Page) => page.locator(".pin-sheet");

/** The cross that closes the sheet. */
export const CLOSE_SHEET = { name: fr.pins.close, exact: true };

/** The share button reads "Lien" on a phone and "Copier le lien" from 600 px. */
export const SHARE_BUTTON = /^(Lien|Copier le lien)$/;
