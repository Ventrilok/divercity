import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { wgs84ToLv95 } from "../src/lib/coords";
import { boundsFromEwkb } from "../src/lib/ewkb";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { chosenPinOf } from "./panel";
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

async function serveLakes(page: Page) {
  const tiles_url = "/tiles/neuchatel";
  const json = [
    { id: "lacleman", name: "Léman", tiles_url, bounds: LEMAN },
    { id: "rotsee", name: "Rotsee", tiles_url, bounds: ROTSEE },
    { id: "illisible", name: "Lac illisible", tiles_url, bounds: null },
  ];
  await page.route(/\/rest\/v1\/lakes\?/, (route) => route.fulfill({ json }));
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

/** Types in the field, behind the magnifying glass on a phone. */
async function search(page: Page, query: string) {
  if ((page.viewportSize()?.width ?? 0) < 768)
    await page.getByRole("button", { name: fr.search.label }).click();
  await fieldOf(page).fill(query);
}

/** Whether the map shows the whole extent, which fills at least half of its width or height. */
async function fits(page: Page, extent: string): Promise<boolean> {
  const bounds = boundsFromEwkb(extent);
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
  // The sheet takes the keyboard a frame after it opens: typing before that would close the list.
  await expect(chosenPinOf(page).getByRole("heading", { level: 3, name: pin })).toBeFocused();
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
  await expect(chosenPinOf(page)).toBeVisible();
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
