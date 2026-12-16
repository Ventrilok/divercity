import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { NEAR_FROM_ZOOM } from "../src/map/site";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { viewAt, viewLink } from "./pointer";
import { expectSupabaseRunning } from "./supabase";

// Off every lake, 20 km east of Boudry: zoomed out, a label spans about 5 km east of its entry, so these lie far from
// every other test's labels, and 3 km apart, one label's height and more, as the sizes run at the same time.
const COUNT_SITES = {
  phone: { e: 2_580_000, n: 1_184_000 },
  tablet: { e: 2_580_000, n: 1_187_000 },
  desktop: { e: 2_580_000, n: 1_190_000 },
} satisfies Record<string, Lv95>;
// The far view, a step out from the near one.
const FAR_ZOOM = NEAR_FROM_ZOOM - 1;
// The site's pins, north of its entry, out from under its card once it is chosen.
const PINS_NORTH_M = 150;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// « Type », over the map, opens the types to show.
async function openTypes(page: Page) {
  await page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) }).click();
  const types = page.locator(".type-filter-list");
  await expect(types).toBeVisible();
  return types;
}

test("folds a site's pins into its label when zoomed out, and brings them back when the site is chosen", async ({
  browser,
  page,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const name = `Compte ${size} ${stamp}`;
  const at = COUNT_SITES[size];
  const owner = await openAsDiver(browser, testInfo, "b");
  await owner.close();
  const siteId = await testSites.create(owner.token, { name, at });
  const wreck = `Épave comptée ${size} ${stamp}`;
  const pinsAt = { e: at.e, n: at.n + PINS_NORTH_M };
  await testPins.create(owner.token, { name: wreck, type: "wreck", at: pinsAt, siteId });
  await testPins.create(owner.token, {
    name: `Danger compté ${size} ${stamp}`,
    type: "hazard",
    at: { e: pinsAt.e + 100, n: pinsAt.n },
    siteId,
  });
  await page.goto(viewLink(viewAt(at, FAR_ZOOM)));
  const map = page.locator(".map-area");
  const label = map.locator(`[data-site-id="${siteId}"]`);
  await expect(label).toHaveAccessibleName(`${name}, ${fr.sites.pinCount(2)}`);
  await expect(label.locator(".site-marker-count")).toHaveText("· 2");
  await expect(map.locator(".pin-marker")).toHaveCount(0);

  // The type filter counts only the pins it shows; with none shown, the label is the name alone.
  const types = await openTypes(page);
  await types.getByRole("checkbox", { name: fr.pinTypes.hazard }).uncheck();
  await expect(label).toHaveAccessibleName(`${name}, ${fr.sites.pinCount(1)}`);
  await types.getByRole("checkbox", { name: fr.pinTypes.wreck }).uncheck();
  await expect(label).toHaveAccessibleName(name);
  await expect(label.locator(".site-marker-count")).toHaveCount(0);
  await types.getByRole("checkbox", { name: fr.pinTypes.wreck }).check();
  await page.keyboard.press("Escape");
  await expect(types).toBeHidden();

  // Chosen, the site opens its sheet as in the near view, and the map comes close enough to show its pins.
  await label.click();
  await expect(page.getByRole("heading", { level: 3, name })).toBeFocused();
  await expect(page).toHaveURL(new RegExp(`zoom=${NEAR_FROM_ZOOM}\\.0`));
  await expect(map.getByRole("button", { name: `${wreck}, ${fr.pinTypes.wreck}` })).toBeVisible();
  await expect(label).toHaveAccessibleName(name);
});
