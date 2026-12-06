import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openPanel } from "./panel";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const SECOND_GREY = "rgb(85, 85, 85)";

// Tabs until the named button has the focus.
async function tabTo(page: Page, name: string): Promise<void> {
  const button = page.getByRole("button", { name, exact: true });
  for (let step = 0; step < 30; step += 1) {
    await page.keyboard.press("Tab");
    if (await button.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Tab never reached ${name}`);
}

async function expectAccentRing(page: Page, name: string): Promise<void> {
  const ring = await page.getByRole("button", { name, exact: true }).evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`,
      offset: parseFloat(style.outlineOffset),
    };
  });
  expect(ring.outline, name).toBe("3px solid rgb(255, 122, 26)");
  expect(ring.offset, name).toBeGreaterThan(0);
}

const borderOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => getComputedStyle(element).borderTopColor);

test("rings « Modifier » and « Enregistrer » outside, and draws input borders dark", async ({
  browser,
  testPins,
}, testInfo) => {
  const name = `Boutons ${sizeOf(testInfo)} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "c");
  await testPins.create(preparer.token, { name, type: "wreck", at: STACK });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await openPanel(page);
    await page.locator(".pins-panel").getByRole("button", { name }).click();
    await expect(page.getByRole("heading", { level: 3, name })).toBeFocused();
    await tabTo(page, fr.pins.edit);
    await expectAccentRing(page, fr.pins.edit);

    await page.keyboard.press("Enter");
    await expect(page.locator(".pin-editor")).toBeVisible();
    expect(await borderOf(page, ".pin-editor input[type='text']")).toBe(SECOND_GREY);
    await tabTo(page, fr.editor.save);
    await expectAccentRing(page, fr.editor.save);
  } finally {
    await diver.close();
    await preparer.close();
  }
});

test("draws the sign-in e-mail field with a dark border", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Se connecter" }).click();
  expect(await borderOf(page, ".sign-in-dialog input")).toBe(SECOND_GREY);
});
