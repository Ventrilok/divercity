import { expect, type Locator, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";

// A view choice whether it shows or not: on a narrow map the choices hide behind « Couches ».
export function viewChoice(page: Page, name: string): Locator {
  return page.getByRole("radio", { name, includeHidden: true });
}

// Shows the view choices: they are always out over a wide map, behind « Couches » over a narrow one.
export async function showViewChoices(page: Page): Promise<void> {
  const layers = page.getByRole("button", { name: fr.views.layers });
  const pills = page.locator(".view-switcher");
  await expect(layers.or(pills).first()).toBeVisible();
  if (await layers.isVisible()) await layers.click();
  await expect(pills).toBeVisible();
}

export async function chooseView(page: Page, name: string): Promise<void> {
  await showViewChoices(page);
  await page.getByRole("radio", { name }).check();
}
