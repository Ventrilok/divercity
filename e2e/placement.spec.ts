import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { test, expect } from "./fixtures";
import { openPanel } from "./panel";
import { startPlacement } from "./placement";
import { tapAt } from "./pointer";
import { SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("cancels the placement", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    const bar = await startPlacement(page);
    await expect(bar).toContainText(fr.placement.prompt);

    await bar.getByRole("button", { name: fr.placement.cancel }).click();
    await expect(bar).toHaveCount(0);
    await expect(page.getByRole("button", { name: fr.pins.add })).toBeFocused();
  } finally {
    await diver.close();
  }
});

test("cancels the placement with Escape", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    const bar = await startPlacement(page);

    await page.keyboard.press("Escape");
    await expect(bar).toHaveCount(0);
    await expect(page.getByRole("button", { name: fr.pins.add })).toBeFocused();
  } finally {
    await diver.close();
  }
});

test("pauses the depth reading while placing", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  const readout = page.getByRole("region", { name: fr.readout.label });
  try {
    await page.goto("/");
    // A depth reading taken before placement must not follow the diver into it.
    await tapAt(page, SPOTS.create[sizeOf(testInfo)]);
    await expect(page.locator(".tap-marker")).toHaveCount(1);
    await startPlacement(page);
    await expect(page.locator(".tap-marker")).toHaveCount(0);
    await expect(readout).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(readout).toContainText(fr.readout.hint);
    await expect(page.locator(".tap-marker")).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("offers no placement to a visitor", async ({ page }) => {
  await page.goto("/");
  await openPanel(page);
  await expect(page.getByText(fr.pins.signInToEdit)).toBeVisible();
  await expect(page.getByRole("button", { name: fr.pins.add })).toHaveCount(0);
});
