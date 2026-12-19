import { expect, type Locator, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { expectInside } from "./layout";

// Where the language, the theme and the profile are, at each screen size: only this file knows it. From 768 px they
// are in the side menu; on a phone the header holds the language and the profile, and the ☰ menu the theme.

type ThemeChoice = keyof typeof fr.theme.choices;
const THEME_CHOICES = ["auto", "light", "dark"] as const;

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 768;
const sideMenuOf = (page: Page) => page.locator(".side-menu");

/** Shows the whole menu: the side menu made wide, or the phone's ☰ menu. */
export async function openMenu(page: Page): Promise<void> {
  if (isPhone(page)) {
    await page.getByRole("button", { name: fr.phoneMenu.button }).click();
    return;
  }
  const menu = sideMenuOf(page);
  // Right after a resize the menu may still be the other width's: wide beside the page, or open over it.
  const over = (page.viewportSize()?.width ?? 1280) < 1200;
  const stale = page.locator(`.side-menu[data-expanded="true"][data-over="${String(!over)}"]`);
  await expect(stale).toHaveCount(0);
  if ((await menu.getAttribute("data-expanded")) === "false") {
    await menu.locator(".side-menu-toggle").click();
  }
  await expect(menu).toHaveAttribute("data-expanded", "true");
}

export const profileOf = (page: Page) =>
  isPhone(page) ? page.locator(".account-button") : page.locator(".side-menu-profile");

export async function openProfile(page: Page): Promise<void> {
  await profileOf(page).click();
}

// The side menu's entry is in the page at every size, shown or not.
export async function expectSignedInAs(page: Page, name: string | RegExp): Promise<void> {
  await expect(page.locator(".side-menu-profile")).toHaveText(name);
}

// The profile lies inside what holds it and is big enough to press, the menu narrow or wide. It settles on the render
// after the resize: the check retries until it has.
export async function expectProfileFitsAtEverySize(page: Page): Promise<void> {
  for (const width of [page.viewportSize()?.width ?? 1280, 1024, 1023, 600, 599, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const holder = isPhone(page) ? page.getByRole("banner") : sideMenuOf(page);
    const expectFits = () =>
      expect(() => expectInside(page, profileOf(page), holder)).toPass({ timeout: 2000 });
    await expectFits();
    if (isPhone(page)) continue;
    await openMenu(page);
    await expectFits();
  }
}

/** The button that opens the languages, on screen. */
export async function showLanguageButton(page: Page): Promise<Locator> {
  if (!isPhone(page)) await openMenu(page);
  return page.getByRole("button", { name: fr.language.label });
}

export async function openLanguages(page: Page): Promise<void> {
  await (await showLanguageButton(page)).click();
}

/** The open list of the languages. */
export const languagesOf = (page: Page) =>
  page.getByRole("group", { name: fr.language.heading, exact: true });

export const themeSelectOf = (page: Page) =>
  page.getByRole("combobox", { name: fr.theme.heading, exact: true });

const themeButtonOf = (page: Page, choice: ThemeChoice) =>
  page.getByRole("button", { name: fr.theme.choices[choice], exact: true });

export async function chooseTheme(page: Page, choice: ThemeChoice): Promise<void> {
  await openMenu(page);
  if (isPhone(page)) {
    await themeButtonOf(page, choice).click();
    await expect(themeButtonOf(page, choice)).toBeHidden();
  } else {
    await themeSelectOf(page).selectOption(choice);
  }
}

export async function expectThemeChosen(page: Page, chosen: ThemeChoice): Promise<void> {
  await openMenu(page);
  if (!isPhone(page)) {
    await expect(themeSelectOf(page)).toHaveValue(chosen);
    return;
  }
  for (const choice of THEME_CHOICES) {
    const pressed = String(choice === chosen);
    await expect(themeButtonOf(page, choice)).toHaveAttribute("aria-pressed", pressed);
  }
  await page.keyboard.press("Escape");
}
