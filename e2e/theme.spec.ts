import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";

const DARK_SURFACE = "rgb(26, 28, 31)";
const LIGHT_SURFACE = "rgb(255, 255, 255)";

const themeOf = (page: Page) => page.locator("html").getAttribute("data-theme");
const surfaceOf = (page: Page) =>
  page.locator("body").evaluate((body) => getComputedStyle(body).backgroundColor);

const choiceButton = (page: Page, choice: keyof typeof fr.theme.choices) =>
  page.getByRole("button", { name: fr.theme.choices[choice], exact: true });

// From 768 px the header's theme button opens the choices; on a phone, the ☰ menu holds them.
async function openChoices(page: Page) {
  const themeButton = page.getByRole("button", { name: /^Thème/ });
  if (await themeButton.isVisible()) await themeButton.click();
  else await page.getByRole("button", { name: fr.phoneMenu.button }).click();
}

async function choose(page: Page, choice: keyof typeof fr.theme.choices) {
  await openChoices(page);
  await choiceButton(page, choice).click();
}

async function expectChosen(page: Page, choice: keyof typeof fr.theme.choices) {
  await openChoices(page);
  await expect(choiceButton(page, choice)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
}

test("follows a device set to dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  expect(await themeOf(page)).toBe("dark");
  expect(await surfaceOf(page)).toBe(DARK_SURFACE);
  await expectChosen(page, "auto");
});

test("follows the device when it changes during the visit", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  expect(await themeOf(page)).toBe("light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("keeps a chosen theme after a reload, until automatic is chosen again", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await choose(page, "dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(choiceButton(page, "dark")).toBeHidden();

  await page.reload();
  expect(await themeOf(page)).toBe("dark");
  expect(await surfaceOf(page)).toBe(DARK_SURFACE);
  await expectChosen(page, "dark");

  await choose(page, "auto");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  expect(await surfaceOf(page)).toBe(LIGHT_SURFACE);
});

test("marks the chosen theme in its menu", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await choose(page, "light");
  await openChoices(page);
  await expect(choiceButton(page, "light")).toHaveAttribute("aria-pressed", "true");
  await expect(choiceButton(page, "auto")).toHaveAttribute("aria-pressed", "false");
  await expect(choiceButton(page, "dark")).toHaveAttribute("aria-pressed", "false");
});

test("follows a theme chosen in another tab of the site", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/contact");
  const other = await page.context().newPage();
  await other.emulateMedia({ colorScheme: "light" });
  await other.goto("/contact");
  await choose(other, "dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expectChosen(page, "dark");
  await other.close();
});

test("keeps dark text on orange in the dark theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/connexion");
  const send = page.getByRole("main").getByRole("button", { name: fr.auth.submit });
  await expect(send).toHaveCSS("color", "rgb(17, 17, 17)");
});
