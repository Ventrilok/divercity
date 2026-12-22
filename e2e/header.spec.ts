import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { newDiver, openAsDiver } from "./divers";
import {
  expectSignedInAs,
  languagesOf,
  openLanguages,
  openMenu,
  profileOf,
  showLanguageButton,
} from "./menu";
import { waitForMotion } from "./layout";
import { signUp } from "./session";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("opens and closes the language menu", async ({ page }) => {
  await page.goto("/");
  const button = await showLanguageButton(page);
  await button.focus();
  await page.keyboard.press("Enter");
  const french = languagesOf(page).getByRole("button", { name: "Français" });
  await expect(french).toBeVisible();
  await expect(french).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(french).toBeHidden();
  await expect(button).toBeFocused();
});

test("closes the language menu when French is chosen", async ({ page }) => {
  await page.goto("/");
  await openLanguages(page);
  await languagesOf(page).getByRole("button", { name: "Français" }).click();
  await expect(languagesOf(page)).toBeHidden();
});

async function expectFits360(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  const banner = page.getByRole("banner");
  for (const control of await banner.locator("a:visible, button:visible").all()) {
    const box = await control.boundingBox();
    if (!box) throw new Error("A header control has no box");
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
  }
  const brand = await banner.getByRole("link", { name: fr.appName }).boundingBox();
  const search = await banner.getByRole("combobox", { name: fr.search.label }).boundingBox();
  expect((brand?.x ?? 0) + (brand?.width ?? 0)).toBeLessThanOrEqual(search?.x ?? 0);
}

test("fits a 360 px phone for a visitor", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "Phone only");
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(page.locator(".account-button")).toBeVisible();
  await expectFits360(page);
});

test("fits a 360 px phone for a diver", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "Phone only");
  // A diver of its own: the shared divers keep their pseudonym.
  const stamp = Date.now();
  const name = `${"W".repeat(17)}${stamp}`;
  await signUp(page, { ...newDiver("header"), displayName: name });

  await page.setViewportSize({ width: 360, height: 800 });
  await expectSignedInAs(page, name);
  await expectFits360(page);
});

test("signs in from the header", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: fr.auth.signIn }).click();
  await expect(page.getByRole("heading", { name: fr.auth.title })).toBeFocused();
});

test("cuts a long pseudonym with an ellipsis at every size", async ({ page }, testInfo) => {
  // A diver of its own: the shared divers keep their pseudonym.
  const stamp = Date.now();
  // The project's initial keeps parallel projects from picking the same pseudonym.
  const name = `${"W".repeat(16)}${testInfo.project.name.slice(0, 1)}${stamp}`;
  await signUp(page, { ...newDiver(`ellipsis-${testInfo.project.name}`), displayName: name });

  for (const width of [320, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await openMenu(page);
    const shown = profileOf(page).locator(".side-menu-label");
    await expect(shown).toHaveText(name);
    const cut = await shown.evaluate((element) => ({
      overflows: element.scrollWidth > element.clientWidth,
      textOverflow: getComputedStyle(element).textOverflow,
      overflow: getComputedStyle(element).overflowX,
    }));
    expect(cut, `at ${width} px`).toEqual({
      overflows: true,
      textOverflow: "ellipsis",
      overflow: "hidden",
    });
    await expect(page.getByRole("link", { name })).toHaveAttribute("title", name);
    const menu = page.locator(width < 768 ? ".menu-panel" : ".side-menu");
    await waitForMotion(menu);
    const { scrollWidth, clientWidth } = await menu.evaluate(({ scrollWidth, clientWidth }) => ({
      scrollWidth,
      clientWidth,
    }));
    expect(scrollWidth, `at ${width} px`).toBe(clientWidth);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("draws the account as a pale disc inside a 44 px target", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    await diver.page.goto("/");
    await openMenu(diver.page);
    const button = profileOf(diver.page);
    await expect(button).toHaveAttribute("data-initials", /.+/);
    const box = await button.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    const disc = await button.evaluate((element) => {
      const style = getComputedStyle(element, "::before");
      return { width: style.width, height: style.height, background: style.backgroundColor };
    });
    expect(disc).toEqual({ width: "28px", height: "28px", background: "rgb(255, 228, 207)" });
  } finally {
    await diver.close();
  }
});
