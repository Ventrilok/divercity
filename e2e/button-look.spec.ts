import type { Locator, Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { chosenPinOf, openPinSheet, sheetOf } from "./panel";
import { STACK_CLOSE_UP } from "./pointer";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const SECOND_GREY = "rgb(85, 85, 85)";
const FIELD_EDGE = "rgb(139, 146, 154)";

// Tabs until the named button has the focus.
async function tabTo(page: Page, name: string): Promise<void> {
  const button = page.getByRole("button", { name, exact: true });
  for (let step = 0; step < 30; step += 1) {
    await page.keyboard.press("Tab");
    if (await button.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Tab never reached ${name}`);
}

// The ring of the control that has the focus.
async function expectAccentRing(page: Page): Promise<void> {
  const ring = await page.locator(":focus").evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`,
      offset: parseFloat(style.outlineOffset),
    };
  });
  expect(ring.outline).toBe("3px solid rgb(255, 122, 26)");
  expect(ring.offset).toBeGreaterThan(0);
}

// A sheet or a form that opens has the keyboard on its title, without a ring; the next Tab rings its first control.
async function expectBareTitle(page: Page, panel: Locator): Promise<void> {
  const title = panel.locator("h3");
  await expect(title).toBeFocused();
  await expect(title).toHaveCSS("outline-style", "none");
  await page.keyboard.press("Tab");
  await expect(panel.locator("a, button, input, select, textarea").first()).toBeFocused();
  await expectAccentRing(page);
}

const borderOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => getComputedStyle(element).borderTopColor);

test("rings « Modifier » and « Enregistrer » outside, and draws the fields with a finer edge", async ({
  browser,
  testPins,
}, testInfo) => {
  const name = `Boutons ${sizeOf(testInfo)} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "c");
  await testPins.create(preparer.token, { name, type: "wreck", at: STACK });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await openPinSheet(page, name);
    await expect(page.getByRole("heading", { level: 3, name })).toBeFocused();
    await tabTo(page, fr.pins.edit);
    await expectAccentRing(page);

    await page.keyboard.press("Enter");
    await expect(page.locator(".pin-editor")).toBeVisible();
    expect(await borderOf(page, ".pin-editor input[type='text']")).toBe(FIELD_EDGE);
    await tabTo(page, fr.editor.save);
    await expectAccentRing(page);
  } finally {
    await diver.close();
    await preparer.close();
  }
});

test("puts no ring around the title of a sheet or a form reached with the keyboard", async ({
  browser,
  testPins,
  testSiteId,
}, testInfo) => {
  const name = `Titre ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    const pinId = await testPins.create(diver.token, { name, type: "wreck", at: STACK });
    for (const chosen of [`pin=${pinId}`, `site=${testSiteId}`]) {
      await page.goto(`${STACK_CLOSE_UP}&${chosen}`);
      await expect(chosenPinOf(page).getByRole("heading", { level: 3 })).toBeVisible();
      // Beside the map the whole sheet shows at once; else the short card opens it.
      const card = page.locator(".pin-summary-open");
      if (await card.isVisible()) await card.press("Enter");
      await expectBareTitle(page, sheetOf(page));

      await sheetOf(page).getByRole("button", { name: fr.pins.edit, exact: true }).press("Enter");
      await expectBareTitle(page, page.locator(".pin-editor"));
    }
  } finally {
    await diver.close();
  }
});

test("draws the sign-in e-mail field with a dark border", async ({ page }) => {
  await page.goto("/sign-in");
  expect(await borderOf(page, ".auth-page input")).toBe(SECOND_GREY);
});
