import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, readDiver, sizeOf } from "./divers";
import { languagesOf, openLanguages, openMenu, themeSelectOf } from "./menu";

const menuOf = (page: Page) => page.getByRole("navigation", { name: fr.menu.label });

/** The names of the controls shown in an area, from top to bottom. */
const namesIn = (page: Page, area: ".side-menu" | ".app-header") =>
  page
    .locator(area)
    .locator("a:visible, button:visible, input:visible, select:visible")
    .evaluateAll((controls) =>
      controls.map((one) => one.getAttribute("aria-label") ?? one.textContent.trim()),
    );

const PAGES = [
  fr.menu.map,
  expect.stringMatching(/^Épingles\d+$/),
  fr.screens.titles.about,
  fr.screens.titles.contact,
];
const PREFERENCES = ["Langue\u00a0: Français", fr.theme.heading];

test("holds everything but the search for a visitor, in the same order narrow or wide", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/map");
  await expect
    .poll(() => namesIn(page, ".side-menu"))
    .toEqual([...PAGES, ...PREFERENCES, fr.menu.collapse]);
  expect(await namesIn(page, ".app-header")).toEqual([fr.appName, fr.search.label, fr.auth.signIn]);
  await expect(menuOf(page).getByText(fr.menu.information, { exact: true })).toBeVisible();
  // The map's name stays for a screen reader only.
  await expect(menuOf(page)).not.toContainText(fr.map.title);
  await expect(page.getByRole("heading", { level: 2, name: fr.map.title })).toBeAttached();

  await page.setViewportSize({ width: 820, height: 1180 });
  await expect.poll(() => namesIn(page, ".side-menu")).toEqual([...PAGES, fr.menu.expand]);
  await expect(menuOf(page).getByText(fr.menu.information, { exact: true })).toBeHidden();
});

test("ends with the diver's profile, marked on its page", async ({ browser }, testInfo) => {
  const { displayName } = await readDiver(sizeOf(testInfo), "a");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/map");
    await expect
      .poll(() => namesIn(page, ".side-menu"))
      .toEqual([...PAGES, ...PREFERENCES, displayName, fr.menu.collapse]);
    expect(await namesIn(page, ".app-header")).toEqual([fr.appName, fr.search.label]);
    // Without « Se connecter », the search takes its room too.
    const search = await page.locator(".search").boundingBox();
    const map = await page.locator(".map-area").boundingBox();
    expect([search?.x, search?.width]).toEqual([map?.x, map?.width]);
    const profile = menuOf(page).getByRole("link", { name: displayName, exact: true });
    await profile.click();
    await expect(page.getByRole("heading", { name: fr.account.title })).toBeFocused();
    await expect(profile).toHaveAttribute("aria-current", "page");
  } finally {
    await diver.close();
  }
});

test("opens the languages whole inside the window", async ({ page }) => {
  for (const [width, height] of [
    [1280, 800],
    [820, 1180],
    [1024, 500],
    [1024, 300],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/contact");
    await openLanguages(page);
    await expect(languagesOf(page)).toBeVisible();
    const picker = await page.locator(".language-menu:popover-open").boundingBox();
    if (!picker) throw new Error("The languages are not displayed");
    const at = `at ${width} x ${height} px`;
    expect(picker.x, at).toBeGreaterThanOrEqual(0);
    expect(picker.y, at).toBeGreaterThanOrEqual(0);
    expect(picker.x + picker.width, at).toBeLessThanOrEqual(width);
    expect(picker.y + picker.height, at).toBeLessThanOrEqual(height);
    // A list taller than its room scrolls: its last language can still be chosen.
    await languagesOf(page).getByRole("button").last().click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.evaluate(() => localStorage.clear());
  }
});

test("scrolls in a low window, down to its last entry", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 400 });
  await page.goto("/contact");
  await openMenu(page);
  for (const control of [
    themeSelectOf(page),
    menuOf(page).getByRole("button", { name: fr.menu.collapse }),
  ]) {
    await control.scrollIntoViewIfNeeded();
    await expect(control).toBeInViewport({ ratio: 1 });
    expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
  await menuOf(page).getByRole("button", { name: fr.menu.collapse }).click();
  await expect(themeSelectOf(page)).toBeHidden();
  await expect(page.getByRole("button", { name: fr.language.label })).toBeHidden();
});
