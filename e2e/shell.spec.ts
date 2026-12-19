import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { themeSelectOf } from "./menu";
import { viewAt, viewLink } from "./pointer";
import { MEASURE } from "./spots";
import { chooseView } from "./views";

const styleOf = (
  page: Page,
  selector: string,
  property: "borderTopLeftRadius" | "backgroundColor",
) => page.locator(selector).evaluate((element, name) => getComputedStyle(element)[name], property);

test("links to Contact and À propos from 768 px, marking the page shown", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 });
  await page.goto("/map");
  const nav = menuOf(page);
  await nav.getByRole("link", { name: "Contact" }).click();
  await expect(page.getByRole("heading", { name: "Contact" })).toBeFocused();
  await expect(nav.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "À propos" })).not.toHaveAttribute("aria-current");
  await nav.getByRole("link", { name: "À propos" }).click();
  await expect(nav.getByRole("link", { name: "À propos" })).toHaveAttribute("aria-current", "page");
});

test("lays the map on the grey page as a rounded surface, at every size", async ({ page }) => {
  await page.goto("/map");
  for (const width of [768, 767]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await styleOf(page, ".map-area", "borderTopLeftRadius")).toBe("20px");
    expect(await styleOf(page, ".app", "backgroundColor")).toBe("rgb(236, 238, 240)");
  }
});

const menuOf = (page: Page) => page.getByRole("navigation", { name: fr.menu.label });
const widthOf = async (page: Page) => (await menuOf(page).boundingBox())?.width;

const expandOf = (page: Page) => menuOf(page).getByRole("button", { name: fr.menu.expand });
const collapseOf = (page: Page) => menuOf(page).getByRole("button", { name: fr.menu.collapse });

test("opens the menu wide from 1200 px, until the diver chooses", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("/map");
  await expect.poll(() => widthOf(page)).toBe(248);
  await collapseOf(page).click();
  await expect.poll(() => widthOf(page)).toBe(76);
  await page.reload();
  await expect(expandOf(page)).toBeVisible();
  await expandOf(page).click();
  await page.reload();
  await expect(collapseOf(page)).toBeVisible();
  await page.setViewportSize({ width: 1199, height: 800 });
  await expect.poll(() => widthOf(page)).toBe(76);
  await page.setViewportSize({ width: 767, height: 800 });
  await expect(page.locator(".side-menu")).toBeHidden();
});

test("leads to the pins screen and back from the menu, marking the screen shown", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/map");
  const pins = menuOf(page).getByRole("link", { name: new RegExp(`^${fr.screens.titles.pins}`) });
  await expect(pins).toHaveAccessibleName(/^Épingles \d+$/);
  await pins.click();
  await expect(page.getByRole("heading", { name: fr.screens.titles.pins })).toBeFocused();
  await expect(pins).toHaveAttribute("aria-current", "page");
  await menuOf(page).getByRole("link", { name: fr.menu.map }).click();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
});

test("keeps the menu on every page, beside it from 768 px and in tabs below", async ({ page }) => {
  for (const address of [
    "/about",
    "/contact",
    "/privacy",
    "/terms",
    "/nulle-part",
    "/sign-in",
    "/sign-up",
    "/forgot-password",
  ]) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(address);
    await expect(page.locator(".side-menu"), address).toBeVisible();
    await expect(page.locator(".tab-bar"), address).toBeHidden();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator(".tab-bar"), address).toBeVisible();
    await expect(page.locator(".side-menu"), address).toBeHidden();
  }
});

test("never marks « Comment contribuer » as the page shown", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/about");
  const how = menuOf(page).getByRole("link", { name: fr.menu.howToContribute });
  await expect(how).toBeVisible();
  await expect(how).not.toHaveAttribute("aria-current");
});

test("opens the map where it was left from another page's menu", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(viewLink(viewAt(MEASURE.centre, 17)));
  // The address takes the view only once the map has reported it.
  await chooseView(page, fr.views.aerial);
  await expect(page).toHaveURL(/zoom=17\.0&view=aerial$/);
  const mapAddress = page.url();
  await menuOf(page).getByRole("link", { name: fr.menu.howToContribute }).click();
  await expect(page.getByRole("heading", { name: fr.about.how.title })).toBeFocused();
  await menuOf(page).getByRole("link", { name: fr.menu.map }).click();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect(page).toHaveURL(mapAddress);
});

test("keeps the menu in place while a long page scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/terms");
  const before = await menuOf(page).boundingBox();
  const scrolled = await page.getByRole("main").evaluate((main) => {
    main.scrollTo(0, main.scrollHeight);
    return main.scrollTop;
  });
  expect(scrolled).toBeGreaterThan(0);
  expect(await menuOf(page).boundingBox()).toEqual(before);
});

test("keeps the pages and the theme in the ☰ menu below 768 px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/map");
  await expect(themeSelectOf(page)).toBeHidden();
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
  await page.goto("/map");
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
  await expect(page).toHaveURL(/\/sign-in\?return=%2Fprofile$/);
  await expect(page.getByRole("heading", { name: fr.auth.title })).toBeFocused();
  await page.setViewportSize({ width: 768, height: 844 });
  await expect(page.locator(".tab-bar")).toBeHidden();
});

test("never covers the field being typed in with the tabs", async ({ page }) => {
  // What a phone's on-screen keyboard leaves of the screen.
  await page.setViewportSize({ width: 390, height: 400 });
  await page.goto("/sign-up");
  const tabs = await page.locator(".tab-bar").boundingBox();
  if (!tabs) throw new Error("The tabs are not displayed");
  const { displayName, email, password, passwordAgain } = fr.signUp;
  for (const label of [displayName, email, password, passwordAgain]) {
    const field = page.getByLabel(label, { exact: true });
    await field.focus();
    await expect(field).toBeInViewport({ ratio: 1 });
    const box = await field.boundingBox();
    expect((box?.y ?? Infinity) + (box?.height ?? 0), label).toBeLessThanOrEqual(tabs.y);
  }
});
