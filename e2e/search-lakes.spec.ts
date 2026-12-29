import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Bounds } from "../src/lib/bounds";
import { lv95ToWgs84, wgs84ToLv95, type Lv95 } from "../src/lib/coords";
import { boundsFromEwkb } from "../src/lib/ewkb";
import { boundsAroundAll } from "../src/lib/geodesy";
import { SITE_RADIUS_M } from "../src/lib/nearest-sites";
import { openAsDiver, sizeOf, type Size } from "./divers";
import { expect, test } from "./fixtures";
import { chosenPinOf, focusedName, sheetOf, showWholeSheet } from "./panel";
import { chooseAdd, stillCentre } from "./placement";
import { mapBox, screenPositionInView } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { STACK, TEST_SITE } from "./spots";
import { expectSupabaseRunning } from "./supabase";

// `lakes.bounds` of a long lake and of the smallest, as the API returns them. The migrations only hold Lake Neuchâtel,
// so the database's answer is replaced; both borrow its tiles, the only ones in place everywhere.
const LEMAN =
  "0103000020E610000001000000050000009AC8815A57851840DEDAAFCF32194740890D0D92517D1840A62C41FEA44247404FEB6554ABB81B40DA388BDC79434740CAB1267CC5BB1B404375AB6C061A47409AC8815A57851840DEDAAFCF32194740";
const ROTSEE =
  "0103000020E610000001000000050000009D398FC09C962040576720CB258747401D84A730D5962040854669FB998A474072A469E40EAB20407873E31D908A4740A9B2EED8D3AA2040BCBEDCEE1B8747409D398FC09C962040576720CB25874740";

// Rivers near Fribourg, two sites per screen size as the sizes run at the same time.
const RIVER_SITES = {
  phone: [
    { e: 2_575_000, n: 1_175_000 },
    { e: 2_577_000, n: 1_178_000 },
  ],
  tablet: [
    { e: 2_576_000, n: 1_181_000 },
    { e: 2_578_500, n: 1_184_000 },
  ],
  desktop: [
    { e: 2_580_000, n: 1_187_000 },
    { e: 2_581_500, n: 1_190_000 },
  ],
} satisfies Record<Size, [Lv95, Lv95]>;

async function serveLakes(page: Page) {
  const tiles_url = "/tiles/neuchatel";
  const json = [
    { id: "lacleman", name: "Léman", tiles_url, bounds: LEMAN },
    { id: "rotsee", name: "Rotsee", tiles_url, bounds: ROTSEE },
    { id: "illisible", name: "Lac illisible", tiles_url, bounds: null },
    { id: "sarine", name: "La Sarine", kind: "river", tiles_url: null, bounds: null },
    { id: "vide", name: "Rivière sans site", kind: "river", tiles_url: null, bounds: null },
  ];
  await page.route(/\/rest\/v1\/lakes\?/, (route) => route.fulfill({ json }));
}

// The database does not have that river: the sites are put on it in the browser's list alone.
async function putOnSarine(page: Page, stamp: string) {
  await page.route(/\/rest\/v1\/sites\?/, async (route) => {
    const response = await route.fetch();
    const read = (await response.json()) as { name: string }[];
    const json = read.map((site) =>
      site.name.endsWith(stamp) ? { ...site, lake_id: "sarine" } : site,
    );
    await route.fulfill({ json });
  });
}

test.beforeEach(async ({ page, request }) => {
  await expectSupabaseRunning(request);
  await serveLakes(page);
});

const fieldOf = (page: Page) => page.getByRole("combobox", { name: fr.search.label });
const resultsOf = (page: Page) => page.locator(".search").getByRole("option");
const lakeOf = (page: Page, name: string) =>
  page.locator(".search").getByRole("option", { name, exact: true });
const messageOf = (page: Page, text: string) =>
  page.getByRole("banner").getByRole("status").filter({ hasText: text });

const search = (page: Page, query: string) => fieldOf(page).fill(query);

/** Whether the map shows the whole extent, which fills at least half of its width or height. */
async function fits(page: Page, extent: string | Bounds): Promise<boolean> {
  const bounds = typeof extent === "string" ? boundsFromEwkb(extent) : extent;
  if (!bounds) throw new Error("Unreadable extent");
  const params = new URL(page.url()).searchParams;
  const at = {
    centre: { lat: Number(params.get("lat")), lon: Number(params.get("lon")) },
    zoom: Number(params.get("zoom")),
  };
  const map = await mapBox(page);
  const a = screenPositionInView(wgs84ToLv95({ lat: bounds.north, lon: bounds.west }), map, at);
  const b = screenPositionInView(wgs84ToLv95({ lat: bounds.south, lon: bounds.east }), map, at);
  const inside =
    a.x >= map.x && a.y >= map.y && b.x <= map.x + map.width && b.y <= map.y + map.height;
  return inside && (b.x - a.x >= map.width / 2 || b.y - a.y >= map.height / 2);
}

