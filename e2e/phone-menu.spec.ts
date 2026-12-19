import { expect, test, type Locator, type Page } from "@playwright/test";
import { de } from "../src/i18n/de";
import { fr } from "../src/i18n/fr";
import { openAsDiver, readDiver, sizeOf } from "./divers";
import { languagesOf, menuTabOf, openLanguages, openMenu, panelOf, themeSelectOf } from "./menu";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
});

const tabsOf = (page: Page) => page.getByRole("navigation", { name: fr.menu.label });
const tabOf = (page: Page, name: string) =>
  page.locator(".tab-bar > a").filter({ hasText: new RegExp(`^${name}`) });

async function boxOf(shown: Locator) {
  const box = await shown.boundingBox();
  if (!box) throw new Error("Not displayed");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
}

/** The names of the controls shown in an area, in their order on the page. */
const namesIn = (area: Locator) =>
  area
    .locator("a:visible, button:visible, input:visible, select:visible")
    .evaluateAll((controls) =>
      controls.map((one) => one.getAttribute("aria-label") ?? one.textContent.trim()),
    );

const ENTRIES = [
  fr.menu.howToContribute,
  fr.screens.titles.about,
  fr.screens.titles.contact,
  fr.language.label,
  fr.theme.heading,
];

test("puts Carte, Épingles and Menu in tabs at the foot of every page", async ({ page }) => {
  for (const address of ["/map", "/map/pins", "/contact", "/sign-in"]) {
    await page.goto(address);
    const tabs = page.locator(".tab-bar > :is(a, button)");
    await expect(tabs).toHaveText([fr.menu.map, /^Épingles\d+$/, fr.menu.label]);
    expect((await boxOf(tabsOf(page))).bottom).toBe(844 - 8);
    for (const tab of await tabs.all()) {
      const box = await boxOf(tab);
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  }
});

test("holds the logo, the search and the way to sign in at the top", async ({ page }) => {
  await page.goto("/contact");
  const banner = page.getByRole("banner");
  await expect.poll(() => namesIn(banner)).toEqual([fr.appName, fr.search.label, fr.auth.signIn]);
  const brand = banner.getByRole("link", { name: fr.appName, exact: true });
  expect((await boxOf(brand)).width).toBe(44);
  await brand.click();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  // The map keeps its name for a screen reader only.
  await expect(page.getByRole("heading", { level: 2, name: fr.map.title })).toBeAttached();
  await expect(page.locator(".map-area p").filter({ hasText: fr.map.title })).toHaveCount(0);
});

test("opens everything else above the tabs, in the same order as the side menu", async ({
  page,
}) => {
  await page.goto("/map");
  await expect(panelOf(page)).toBeHidden();
  await openMenu(page);
  expect(await namesIn(panelOf(page))).toEqual(ENTRIES);
  await expect(menuTabOf(page)).toHaveAccessibleName(fr.menu.label);
  await expect
    .poll(async () => {
      const { x, right, bottom } = await boxOf(panelOf(page));
      return { x, right, gap: (await boxOf(tabsOf(page))).y - bottom };
    })
    .toEqual({ x: 8, right: 382, gap: 8 });
});

test("ends with the diver's profile", async ({ browser }, testInfo) => {
  const { displayName } = await readDiver(sizeOf(testInfo), "a");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/map");
    await openMenu(page);
    await expect.poll(() => namesIn(panelOf(page))).toEqual([...ENTRIES, displayName]);
    expect(await namesIn(page.getByRole("banner"))).toEqual([fr.appName, fr.search.label]);
    await panelOf(page).getByRole("link", { name: displayName, exact: true }).click();
    await expect(page.getByRole("heading", { name: fr.account.title })).toBeFocused();
    await expect(panelOf(page)).toBeHidden();
    await expect(menuTabOf(page)).toHaveAttribute("aria-current", "page");
  } finally {
    await diver.close();
  }
});

test("closes by « Menu », a press outside or Escape, and gives the focus back", async ({
  page,
}) => {
  await page.goto("/map");
  const closings = [
    () => menuTabOf(page).click(),
    () => page.mouse.click(200, 100),
    () => page.keyboard.press("Escape"),
  ];
  for (const close of closings) {
    await openMenu(page);
    await close();
    await expect(panelOf(page)).toBeHidden();
    await expect(menuTabOf(page)).toBeFocused();
  }
});

