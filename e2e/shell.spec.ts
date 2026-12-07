import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";

const styleOf = (
  page: Page,
  selector: string,
  property: "borderTopLeftRadius" | "backgroundColor",
) => page.locator(selector).evaluate((element, name) => getComputedStyle(element)[name], property);

test("links to Contact and À propos from 768 px, marking the page shown", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 });
  await page.goto("/boudry-plage");
  const nav = page.getByRole("navigation", { name: fr.nav.label });
  await nav.getByRole("link", { name: "Contact" }).click();
  await expect(page.getByRole("heading", { name: "Contact" })).toBeFocused();
  await expect(nav.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "À propos" })).not.toHaveAttribute("aria-current");
  await page.setViewportSize({ width: 767, height: 800 });
  await expect(nav).toBeHidden();
});

test("lays the map on the grey page as a rounded surface, at every size", async ({ page }) => {
  await page.goto("/boudry-plage");
  for (const width of [768, 767]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await styleOf(page, ".map-area", "borderTopLeftRadius")).toBe("20px");
    expect(await styleOf(page, ".app", "backgroundColor")).toBe("rgb(236, 238, 240)");
  }
});

const menuOf = (page: Page) => page.getByRole("navigation", { name: fr.menu.label });
const widthOf = async (page: Page) => (await menuOf(page).boundingBox())?.width;

test("opens the menu wide from 1200 px and narrow below, until the diver chooses", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("/boudry-plage");
  await expect.poll(() => widthOf(page)).toBe(248);
  await page.setViewportSize({ width: 1199, height: 800 });
  await expect.poll(() => widthOf(page)).toBe(76);
  await menuOf(page).getByRole("button", { name: fr.menu.expand }).click();
  await expect.poll(() => widthOf(page)).toBe(248);
  await page.reload();
  await expect(menuOf(page).getByRole("button", { name: fr.menu.collapse })).toBeVisible();
  await expect.poll(() => widthOf(page)).toBe(248);
  await page.setViewportSize({ width: 767, height: 800 });
  await expect(page.locator(".side-menu")).toBeHidden();
});

test("leads to the pins screen and back from the menu, marking the screen shown", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/boudry-plage");
  const pins = menuOf(page).getByRole("link", { name: new RegExp(`^${fr.screens.titles.pins}`) });
  await expect(pins).toHaveAccessibleName(/^Épingles \d+$/);
  await pins.click();
  await expect(page.getByRole("heading", { name: fr.screens.titles.pins })).toBeFocused();
  await expect(pins).toHaveAttribute("aria-current", "page");
  await menuOf(page).getByRole("link", { name: fr.menu.map }).click();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
});

test("keeps the menu off Contact and À propos", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/contact");
  await expect(page.getByRole("heading", { name: "Contact" })).toBeVisible();
  await expect(menuOf(page)).toHaveCount(0);
});

test("keeps the pages and the theme in the ☰ menu below 768 px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/boudry-plage");
  await expect(page.getByRole("button", { name: /^Thème/ })).toBeHidden();
  const menuButton = page.getByRole("button", { name: fr.phoneMenu.button });
  const about = page.getByRole("link", { name: "À propos" });
  const dark = page.getByRole("button", { name: fr.theme.choices.dark, exact: true });
  await menuButton.click();
  await about.click();
  await expect(page.getByRole("heading", { name: fr.about.title })).toBeFocused();
  await expect(about).toBeHidden();
  await menuButton.click();
  await expect(about).toHaveAttribute("aria-current", "page");
  await dark.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(dark).toBeHidden();
  await page.setViewportSize({ width: 768, height: 844 });
  await expect(menuButton).toBeHidden();
});

test("leads back to the map from the site's name", async ({ page }) => {
  await page.goto("/contact");
  await page.getByRole("link", { name: fr.appName, exact: true }).click();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
});

test("puts Carte, Épingles and Moi in tabs at the foot of a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/boudry-plage");
  const tabs = page.getByRole("navigation", { name: fr.menu.label });
  const box = await tabs.boundingBox();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBe(844 - 8);
  await expect(tabs.getByRole("link", { name: fr.menu.map })).toHaveAttribute(
    "aria-current",
    "page",
  );
  for (const tab of await tabs.getByRole("link").all()) {
    const tabBox = await tab.boundingBox();
    expect(tabBox?.width).toBeGreaterThanOrEqual(44);
    expect(tabBox?.height).toBeGreaterThanOrEqual(44);
  }
  const me = tabs.getByRole("link", { name: fr.menu.me });
  // A visitor signs in first, then lands on the profile.
  await me.click();
  await expect(page).toHaveURL(/\/connexion\?retour=%2Fprofil$/);
  await expect(page.getByRole("heading", { name: fr.auth.title })).toBeFocused();
  await page.setViewportSize({ width: 768, height: 844 });
  await expect(page.locator(".tab-bar")).toBeHidden();
});

test("keeps the tabs off Contact and À propos", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/a-propos");
  await expect(page.getByRole("heading", { name: fr.about.title })).toBeVisible();
  await expect(page.locator(".tab-bar")).toHaveCount(0);
});
