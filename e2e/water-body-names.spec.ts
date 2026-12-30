import type { Page } from "@playwright/test";
import { de } from "../src/i18n/de";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf, type Size } from "./divers";
import { expect, test } from "./fixtures";
import { optionsOf } from "./pick-list";
import { openLanguages } from "./menu";
import { showWholeSheet, sheetOf } from "./panel";
import { viewAt, viewLink } from "./pointer";
import { expectSupabaseRunning } from "./supabase";

// Off every lake, 5 km east of site-details.spec.ts: far from every other test's.
const RIVER_AT = {
  phone: { e: 2_610_000, n: 1_184_000 },
  tablet: { e: 2_610_000, n: 1_187_000 },
  desktop: { e: 2_610_000, n: 1_190_000 },
} satisfies Record<Size, Lv95>;
const LAKE_NORTH_M = 1_500;

// No water body has a German name in the database yet, nor is there a river: both are added to the browser's lists, and
// the site whose name starts with « Rivière » is put on the river.
async function serveNames(page: Page, stamp: string) {
  await page.route(/\/rest\/v1\/lakes\?/, async (route) => {
    const response = await route.fetch();
    const read = (await response.json()) as { id: string }[];
    const neuchatel = read.find(({ id }) => id === "neuchatel");
    const json = [
      { ...neuchatel, name_de: "Neuenburgersee", name_en: null },
      {
        id: "sarine",
        name: "La Sarine",
        name_de: "Saane",
        name_en: null,
        kind: "river",
        tiles_url: null,
        bounds: null,
      },
    ];
    await route.fulfill({ json });
  });
  await page.route(/\/rest\/v1\/sites\?/, async (route) => {
    const response = await route.fetch();
    const read = (await response.json()) as { name: string }[];
    const json = read.map((site) =>
      site.name === `Rivière ${stamp}` ? { ...site, lake_id: "sarine" } : site,
    );
    await route.fulfill({ json });
  });
}

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("finds a water body by any of its names, and shows the one of the chosen language", async ({
  browser,
  page,
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = `${size} ${Date.now()}`;
  const river = RIVER_AT[size];
  const lake = { e: river.e, n: river.n + LAKE_NORTH_M };
  const diver = await openAsDiver(browser, testInfo, "f");
  await diver.close();
  const riverSite = await testSites.create(diver.token, { name: `Rivière ${stamp}`, at: river });
  const lakeSite = await testSites.create(diver.token, {
    name: `Lac ${stamp}`,
    at: lake,
    lakeId: "neuchatel",
  });
  // The pins page only offers the water bodies that hold a pin.
  const pin = { type: "wreck" } as const;
  const { token } = diver;
  await testPins.create(token, { ...pin, name: `A ${stamp}`, at: river, siteId: riverSite });
  await testPins.create(token, { ...pin, name: `B ${stamp}`, at: lake, siteId: lakeSite });
  await serveNames(page, stamp);
  await page.goto("/map/pins");

  const field = page.getByRole("combobox", { name: fr.search.label });
  const results = page.locator(".search").getByRole("option");
  const kindAndSites = `${fr.sites.lakeKind.river} · ${fr.sites.siteCount(1)}`;
  await field.fill("neuenb");
  await expect(results.first()).toHaveText("Lac de NeuchâtelNeuenburgersee");
  await field.fill("saan");
  await expect(results.first()).toHaveText(`La SarineSaane · ${kindAndSites}`);
  await field.fill("sarine");
  await expect(results.first()).toHaveText(`La Sarine${kindAndSites}`);
  await field.press("Escape");

  // Without a reload, the names change and the list is sorted again.
  const lakeList = (label: string) => page.getByRole("combobox", { name: label });
  const both = /^(La Sarine|Lac de Neuchâtel|Neuenburgersee|Saane)$/;
  const offered = (label: string) => optionsOf(lakeList(label)).filter({ hasText: both });
  await lakeList(fr.pinsPage.lake).click();
  await expect(offered(fr.pinsPage.lake)).toHaveText(["La Sarine", "Lac de Neuchâtel"]);
  // Found by its other name too.
  await lakeList(fr.pinsPage.lake).fill("saan");
  await expect(offered(fr.pinsPage.lake)).toHaveText(["La Sarine"]);
  await lakeList(fr.pinsPage.lake).press("Escape");
  await openLanguages(page);
  await page.getByRole("button", { name: "Deutsch" }).click();
  // On a phone the menu stays open over the page.
  await page.keyboard.press("Escape");
  await lakeList(de.pinsPage.lake).click();
  await expect(offered(de.pinsPage.lake)).toHaveText(["Neuenburgersee", "Saane"]);

  await page.goto(`${viewLink(viewAt(river, 16))}&site=${riverSite}`);
  await showWholeSheet(page, `Rivière ${stamp}`);
  await expect(sheetOf(page).locator(".pin-type")).toHaveText(`${de.sites.kind}, Saane`);
  await page.getByRole("combobox", { name: de.search.label }).fill("neuchat");
  await expect(results.first()).toHaveText("NeuenburgerseeLac de Neuchâtel");
});
