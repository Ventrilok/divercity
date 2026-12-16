import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { viewAt, viewLink } from "./pointer";
import { MEASURE } from "./spots";
import { chooseView, viewChoice } from "./views";

const BACK_TO_MAP = { name: fr.screens.backToMap };

// Set before a click, gone after a reload: tells a change of screen from a new page.
async function markPage(page: Page) {
  await page.evaluate(() => Reflect.set(window, "samePage", true));
}

async function isSamePage(page: Page): Promise<boolean> {
  return page.evaluate(() => Reflect.get(window, "samePage") === true);
}

test("opens a screen from its own address", async ({ page }) => {
  await page.goto("/contact");
  const title = page.getByRole("heading", { level: 2, name: "Contact" });
  await expect(title).toBeFocused();
  await expect(page).toHaveTitle("Contact · DiverCity");
});

test("leads from an unknown address back to the map, without reloading", async ({ page }) => {
  await page.goto("/nulle-part");
  await expect(page.getByRole("heading", { name: fr.screens.notFound.title })).toBeFocused();
  await markPage(page);
  await page.getByRole("link", BACK_TO_MAP).click();
  await expect(page).toHaveURL(/\/boudry-plage(\?|$)/);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect(page).toHaveTitle("Carte des lacs · DiverCity");
  expect(await isSamePage(page)).toBe(true);
  // The link left with its page: the keyboard lands on the map's title.
  await expect(page.getByRole("heading", { level: 2, name: fr.map.title })).toBeFocused();
});

test("keeps the address and the history when the map's own link is followed on the map", async ({
  page,
}) => {
  await page.goto(viewLink(viewAt(MEASURE.centre, 17)));
  await expect(page).toHaveURL(/zoom=17\.0$/);
  const mapAddress = page.url();
  const steps = await page.evaluate(() => history.length);
  await page.getByRole("link", { name: fr.appName, exact: true }).click();
  await expect(page).toHaveURL(mapAddress);
  expect(await page.evaluate(() => history.length)).toBe(steps);
});

test("opens the map from /index.html", async ({ page }) => {
  await page.goto("/index.html");
  await expect(page).toHaveURL(/\/boudry-plage$/);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
});

test("follows the back and forward buttons, back to the last map view", async ({ page }) => {
  await page.goto(viewLink(viewAt(MEASURE.centre, 17), "aerial"));
  await expect(page).toHaveURL(/zoom=17\.0&view=aerial$/);
  const mapAddress = page.url();
  await page.goto("/a-propos");
  await page.getByRole("link", { name: fr.appName, exact: true }).click();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: fr.about.title })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(mapAddress);
  await page.goForward();
  await expect(page.getByRole("heading", { name: fr.about.title })).toBeVisible();
  await page.goForward();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
});

test("keeps the map view while another screen is open", async ({ page }) => {
  await page.goto("/contact");
  await page.getByRole("link", { name: fr.contact.pin.link }).click();
  await chooseView(page, fr.views.bathymetry);
  await expect(page).toHaveURL(/view=bathymetry$/);
  const mapAddress = page.url();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Contact" })).toBeVisible();
  await page.goForward();
  await expect(viewChoice(page, fr.views.bathymetry)).toBeChecked();
  await expect(page).toHaveURL(mapAddress);
});
