import type { Page } from "@playwright/test";

// Opens the pins panel where it can be closed: on desktop it is always open and has no toggle.
export async function openPanel(page: Page): Promise<void> {
  const toggle = page.locator(".pins-toggle");
  if ((await toggle.isVisible()) && (await toggle.getAttribute("aria-expanded")) === "false") {
    await toggle.click();
  }
}

/** The sheet's way back to the list: its name carries the number of pins the list then shows. */
export const BACK_TO_LIST = /^Voir (l'épingle|les \d+ épingles)$/;

/** The share button reads "Lien" on a phone and "Copier le lien" from 600 px. */
export const SHARE_BUTTON = /^(Lien|Copier le lien)$/;
