import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { chooseTheme, expectThemeChosen } from "./menu";

const DARK_SURFACE = "rgb(26, 28, 31)";
const LIGHT_SURFACE = "rgb(255, 255, 255)";

const themeOf = (page: Page) => page.locator("html").getAttribute("data-theme");
const surfaceOf = (page: Page) =>
  page.locator("body").evaluate((body) => getComputedStyle(body).backgroundColor);

test("follows a device set to dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  expect(await themeOf(page)).toBe("dark");
  expect(await surfaceOf(page)).toBe(DARK_SURFACE);
  await expectThemeChosen(page, "auto");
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
  await chooseTheme(page, "dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.reload();
  expect(await themeOf(page)).toBe("dark");
  expect(await surfaceOf(page)).toBe(DARK_SURFACE);
  await expectThemeChosen(page, "dark");

  await chooseTheme(page, "auto");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  expect(await surfaceOf(page)).toBe(LIGHT_SURFACE);
});

test("marks the chosen theme in its menu", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await chooseTheme(page, "light");
  await expectThemeChosen(page, "light");
});

test("follows a theme chosen in another tab of the site", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/contact");
  const other = await page.context().newPage();
  await other.emulateMedia({ colorScheme: "light" });
  await other.goto("/contact");
  await chooseTheme(other, "dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expectThemeChosen(page, "dark");
  await other.close();
});

test("keeps dark text on orange in the dark theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/sign-in");
  const send = page.getByRole("main").getByRole("button", { name: fr.auth.submit });
  await expect(send).toHaveCSS("color", "rgb(17, 17, 17)");
});
