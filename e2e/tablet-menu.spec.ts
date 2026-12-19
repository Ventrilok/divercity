import { expect, test, type Locator, type Page } from "@playwright/test";
import { de } from "../src/i18n/de";
import { fr } from "../src/i18n/fr";
import { languagesOf, openLanguages, themeSelectOf } from "./menu";

const menuOf = (page: Page) => page.getByRole("navigation", { name: fr.menu.label });
const widthOf = async (page: Page) => (await menuOf(page).boundingBox())?.width;
const expandOf = (page: Page) => menuOf(page).getByRole("button", { name: fr.menu.expand });
const collapseOf = (page: Page) => menuOf(page).getByRole("button", { name: fr.menu.collapse });

async function openOverPage(page: Page) {
  await expandOf(page).click();
  await expect.poll(() => widthOf(page)).toBe(248);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/map");
});

test("opens the tablet's menu over the page, which keeps its place", async ({ page }) => {
  await expect.poll(() => widthOf(page)).toBe(76);
  const map = await page.locator(".map-area").boundingBox();
  const search = await page.locator(".search").boundingBox();
  await openOverPage(page);
  expect(await page.locator(".map-area").boundingBox()).toEqual(map);
  expect(await page.locator(".search").boundingBox()).toEqual(search);
  // Above all the map holds: whatever the point of the menu, it is the menu that a press meets.
  const covered = await menuOf(page).evaluate((menu) => {
    const { top, right, height } = menu.getBoundingClientRect();
    const steps = Array.from({ length: 50 }, (_, step) => top + (height * (step + 0.5)) / 50);
    return steps.every((y) => menu.contains(document.elementFromPoint(right - 30, y)));
  });
  expect(covered).toBe(true);
  // Never kept: the next visit starts narrow.
  await page.reload();
  await expect.poll(() => widthOf(page)).toBe(76);
});

test("closes the tablet's menu by its button, Escape or a press on the map", async ({ page }) => {
  const closings = [
    () => collapseOf(page).click(),
    () => page.keyboard.press("Escape"),
    () => page.locator(".maplibregl-canvas").click({ position: { x: 500, y: 500 } }),
  ];
  for (const close of closings) {
    await openOverPage(page);
    await close();
    await expect.poll(() => widthOf(page)).toBe(76);
    await expect(expandOf(page)).toBeFocused();
  }
});

test("leaves the focus to the field or the page chosen when the tablet's menu closes", async ({
  page,
}) => {
  await openOverPage(page);
  const field = page.getByRole("combobox", { name: fr.search.label });
  await field.click();
  await expect.poll(() => widthOf(page)).toBe(76);
  await expect(field).toBeFocused();

  await openOverPage(page);
  await menuOf(page).getByRole("link", { name: fr.menu.howToContribute }).click();
  await expect.poll(() => widthOf(page)).toBe(76);
  await expect(page.getByRole("heading", { name: fr.about.how.title })).toBeFocused();

  // The page already shown is a choice too.
  await menuOf(page).getByRole("link", { name: fr.menu.map }).click();
  await openOverPage(page);
  await menuOf(page).getByRole("link", { name: fr.menu.map }).click();
  await expect.poll(() => widthOf(page)).toBe(76);
});

test("closes the languages before the tablet's menu on Escape", async ({ page }) => {
  await openLanguages(page);
  await expect(languagesOf(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(languagesOf(page)).toBeHidden();
  await expect(page.getByRole("button", { name: fr.language.label })).toBeFocused();
  expect(await widthOf(page)).toBe(248);
  await page.keyboard.press("Escape");
  await expect.poll(() => widthOf(page)).toBe(76);
  await expect(expandOf(page)).toBeFocused();
});

test("keeps the tablet's menu open when a language or a theme is chosen in it", async ({
  page,
}) => {
  await openLanguages(page);
  await languagesOf(page).getByRole("button", { name: "Deutsch" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect(page.getByRole("button", { name: de.language.label })).toBeFocused();
  const theme = page.getByRole("combobox", { name: de.theme.heading, exact: true });
  await theme.click();
  await theme.selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator('.side-menu[data-over="true"]')).toBeVisible();
});

test("keeps the tablet's menu open when Escape closes the list of themes", async ({ page }) => {
  await openOverPage(page);
  await themeSelectOf(page).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Escape");
  await expect(page.locator('.side-menu[data-over="true"]')).toBeVisible();
});

test("leaves no menu over the page once the window leaves the tablet's width", async ({ page }) => {
  for (const width of [1280, 390]) {
    await openOverPage(page);
    await page.setViewportSize({ width, height: 800 });
    await expect(page.locator('.side-menu[data-over="true"]')).toHaveCount(0);
    await page.setViewportSize({ width: 820, height: 1180 });
    await expect.poll(() => widthOf(page)).toBe(76);
  }
});

test("names the narrow menu's icons beside it for the keyboard", async ({ page }) => {
  const menu = await menuOf(page).boundingBox();
  const label = menuOf(page).getByText(fr.screens.titles.pins, { exact: true });
  expect((await label.boundingBox())?.width).toBe(1);
  await menuOf(page).getByRole("link", { name: fr.menu.map }).focus();
  await page.keyboard.press("Tab");
  await expect.poll(async () => (await label.boundingBox())?.width).toBeGreaterThan(40);
  expect((await label.boundingBox())?.x).toBeGreaterThanOrEqual(
    (menu?.x ?? Infinity) + (menu?.width ?? 0),
  );

  // In a low window the menu scrolls, and the name stays beside its icon.
  await page.setViewportSize({ width: 820, height: 260 });
  await expandOf(page).focus();
  const middleOf = async (box: Locator) => {
    const { y = 0, height = 0 } = (await box.boundingBox()) ?? {};
    return y + height / 2;
  };
  const toggleLabel = expandOf(page).getByText(fr.menu.expand);
  await expect(toggleLabel).toBeInViewport({ ratio: 1 });
  expect(await middleOf(toggleLabel)).toBeCloseTo(await middleOf(expandOf(page)), 0);
});
