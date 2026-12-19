import { expect, type Locator, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { expectInside } from "./layout";

// Where the language, the theme and the profile are, at each screen size: only this file knows it. From 768 px they
// are in the side menu; on a phone in the panel of the « Menu » tab.

type ThemeChoice = keyof typeof fr.theme.choices;

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 768;
const sideMenuOf = (page: Page) => page.locator(".side-menu");

export const menuTabOf = (page: Page) => page.locator(".tab-bar > button");
export const panelOf = (page: Page) => page.locator(".menu-panel");

/** Shows the whole menu: the side menu made wide, or the panel of the phone's « Menu » tab. */
export async function openMenu(page: Page): Promise<void> {
  if (isPhone(page)) {
    if (!(await panelOf(page).isVisible())) await menuTabOf(page).click();
    await expect(panelOf(page)).toBeVisible();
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

/** The profile's entry, on a phone once the menu is open. */
export const profileOf = (page: Page) =>
  (isPhone(page) ? panelOf(page) : sideMenuOf(page)).locator(".side-menu-profile");

export async function openProfile(page: Page): Promise<void> {
  if (isPhone(page)) await openMenu(page);
  await profileOf(page).click();
}

// The side menu's entry is in the page at every size, shown or not.
export async function expectSignedInAs(page: Page, name: string | RegExp): Promise<void> {
  await expect(sideMenuOf(page).locator(".side-menu-profile")).toHaveText(name);
}

// The profile lies inside what holds it and is big enough to press, the menu narrow or wide. It settles on the render
// after the resize: the check retries until it has.
export async function expectProfileFitsAtEverySize(page: Page): Promise<void> {
  for (const width of [page.viewportSize()?.width ?? 1280, 1024, 1023, 600, 599, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const holder = isPhone(page) ? panelOf(page) : sideMenuOf(page);
    const expectFits = () =>
      expect(() => expectInside(page, profileOf(page), holder)).toPass({ timeout: 2000 });
    if (!isPhone(page)) await expectFits();
    await openMenu(page);
    await expectFits();
  }
}

/** The button that opens the languages, on screen. */
export async function showLanguageButton(page: Page): Promise<Locator> {
  await openMenu(page);
  return page.getByRole("button", { name: fr.language.label });
}

export async function openLanguages(page: Page): Promise<void> {
  await (await showLanguageButton(page)).click();
}

/** The open list of the languages. */
export const languagesOf = (page: Page) =>
  page.getByRole("group", { name: fr.language.heading, exact: true });

export const themeSelectOf = (page: Page, heading: string = fr.theme.heading) =>
  page.getByRole("combobox", { name: heading, exact: true });

export async function chooseTheme(page: Page, choice: ThemeChoice): Promise<void> {
  await openMenu(page);
  await themeSelectOf(page).selectOption(choice);
}

export async function expectThemeChosen(page: Page, chosen: ThemeChoice): Promise<void> {
  await openMenu(page);
  await expect(themeSelectOf(page)).toHaveValue(chosen);
}