test("shows a whole lake, first in the list, and closes the open sheet", async ({
  browser,
  page,
  testPins,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  if (size === "phone") await page.setViewportSize({ width: 360, height: 640 });
  const stamp = `${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "e");
  await diver.close();
  const pin = `Léman ${stamp}`;
  await testPins.create(diver.token, { name: pin, type: "wreck", at: STACK });
  const site = `Site du lac ${stamp}`;
  await testSites.create(diver.token, { name: site, at: TEST_SITE });

  // From another page, then over a pin's sheet.
  await page.goto("/contact");
  await search(page, "rots");
  await lakeOf(page, "Rotsee").click();
  await expect.poll(() => fits(page, ROTSEE)).toBe(true);
  await search(page, pin);
  await resultsOf(page).click();
  // The short card takes the keyboard a frame after it opens: typing before that would close the list.
  await expect(focusedName(page)).toHaveText(pin);
  await search(page, "LEMAN");
  await expect(resultsOf(page).filter({ hasText: pin })).toBeVisible();
  await expect(resultsOf(page).first()).toHaveText("Léman");
  await expect(resultsOf(page).first().locator("svg")).toHaveCount(1);
  await fieldOf(page).press("Enter");
  await expect(chosenPinOf(page)).toHaveCount(0);
  await expect.poll(() => fits(page, LEMAN)).toBe(true);
  await expect(page.getByRole("heading", { level: 2, name: fr.map.title })).toBeFocused();

  // Over a site's sheet. The keyboard opens it, as another test's label may cover this one.
  await page.goto("/map");
  await page.locator(".map-area").getByRole("button", { name: site, exact: true }).press("Enter");
  // As above, the card takes the keyboard before the diver can type.
  await expect(focusedName(page)).toHaveText(site);
  await search(page, "rotsee");
  await lakeOf(page, "Rotsee").click();
  await expect(chosenPinOf(page)).toHaveCount(0);
  await expect.poll(() => fits(page, ROTSEE)).toBe(true);
});

test("finds the lakes while the pins load, but one whose extent cannot be read", async ({
  page,
}) => {
  // Never answered: the pins stay loading.
  await page.route(/\/rest\/v1\/pins\?/, () => {});
  await page.goto("/map");
  await search(page, "leman");
  await expect(lakeOf(page, "Léman")).toBeVisible();
  await expect(messageOf(page, fr.search.loading)).toHaveCount(0);
  await fieldOf(page).fill("illisible");
  await expect(messageOf(page, fr.search.loading)).toBeVisible();
  await expect(resultsOf(page)).toHaveCount(0);
});

test("moves nothing while a pin's or a site's form is open", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await serveLakes(page);
    for (const [choice, form] of [
      [fr.add.pin, ".pin-editor"],
      [fr.add.site, ".site-form"],
    ] as const) {
      await page.goto("/map");
      await expectReadyAsDiver(page);
      await chooseAdd(page, choice);
      await expect(page.locator(form)).toBeVisible();
      const centre = await stillCentre(page);
      await search(page, "leman");
      await lakeOf(page, "Léman").click();
      await expect(messageOf(page, fr.pins.finishEditing)).toBeVisible();
      await expect(page.locator(form)).toBeVisible();
      expect(await stillCentre(page)).toEqual(centre);
    }
  } finally {
    await diver.close();
  }
});

test("finds a river by its sites, and says on their sheet that it has no depth map", async ({
  browser,
  page,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = `${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "e");
  await diver.close();
  const [upstream, downstream] = RIVER_SITES[size];
  const site = `Amont ${stamp}`;
  await testSites.create(diver.token, { name: site, at: upstream });
  await testSites.create(diver.token, { name: `Aval ${stamp}`, at: downstream });
  await putOnSarine(page, stamp);
  await page.goto("/map");

  await search(page, "sarine");
  const river = resultsOf(page).filter({ hasText: "La Sarine" });
  await expect(river).toHaveText(`La Sarine${fr.sites.lakeKind.river} · ${fr.sites.siteCount(2)}`);
  await river.click();
  const around = boundsAroundAll([upstream, downstream].map(lv95ToWgs84), SITE_RADIUS_M);
  if (!around) throw new Error("No site to frame");
  await expect.poll(() => fits(page, around)).toBe(true);

  // Without a site either, a water body has nothing to show.
  await search(page, "riviere sans site");
  await expect(resultsOf(page).filter({ hasText: "Rivière sans site" })).toHaveCount(0);

  await search(page, site);
  const found = resultsOf(page).filter({ hasText: site });
  await expect(found).toHaveText(`${site}La Sarine`);
  await found.click();
  await showWholeSheet(page, site);
  await expect(sheetOf(page).locator(".sheet-info-row").first()).toHaveText(
    `La Sarine · ${fr.sites.lakeKind.river} ${fr.sites.noDepthMap}`,
  );
});
