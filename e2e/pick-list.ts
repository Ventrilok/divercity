import type { Locator } from "@playwright/test";

/** The options a searchable list offers, once its field is pressed. */
export const optionsOf = (field: Locator): Locator => field.locator("xpath=..").getByRole("option");

/** Presses the field, then the option of that name. */
export async function pickIn(field: Locator, name: string): Promise<void> {
  await field.click();
  await field.locator("xpath=..").getByRole("option", { name, exact: true }).click();
}
