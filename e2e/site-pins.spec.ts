import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { formatDepthM } from "../src/lib/format";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import {
  CLOSE_SHEET,
  chosenSiteOf,
  panelBeside,
  sheetOf,
  showWholeSheet,
  siteCardOf,
} from "./panel";
import { viewAt, viewLink } from "./pointer";
import { expectSupabaseRunning } from "./supabase";

// Open water on Lake Neuchâtel, 1.5 km at least from every other test's pins, sites and forms: a new pin's form offers
// the sites within 1 km.
const SITE_AT = {
  phone: { e: 2_543_000, n: 1_185_000 },
  tablet: { e: 2_563_500, n: 1_202_500 },
  desktop: { e: 2_566_500, n: 1_203_500 },
} satisfies Record<string, Lv95>;
const PINS_SOUTH_M = 100;

const typesButtonOf = (page: Page) =>
  page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) });
// The colour of the chosen site's edge, and the theme's accent, as the browser writes them.
const edgeAndAccent = (page: Page, siteId: string, theme: string) =>
  page.evaluate(
    ([id, name]) => {
      document.documentElement.dataset["theme"] = name;
      const pill = document.querySelector(`[data-site-id="${id}"] .site-marker-pill`);
      if (!pill) throw new Error("No site label on the map");
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.color = "var(--accent)";
      const accent = getComputedStyle(probe).color;
      probe.remove();
      return { edge: getComputedStyle(pill).boxShadow, accent };
    },
    [siteId, theme] as const,
  );

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("marks the chosen site and leads to its pins, every type shown, then back to the map", async ({
  browser,
  page,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = `${size} ${Date.now()}`;
  const name = `Chemin ${stamp}`;
  const at = SITE_AT[size];
  const owner = await openAsDiver(browser, testInfo, "d");
  await owner.close();
  const siteId = await testSites.create(owner.token, { name, at, lakeId: "neuchatel" });
  const south = { e: at.e, n: at.n - PINS_SOUTH_M };
  await testPins.create(owner.token, {
    name: `Épave ${stamp}`,
    type: "wreck",
    at: south,
    depthM: 31.2,
    siteId,
  });
  await testPins.create(owner.token, {
    name: `Danger ${stamp}`,
    type: "hazard",
    at: south,
    siteId,
  });
  await page.goto(viewLink(viewAt(at, 16)));
  // A type hidden on the map: the link counts its pins all the same.
  await typesButtonOf(page).click();
  await page.getByRole("checkbox", { name: fr.pinTypes.hazard }).uncheck();
  await page.keyboard.press("Escape");

  const label = page.locator(`[data-site-id="${siteId}"]`);
  await expect(label).toHaveAttribute("data-selected", "false");
  const before = await label.boundingBox();
  await label.press("Enter");
  await expect(label).toHaveAttribute("data-selected", "true");
  for (const theme of ["light", "dark"]) {
    const { edge, accent } = await edgeAndAccent(page, siteId, theme);
    expect(edge).toContain(accent);
  }
  // The edge adds nothing to the label's size.
  const { width, height } = (await label.boundingBox()) ?? { width: 0, height: 0 };
  expect({ width, height }).toEqual({ width: before?.width, height: before?.height });
  // Below the map, its short card first; beside it, its whole sheet at once.
  if (!panelBeside(size)) {
    const card = siteCardOf(page);
    await expect(card.locator(".pin-summary-depth")).toHaveText(
      `${fr.sites.deepestPin}${fr.sites.pinCount(2)}${formatDepthM(31.2)}`,
    );
    await expect(card.getByRole("link")).toHaveAccessibleName(fr.sites.directions);
  }

  await showWholeSheet(page, name);
  await expect(label).toHaveAttribute("data-selected", "true");
  await page.locator(".pins-panel").getByRole("button", CLOSE_SHEET).click();
  await expect(chosenSiteOf(page)).toHaveCount(0);
  await expect(label).toHaveAttribute("data-selected", "false");

  await label.press("Enter");
  await showWholeSheet(page, name);
  // Anywhere on the tile, not on its number alone.
  await sheetOf(page)
    .locator(".sheet-tile", { hasText: fr.pins.title })
    .click({ position: { x: 20, y: 12 } });
  await expect(page).toHaveURL(new RegExp(`/map/pins\\?site=${siteId}$`));
  const rows = page.locator(".pins-table tbody tr");
  await expect(rows).toHaveCount(2);
  await expect(rows.filter({ hasText: `Danger ${stamp}` })).toHaveCount(1);
  const lake = page.locator("label", { hasText: fr.pinsPage.lake }).locator("select");
  const site = page.locator("label", { hasText: fr.pinsPage.site }).locator("select");
  await expect(lake.locator("option:checked")).toHaveText("Lac de Neuchâtel");
  await expect(site).toHaveValue(siteId);

  // The site let go, its lake stays, then every lake.
  await site.selectOption({ label: fr.pinsPage.allSites });
  await expect(lake.locator("option:checked")).toHaveText("Lac de Neuchâtel");
  await lake.selectOption({ label: fr.pinsPage.allLakes });
  await expect(site).toHaveValue("");
  // Back on the map, the site is still the chosen one, with its short card; the address, opened again, says so too.
  await page.goBack();
  const named = new RegExp(`/map\\?lat=.+&site=${siteId}$`);
  for (const arrive of [() => Promise.resolve(), () => page.reload()]) {
    await arrive();
    await expect(page).toHaveURL(named);
    await expect(label).toHaveAttribute("data-selected", "true");
    await expect(siteCardOf(page)).toContainText(name);
  }
  // A pin chosen on the pins page takes its place.
  await showWholeSheet(page, name);
  await sheetOf(page)
    .getByRole("link", { name: fr.sites.pinCount(2) })
    .click();
  await rows
    .filter({ hasText: `Danger ${stamp}` })
    .getByRole("link")
    .click();
  await expect(page).toHaveURL(/&pin=/);
  await expect(label).toHaveAttribute("data-selected", "false");

  // Opened again, as from a bookmark, the address leads to the same pins.
  await page.goto(`/map/pins?site=${siteId}`);
  await expect(site).toHaveValue(siteId);
  await expect(rows).toHaveCount(2);
});
