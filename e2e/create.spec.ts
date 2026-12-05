import { fr } from "../src/i18n/fr";
import type { Page } from "@playwright/test";
import { openAsDiver, sizeOf, type Size } from "./divers";
import { expect, test } from "./fixtures";
import { startPlacement } from "./placement";
import { tapAt } from "./pointer";
import { SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// Starts a placement and taps the spot of the size: the form of a new pin opens there.
async function placePin(page: Page, size: Size): Promise<void> {
  await startPlacement(page);
  await tapAt(page, SPOTS.create[size]);
}

test("marks a typed depth as measured", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await placePin(page, sizeOf(testInfo));
    const depth = page.getByLabel(fr.editor.depth, { exact: true });
    const model = page.getByRole("radio", { name: fr.editor.model });
    const measured = page.getByRole("radio", { name: fr.editor.measured });

    // Typed key by key: a comma must not be dropped on the way, or 21,4 would become 214.
    await depth.fill("");
    await depth.pressSequentially("21,4");
    await expect(depth).toHaveValue("21,4");
    await expect(measured).toBeChecked();
    await expect(model).not.toBeChecked();
    expect(
      await depth.evaluate((input) => input instanceof HTMLInputElement && input.validity.valid),
    ).toBe(true);

    // The browser must really apply the format: a depth under a tenth is refused.
    await depth.fill("0");
    expect(
      await depth.evaluate((input) => input instanceof HTMLInputElement && input.validity.valid),
    ).toBe(false);

    await depth.fill("");
    await expect(measured).not.toBeChecked();
    await expect(model).not.toBeChecked();
    await expect(measured).toBeDisabled();
    await expect(model).toBeDisabled();
  } finally {
    await diver.close();
  }
});
