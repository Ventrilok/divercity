import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { NEAR_FROM_ZOOM } from "../src/map/site";
import { openAsDiver, sizeOf, type Size } from "./divers";
import { expect, test, type TestSites } from "./fixtures";
import { chosenSiteOf, CLOSE_SHEET } from "./panel";
import { viewAt, viewLink } from "./pointer";
import { expectSupabaseRunning } from "./supabase";

// Off every lake, 13 km east of Boudry and 8 km at least from every other test's sites. The sizes run at the same
// time: 6 km apart, more than a group's 150 px in the far view (about 3.9 km), they never join.
const GROUP_SITES = {
  phone: { e: 2_570_000, n: 1_172_000 },
  tablet: { e: 2_570_000, n: 1_178_000 },
  desktop: { e: 2_570_000, n: 1_184_000 },
} satisfies Record<Size, Lv95>;
// The two sites, about 77 px apart in the far view: one group; about 154 px in the near one.
const APART_M = 2_000;
// The far view, a step out from the near one.
const FAR_ZOOM = NEAR_FROM_ZOOM - 1;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const labelOf = (page: Page, siteId: string) =>
  page.locator(`.map-area [data-site-id="${siteId}"]`);
const groupOf = (page: Page, siteId: string) =>
  page.locator(`.map-area .site-group[data-site-ids~="${siteId}"]`);

// Two sites side by side: their ids, west first, and the far view centred between them.
async function makePair(testSites: TestSites, token: string, size: Size) {
  const stamp = Date.now();
  const at = GROUP_SITES[size];
  const west = await testSites.create(token, { name: `Voisin ouest ${size} ${stamp}`, at });
  const east = await testSites.create(token, {
    name: `Voisin est ${size} ${stamp}`,
    at: { e: at.e + APART_M, n: at.n },
  });
  const view = viewLink(viewAt({ e: at.e + APART_M / 2, n: at.n }, FAR_ZOOM));
  return { west, east, view };
}

test("merges nearby sites into one label when zoomed out, which zooms in until they come apart", async ({
  browser,
  page,
  // Before the pins, so the sites are removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const owner = await openAsDiver(browser, testInfo, "d");
  await owner.close();
  const { west, east, view } = await makePair(testSites, owner.token, size);
  await testPins.create(owner.token, {
    name: `Épave voisine ${size} ${Date.now()}`,
    type: "wreck",
    at: GROUP_SITES[size],
    siteId: west,
  });
  await page.goto(view);
  const group = groupOf(page, west);
  await expect(group).toHaveAccessibleName(fr.sites.groupLabel(2, 1));
  await expect(group.locator(".site-marker-count")).toHaveText("· 1");
  await expect(groupOf(page, east)).toHaveCount(1);
  for (const id of [west, east]) await expect(labelOf(page, id)).toHaveCount(0);

  // The type filter counts only the pins it shows; with none shown, the group counts its sites alone.
  await page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) }).click();
  const types = page.locator(".type-filter-list");
  const wrecks = types.getByRole("checkbox", { name: fr.pinTypes.wreck });
  await wrecks.uncheck();
  await expect(group).toHaveAccessibleName(fr.sites.groupLabel(2, 0));
  await expect(group.locator(".site-marker-count")).toHaveCount(0);
  await wrecks.check();
  await expect(group).toHaveAccessibleName(fr.sites.groupLabel(2, 1));
  await page.keyboard.press("Escape");
  await expect(types).toBeHidden();

  await group.click();
  for (const id of [west, east]) await expect(labelOf(page, id)).toBeVisible();
  await expect(group).toHaveCount(0);
  const zoom = () => Number(new URL(page.url()).searchParams.get("zoom"));
  await expect.poll(zoom).toBeGreaterThan(FAR_ZOOM);
  expect(zoom()).toBeLessThanOrEqual(NEAR_FROM_ZOOM);
});

test("keeps the open site out of its group, and gives the keyboard to the group once closed", async ({
  browser,
  page,
  testSites,
}, testInfo) => {
  const owner = await openAsDiver(browser, testInfo, "d");
  await owner.close();
  const { west, east, view } = await makePair(testSites, owner.token, sizeOf(testInfo));
  await page.goto(`${view}&site=${west}`);
  await expect(labelOf(page, west)).toHaveAttribute("data-selected", "true");
  await expect(labelOf(page, east)).toBeVisible();
  await expect(groupOf(page, west)).toHaveCount(0);

  await chosenSiteOf(page).getByRole("button", CLOSE_SHEET).click();
  await expect(groupOf(page, west)).toBeFocused();
  await expect(groupOf(page, west)).toHaveAccessibleName(fr.sites.groupLabel(2, 0));
});
