import type { Browser, Page, TestInfo } from "@playwright/test";
import { de } from "../src/i18n/de";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test, type TestSites } from "./fixtures";
import { expectNothingCutOff, sheetOf, showWholeSheet } from "./panel";
import { placeRow, servePlaces } from "./places";
import { viewAt, viewLink } from "./pointer";
import { expectSupabaseRunning } from "./supabase";

// In the canton of Bern, away from the other tests' sites.
const SITE_AT = {
  phone: { e: 2_611_000, n: 1_184_000 },
  tablet: { e: 2_611_000, n: 1_187_000 },
  desktop: { e: 2_611_000, n: 1_190_000 },
};
const words = fr.sites.places;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

async function createSite(browser: Browser, testInfo: TestInfo, testSites: TestSites, east = 0) {
  const size = sizeOf(testInfo);
  const { e, n } = SITE_AT[size];
  const at = { e: e + east, n };
  const name = `Lieux ${east} ${size} ${Date.now()}`;
  const owner = await openAsDiver(browser, testInfo, "e");
  await owner.close();
  const id = await testSites.create(owner.token, { name, at });
  return { id, name, address: `${viewLink(viewAt(at, 16))}&site=${id}` };
}

const placeLinks = (page: Page) => sheetOf(page).locator(".site-place");
const callsIn = (page: Page) => sheetOf(page).locator('a[href^="tel:"]');

test("shows the numbers while the places load or fail, then the defibrillator once read again", async ({
  browser,
  page,
  testSites,
}, testInfo) => {
  const { name, address } = await createSite(browser, testInfo, testSites);
  await servePlaces(page, () => null);
  await page.goto(address);
  await showWholeSheet(page, name);
  await expect(callsIn(page)).toHaveCount(2);
  await expect(sheetOf(page).getByText(words.unread)).toBeVisible({ timeout: 15_000 });
  await expect(callsIn(page)).toHaveCount(2);

  await page.unrouteAll();
  const location = "Réception de l'hôtel\nà gauche";
  await servePlaces(page, () => [placeRow("defibrillator", { name: location })]);
  await sheetOf(page).getByRole("button", { name: fr.pins.retry }).press("Enter");
  const link = sheetOf(page).getByRole("link", { name: words.kinds.defibrillator });
  await expect(link).toHaveAccessibleName(
    `${words.kinds.defibrillator} 150 m Réception de l'hôtel à gauche ${words.hours.unknown} ${fr.sites.directions}`,
  );
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("href", /google\.com\/maps\/dir\/.*46\.95000,6\.87000$/);
  await expect(sheetOf(page).getByText(words.unread)).toHaveCount(0);
  await expect(sheetOf(page).locator(".site-places-source")).toHaveText(
    `${words.source} OpenStreetMap, décembre 2026.`,
  );
});

test("drops the places of a site left before they arrive", async ({
  browser,
  page,
  testSites,
}, testInfo) => {
  const first = await createSite(browser, testInfo, testSites);
  const second = await createSite(browser, testInfo, testSites, 150);
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await servePlaces(page, async (site) => {
    if (site === first.id) await held;
    const name = site === first.id ? "Premier" : "Second";
    return [placeRow("defibrillator", { name })];
  });
  await page.goto(first.address);
  await showWholeSheet(page, first.name);
  const marker = page.locator(".map-area").getByRole("button", { name: second.name, exact: true });
  await marker.press("Enter");
  await showWholeSheet(page, second.name);
  await expect(placeLinks(page)).toContainText("Second");
  const late = page.waitForResponse(/nearest_places/);
  release();
  await late;
  await expect(placeLinks(page)).toContainText("Second");
  await expect(sheetOf(page).getByText("Premier")).toHaveCount(0);
});

test("shows parking, the stop and the toilets under « Y aller », in German on a small phone", async ({
  browser,
  page,
  testSites,
}, testInfo) => {
  const { name, address } = await createSite(browser, testInfo, testSites);
  await servePlaces(page, () => [
    placeRow("defibrillator", { opening_hours: "24/7" }),
    placeRow("toilets", { opening_hours: "Mo-Fr 08:00-18:00; Sa,Su,PH 10:00-17:00" }),
    placeRow("stop", { name: "Donaudampfschifffahrtsgesellschaftshaltestelle, Schiffländte" }),
    placeRow("parking"),
  ]);
  await page.addInitScript(() => localStorage.setItem("divercity.language", "de"));
  if (sizeOf(testInfo) === "phone") await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(address);
  await showWholeSheet(page, name);
  const { kinds, hours } = de.sites.places;
  await expect(placeLinks(page).locator(".site-place-kind")).toHaveText([
    kinds.parking,
    kinds.stop,
    kinds.toilets,
    kinds.defibrillator,
  ]);
  await expect(placeLinks(page).last()).toContainText(hours.always);
  await expect(placeLinks(page).nth(2)).toContainText("Mo-Fr 08:00-18:00; Sa, So, Feiertage 10:00");
  // One source for all of them, with a link to its licence.
  await expect(sheetOf(page).locator(".site-places-source")).toHaveCount(1);
  await expect(
    sheetOf(page).getByRole("link", { name: "OpenStreetMap", exact: true }),
  ).toHaveAttribute("href", "https://www.openstreetmap.org/copyright");
  await placeLinks(page).first().focus();
  await page.keyboard.press("Tab");
  await expect(placeLinks(page).nth(1)).toBeFocused();
  await expectNothingCutOff(page);
});
