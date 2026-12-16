import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver } from "./divers";
import { expect, test } from "./fixtures";
import { addButtonOf } from "./placement";
import { expectReadyAsDiver } from "./session";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const menuOf = (page: Page) => page.getByRole("menu", { name: fr.add.button });
const choiceOf = (page: Page, name: string) =>
  menuOf(page).getByRole("menuitem", { name, exact: true });

test("offers a pin or a site behind « + Ajouter », closed by a press outside", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await expectReadyAsDiver(page);
    const add = addButtonOf(page);
    await expect(add).toHaveAttribute("aria-haspopup", "menu");
    await expect(add).toHaveAttribute("aria-expanded", "false");

    await add.click();
    await expect(add).toHaveAttribute("aria-expanded", "true");
    await expect(menuOf(page).getByRole("menuitem")).toHaveText([fr.add.pin, fr.add.site]);
    await expect(choiceOf(page, fr.add.pin)).toBeFocused();
    await expect(menuOf(page)).toBeInViewport({ ratio: 1 });

    // A second press on the button closes it, as a press anywhere else.
    await add.click();
    await expect(menuOf(page)).toHaveCount(0);
    await expect(add).toHaveAttribute("aria-expanded", "false");
    await add.click();
    await page.locator(".maplibregl-canvas").click({ position: { x: 30, y: 250 } });
    await expect(menuOf(page)).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("lets the keyboard move through the add menu, leave it and choose a site", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await expectReadyAsDiver(page);
    const add = addButtonOf(page);
    await add.focus();
    await page.keyboard.press("Enter");
    await expect(choiceOf(page, fr.add.pin)).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(choiceOf(page, fr.add.site)).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(choiceOf(page, fr.add.pin)).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(choiceOf(page, fr.add.site)).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menuOf(page)).toHaveCount(0);
    await expect(add).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(choiceOf(page, fr.add.pin)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(menuOf(page)).toHaveCount(0);
    await expect(add).toHaveAttribute("aria-expanded", "false");

    await add.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    const form = page.locator(".site-form");
    await expect(form.getByRole("heading", { level: 3, name: fr.sites.newTitle })).toBeFocused();
    await expect(add).toHaveCount(0);
    await form.getByRole("button", { name: fr.sites.cancel }).click();
    await expect(add).toBeFocused();
  } finally {
    await diver.close();
  }
});
