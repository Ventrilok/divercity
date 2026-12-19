import { expect, type Locator, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { expectInside } from "./layout";

// Where the language, the theme and the profile are, at each screen size: only this file knows it.

type ThemeChoice = keyof typeof fr.theme.choices;
const THEME_CHOICES = ["auto", "light", "dark"] as const;

const profileOf = (page: Page) => page.locator(".account-button");

export async function openProfile(page: Page): Promise<void> {
  await profileOf(page).click();
}

export async function expectSignedInAs(page: Page, name: string | RegExp): Promise<void> {
  await expect(profileOf(page)).toHaveText(name);
}

// The profile lies inside what holds it and is big enough to press. It settles on the render after the resize: the
// check retries until it has.
export async function expectProfileFitsAtEverySize(page: Page): Promise<void> {
  for (const width of [page.viewportSize()?.width ?? 1280, 1024, 1023, 600, 599, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(() => expectInside(page, profileOf(page), page.getByRole("banner"))).toPass({
      timeout: 2000,
    });
  }
}

/** The button that opens the languages, on screen. */
export async function showLanguageButton(page: Page): Promise<Locator> {
  return page.getByRole("button", { name: fr.language.label });
}

export async function openLanguages(page: Page): Promise<void> {
  await (await showLanguageButton(page)).click();
}

/** The open list of the languages. */
export const languagesOf = (page: Page) =>
  page.getByRole("group", { name: fr.language.heading, exact: true });

const themeChoiceOf = (page: Page, choice: ThemeChoice) =>
  page.getByRole("button", { name: fr.theme.choices[choice], exact: true });

// From 768 px the header's theme button opens the choices; on a phone, the ☰ menu holds them.
async function openThemes(page: Page): Promise<void> {
  const themeButton = page.getByRole("button", { name: /^Thème/ });
  if (await themeButton.isVisible()) await themeButton.click();
  else await page.getByRole("button", { name: fr.phoneMenu.button }).click();
}

export async function chooseTheme(page: Page, choice: ThemeChoice): Promise<void> {
  await openThemes(page);
  await themeChoiceOf(page, choice).click();
  await expect(themeChoiceOf(page, choice)).toBeHidden();
}

export async function expectThemeChosen(page: Page, chosen: ThemeChoice): Promise<void> {
  await openThemes(page);
  for (const choice of THEME_CHOICES) {
    const pressed = String(choice === chosen);
    await expect(themeChoiceOf(page, choice)).toHaveAttribute("aria-pressed", pressed);
  }
  await page.keyboard.press("Escape");
}