test("closes on the page chosen, which takes the focus", async ({ page }) => {
  await page.goto("/map");
  for (const [entry, title] of [
    [fr.menu.howToContribute, fr.about.how.title],
    [fr.screens.titles.contact, fr.screens.titles.contact],
  ] as const) {
    await openMenu(page);
    await panelOf(page).getByRole("link", { name: entry }).click();
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeFocused();
    await expect(panelOf(page)).toBeHidden();
    await expect(menuTabOf(page)).toHaveAttribute("aria-current", "page");
  }
  // The tabs beside it stay within reach: one press goes there.
  await openMenu(page);
  await tabOf(page, fr.screens.titles.pins).click();
  await expect(page.getByRole("heading", { name: fr.screens.titles.pins })).toBeFocused();
  await expect(panelOf(page)).toBeHidden();
  await expect(menuTabOf(page)).not.toHaveAttribute("aria-current");
});

test("marks « Menu » alone while its panel is open", async ({ page }) => {
  await page.goto("/map");
  const backgroundOf = (tab: Locator) =>
    tab.locator(".tab-bar-icon").evaluate((icon) => getComputedStyle(icon).backgroundColor);
  const map = tabOf(page, fr.menu.map);
  const marked = await backgroundOf(map);
  const plain = await backgroundOf(menuTabOf(page));
  expect(marked).not.toBe(plain);
  await openMenu(page);
  expect(await backgroundOf(menuTabOf(page))).toBe(marked);
  expect(await backgroundOf(map)).toBe(plain);
});

test("keeps the panel open under the languages", async ({ page }) => {
  await page.goto("/contact");
  await openLanguages(page);
  const button = page.getByRole("button", { name: fr.language.label });
  const closings = [
    () => page.keyboard.press("Escape"),
    () => page.getByRole("button", { name: fr.language.close }).click(),
    () => page.mouse.click(200, 100),
  ];
  for (const close of closings) {
    if (!(await languagesOf(page).isVisible())) await button.click();
    await expect(languagesOf(page)).toBeVisible();
    await close();
    await expect(languagesOf(page)).toBeHidden();
    await expect(panelOf(page)).toBeVisible();
    await expect(button).toBeFocused();
  }
  await button.click();
  await languagesOf(page).getByRole("button", { name: "Deutsch" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect(panelOf(page)).toBeVisible();
  await expect(page.getByRole("button", { name: de.language.label })).toBeFocused();
});

test("leaves no panel once the window is wider than a phone", async ({ page }) => {
  await page.goto("/contact");
  await openMenu(page);
  await page.setViewportSize({ width: 768, height: 844 });
  await expect(page.locator(":popover-open")).toHaveCount(0);
  await expect(page.locator(".tab-bar")).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".tab-bar")).toBeVisible();
  await expect(panelOf(page)).toBeHidden();
});

test("fits the narrowest phone in German, and scrolls on a low one", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("divercity.language", "de"));
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/map");
  const search = await boxOf(page.locator(".search"));
  const brand = page.getByRole("banner").getByRole("link", { name: de.appName, exact: true });
  const signIn = page.getByRole("banner").getByRole("link", { name: de.auth.signIn });
  expect((await boxOf(brand)).right).toBeLessThanOrEqual(search.x);
  expect((await boxOf(signIn)).x).toBeGreaterThanOrEqual(search.right);
  expect((await boxOf(signIn)).right).toBeLessThanOrEqual(320);
  await menuTabOf(page).click();
  await expect(panelOf(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const widths = await panelOf(page).evaluate((panel) => [panel.scrollWidth, panel.clientWidth]);
  expect(widths[0]).toBe(widths[1]);

  await page.setViewportSize({ width: 320, height: 300 });
  const theme = themeSelectOf(page, de.theme.heading);
  await expect.poll(async () => (await boxOf(panelOf(page))).y).toBeGreaterThanOrEqual(0);
  await theme.scrollIntoViewIfNeeded();
  await expect(theme).toBeInViewport({ ratio: 1 });
});
