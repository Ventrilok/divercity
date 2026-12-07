import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";

const DARK_SURFACE = "rgb(26, 28, 31)";
const LIGHT_SURFACE = "rgb(255, 255, 255)";

const themeOf = (page: Page) => page.locator("html").getAttribute("data-theme");
const surfaceOf = (page: Page) =>
  page.locator("body").evaluate((body) => getComputedStyle(body).backgroundColor);

const choiceButton = (page: Page, choice: keyof typeof fr.theme.choices) =>
  page.getByRole("button", { name: fr.theme.choices[choice], exact: true });

async function choose(page: Page, choice: keyof typeof fr.theme.choices) {
  await page.getByRole("button", { name: /^Thème/ }).click();
  await choiceButton(page, choice).click();
}

test("follows a device set to dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  expect(await themeOf(page)).toBe("dark");
  expect(await surfaceOf(page)).toBe(DARK_SURFACE);
  await expect(page.getByRole("button", { name: "Thème : Automatique" })).toBeVisible();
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
  await expect(page.getByRole("button", { name: "Thème : Sombre" })).toBeVisible();

  await choose(page, "auto");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  expect(await surfaceOf(page)).toBe(LIGHT_SURFACE);
});

test("marks the chosen theme in its menu", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await choose(page, "light");
  await page.getByRole("button", { name: "Thème : Clair" }).click();
  await expect(choiceButton(page, "light")).toHaveAttribute("aria-pressed", "true");
  await expect(choiceButton(page, "auto")).toHaveAttribute("aria-pressed", "false");
  await expect(choiceButton(page, "dark")).toHaveAttribute("aria-pressed", "false");
});
