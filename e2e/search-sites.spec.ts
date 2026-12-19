import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { SITE_RADIUS_M } from "../src/lib/nearest-sites";
import { NEAR_FROM_ZOOM } from "../src/map/site";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { chooseAdd, stillCentre } from "./placement";
import { mapBox, screenPositionInView, viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { removeSiteAs } from "./sites-api";
import { expectSupabaseRunning } from "./supabase";

// Open water in the west of the lake of Neuchâtel, more than 2 km from every other test's pins, touches and sites.
const LAKE_SITES = {
  phone: { e: 2_552_200, n: 1_191_500 },
  tablet: { e: 2_549_800, n: 1_189_500 },
  desktop: { e: 2_545_500, n: 1_186_500 },
} satisfies Record<string, Lv95>;
// Off every lake, 20 km east of Boudry, 3 km and more south of the sites of site-counts.spec.ts.
const LAND_SITES = {
  phone: { e: 2_580_000, n: 1_175_000 },
  tablet: { e: 2_580_000, n: 1_178_000 },
  desktop: { e: 2_580_000, n: 1_181_000 },
} satisfies Record<string, Lv95>;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const resultsOf = (page: Page) => page.locator(".search").getByRole("option");
const messageOf = (page: Page, text: string) =>
  page.getByRole("banner").getByRole("status").filter({ hasText: text });
const sheetTitle = (page: Page, name: string) =>
  page.locator(".site-sheet, .site-summary").getByRole("heading", { level: 3, name, exact: true });

/** Types in the field, behind the magnifying glass on a phone. */
async function search(page: Page, query: string) {
  const field = page.getByRole("combobox", { name: fr.search.label });
  if (!(await field.isVisible())) {
    await page.getByRole("button", { name: fr.search.label }).click();
  }
  await field.fill(query);
}

/** The entry sits in the middle of the map's width, and the points 1 km from it lie in the room the cards leave. */
async function expectKmAround(page: Page, entry: Lv95) {
  // The address takes the new view once the map stops.
  await expect(() => kmAround(page, entry)).toPass({ timeout: 15_000 });
}

async function kmAround(page: Page, entry: Lv95) {
  const params = new URL(page.url()).searchParams;
  const zoom = Number(params.get("zoom"));
  const centre = { lat: Number(params.get("lat")), lon: Number(params.get("lon")) };
  const map = await mapBox(page);
  // Only a phone shows the short card at the foot of the map.
  const summary = page.locator(".site-summary");
  const foot = (await summary.isVisible()) ? await summary.boundingBox() : null;
  const at = (e: number, n: number) =>
    screenPositionInView({ e: entry.e + e, n: entry.n + n }, map, { centre, zoom });
  expect(zoom).toBeGreaterThanOrEqual(NEAR_FROM_ZOOM);
  expect(Math.abs(at(0, 0).x - (map.x + map.width / 2))).toBeLessThan(2);
  expect(at(-SITE_RADIUS_M, 0).x).toBeGreaterThanOrEqual(map.x);
  expect(at(SITE_RADIUS_M, 0).x).toBeLessThanOrEqual(map.x + map.width);
  expect(at(0, SITE_RADIUS_M).y).toBeGreaterThanOrEqual(map.y);
  expect(at(0, -SITE_RADIUS_M).y).toBeLessThanOrEqual(foot?.y ?? map.y + map.height);
}

test("finds a site before the pins, with its lake, and shows the 1 km around its entry", async ({
  browser,
  page,
  request,
  // Before the pins, so the sites are removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = `${size} ${Date.now()}`;
  const inLake = `Zone cherchée ${stamp}`;
  const onLand = `Vers zone cherchée ${stamp}`;
  const pin = `Zone cherchée épingle ${stamp}`;
  const diver = await openAsDiver(browser, testInfo, "e");
  await diver.close();
  const { token } = diver;
  const siteId = await testSites.create(token, { name: inLake, at: LAKE_SITES[size] });
  const landId = await testSites.create(token, { name: onLand, at: LAND_SITES[size] });
  await testPins.create(token, { name: pin, type: "wreck", at: LAKE_SITES[size], siteId });

  // From another page, then from a map zoomed out and one zoomed in: the same view of the site each time.
  const views = [9, 18].map((zoom) => viewLink(viewAt(LAKE_SITES[size], zoom)));
  const zooms = new Set<string | null>();
  for (const path of ["/contact", ...views]) {
    await page.goto(path);
    await search(page, "zone cherchee");
    const mine = resultsOf(page).filter({ hasText: stamp });
    await expect(mine).toHaveText([`${inLake}Lac de Neuchâtel`, onLand, new RegExp(`^${pin}`)]);
    await mine.first().click();
    await expect(sheetTitle(page, inLake)).toBeFocused();
    await expectKmAround(page, LAKE_SITES[size]);
    zooms.add(new URL(page.url()).searchParams.get("zoom"));
  }
  expect(zooms.size).toBe(1);

  await search(page, onLand);
  await resultsOf(page).click();
  await expect(sheetTitle(page, onLand)).toBeFocused();
  await expect(sheetTitle(page, inLake)).toHaveCount(0);
  await expectKmAround(page, LAND_SITES[size]);

  await removeSiteAs(request, token, landId);
  await page.reload();
  // The other site shows the sites are read: the deleted one is not merely late.
  await search(page, inLake);
  await expect(resultsOf(page)).toHaveCount(1);
  await search(page, onLand);
  await expect(messageOf(page, fr.search.none)).toBeVisible();
});

test("finds a site while the pins load, and once they cannot be read", async ({
  browser,
  page,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Sans épingles ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "e");
  await diver.close();
  await testSites.create(diver.token, { name, at: LAND_SITES[size] });
  let fail = () => {};
  const held = new Promise<void>((resolve) => (fail = resolve));
  await page.route(/\/rest\/v1\/pins\?/, async (route) => {
    await held;
    await route.abort();
  });
  await page.goto("/map");
  await search(page, name);
  await expect(resultsOf(page)).toHaveCount(1);
  await expect(messageOf(page, fr.search.loading)).toHaveCount(0);
  fail();
  await search(page, "zzzz");
  await expect(messageOf(page, fr.pins.loadFailed)).toBeVisible({ timeout: 20_000 });
  await search(page, name);
  await expect(resultsOf(page)).toHaveCount(1);
  await expect(messageOf(page, fr.pins.loadFailed)).toHaveCount(0);
});

test("opens no site while a pin's or a site's form is open", async ({
  browser,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Site plus tard ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testSites.create(diver.token, { name, at: LAND_SITES[size] });
    for (const [choice, form] of [
      [fr.add.pin, ".pin-editor"],
      [fr.add.site, ".site-form"],
    ] as const) {
      await page.goto("/map");
      await expectReadyAsDiver(page);
      await chooseAdd(page, choice);
      await expect(page.locator(form)).toBeVisible();
      const centre = await stillCentre(page);
      await search(page, name);
      await resultsOf(page).click();
      await expect(messageOf(page, fr.pins.finishEditing)).toBeVisible();
      await expect(page.locator(form)).toBeVisible();
      await expect(sheetTitle(page, name)).toHaveCount(0);
      expect(await stillCentre(page)).toEqual(centre);
    }
  } finally {
    await diver.close();
  }
});
