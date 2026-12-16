import type { Download, Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf, type Size } from "./divers";
import { expect, test } from "./fixtures";
import { cardLiftPx } from "../src/map/card-lift";
import { cardOnMap } from "./panel";
import { placementForm, settledPosition } from "./placement";
import { mapBox, viewAt, viewLink } from "./pointer";
import { MEASURE, STACK, TEST_SITE } from "./spots";
import { expectSupabaseRunning } from "./supabase";

// ignoreBOM keeps the byte-order mark in the text.
async function readDownload(download: Download): Promise<string> {
  const decoder = new TextDecoder("utf-8", { ignoreBOM: true });
  let text = "";
  for await (const chunk of await download.createReadStream()) {
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const rowsWith = (page: Page, stamp: string) =>
  page.locator(".pins-table tbody tr").filter({ hasText: stamp });

test("lists the site's pins in a table, filtered by type", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const stamp = `Page ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    await testPins.create(diver.token, {
      name: `Épave ${stamp}`,
      type: "wreck",
      at: STACK,
      depthM: 18.5,
      depthSource: "measured",
    });
    await page.goto("/boudry-plage/epingles");
    await expect(page.getByRole("heading", { name: fr.screens.titles.pins })).toBeFocused();
    await expect(page.getByText(`${fr.map.title} · `)).toBeVisible();
    const row = rowsWith(page, stamp);
    await expect(row).toContainText(fr.pinTypes.wreck);
    await expect(row).toContainText("18,5 m");
    await expect(row).toContainText(fr.pinsPage.source.measured);
    await expect(row).toContainText(fr.pinsPage.by(`b-${sizeOf(testInfo)}`));

    await page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) }).click();
    await page.getByRole("checkbox", { name: fr.pinTypes.wreck }).uncheck();
    await expect(row).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("sorts the pins by last change, name or depth", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const stamp = `Tri ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    const at = STACK;
    await testPins.create(diver.token, {
      name: `B ${stamp}`,
      type: "wreck",
      at,
      depthM: 6,
      depthSource: "measured",
    });
    await testPins.create(diver.token, {
      name: `A ${stamp}`,
      type: "wreck",
      at,
      depthM: 30,
      depthSource: "measured",
    });
    await page.goto("/boudry-plage/epingles");
    const names = rowsWith(page, stamp).locator("strong");
    await expect(names).toHaveText([`A ${stamp}`, `B ${stamp}`]);
    const sort = page.getByLabel(fr.pinsPage.sort);
    await sort.selectOption({ label: fr.pinsPage.orders.depth });
    await expect(names).toHaveText([`B ${stamp}`, `A ${stamp}`]);
    await sort.selectOption({ label: fr.pinsPage.orders.name });
    await expect(names).toHaveText([`A ${stamp}`, `B ${stamp}`]);
  } finally {
    await diver.close();
  }
});

test("opens a pin on the map from its line", async ({ browser, page, testPins }, testInfo) => {
  const name = `Voir ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    const id = await testPins.create(diver.token, { name, type: "wreck", at: STACK });
    await page.goto("/boudry-plage/epingles");
    await page.getByRole("link", { name: fr.pinsPage.seeOnMapNamed(name) }).click();
    await expect(page).toHaveURL(new RegExp(`/boudry-plage\\?.*pin=${id}`));
    await expect(page.getByRole("heading", { level: 3, name })).toBeVisible();
    const marker = page.locator(".map-area").getByRole("button", { name: `${name}, Épave` });
    await expect(marker).toHaveAttribute("data-selected", "true");
  } finally {
    await diver.close();
  }
});

test("centres the map on the pin it opens, from wherever the map was left", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Centre ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    await testPins.create(diver.token, { name, type: "wreck", at: STACK });
    await page.goto(viewLink(viewAt(MEASURE.centre, 18)));
    await expect(page).toHaveURL(/zoom=18\.0$/);
    // The pins page opens by a link of the site, so the map is left where it was.
    await page.evaluate(() => {
      history.pushState(null, "", "/boudry-plage/epingles");
      dispatchEvent(new PopStateEvent("popstate"));
    });
    await page.getByRole("link", { name: fr.pinsPage.seeOnMapNamed(name), exact: true }).click();
    const marker = page
      .locator(".map-area")
      .getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
    await expect
      .poll(async () => {
        const box = await marker.boundingBox();
        const map = await mapBox(page);
        if (!box) return Number.POSITIVE_INFINITY;
        // The tip sits in the middle of the map, lifted when the pin's card hangs under it.
        const lift = cardOnMap(size) ? cardLiftPx(map.height) : 0;
        return Math.max(
          Math.abs(box.x + box.width / 2 - (map.x + map.width / 2)),
          Math.abs(box.y + box.height - (map.y + map.height / 2 - lift)),
        );
      })
      .toBeLessThanOrEqual(2);
  } finally {
    await diver.close();
  }
});

test("starts a new pin on the map from the page", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/boudry-plage/epingles");
    await page.getByRole("button", { name: fr.pins.add }).click();
    await expect(page).toHaveURL(/\/boudry-plage(\?|$)/);
    // The form reads the place under the fixed pin even though the map opened with the form.
    await placementForm(page);
    await settledPosition(page);
  } finally {
    await diver.close();
  }
});

test("counts the pins only once they are read", async ({ page }) => {
  const pinsRequests = /\/rest\/v1\/pins\?/;
  await page.route(pinsRequests, (route) => route.abort());
  await page.goto("/boudry-plage/epingles");
  // The Supabase client retries a failed read a few times with growing pauses before it gives up.
  await expect(page.getByText(fr.pins.loadFailed)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".pins-page-summary")).toHaveCount(0);
  await page.unroute(pinsRequests);
  await page.getByRole("button", { name: fr.pins.retry }).click();
  await expect(page.locator(".pins-page-summary")).toContainText(fr.map.title);
});

test("offers no new pin to a visitor", async ({ page }) => {
  await page.goto("/boudry-plage/epingles");
  await expect(page.getByRole("heading", { name: fr.screens.titles.pins })).toBeVisible();
  await expect(page.getByRole("button", { name: fr.pins.add })).toHaveCount(0);
});

// Open water south-east of Boudry, one entry point per screen size as the sizes run at the same time.
const OTHER_SITES = {
  phone: { e: 2_559_000, n: 1_194_000 },
  tablet: { e: 2_560_000, n: 1_194_000 },
  desktop: { e: 2_561_000, n: 1_194_000 },
} satisfies Record<Size, Lv95>;

// The site is listed first so it is removed after its pins.
test("narrows the pins and the export to the chosen site", async ({
  browser,
  page,
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = `Lieu ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    const hereSite = `Sur place ${stamp}`;
    const hereId = await testSites.create(diver.token, { name: hereSite, at: TEST_SITE });
    const otherSite = `Autre ${stamp}`;
    const siteId = await testSites.create(diver.token, { name: otherSite, at: OTHER_SITES[size] });
    await testPins.create(diver.token, {
      name: `Ici ${stamp}`,
      type: "wreck",
      at: STACK,
      siteId: hereId,
    });
    await testPins.create(diver.token, {
      name: `Là ${stamp}`,
      type: "wreck",
      at: OTHER_SITES[size],
      siteId,
    });
    await page.goto("/boudry-plage/epingles");
    const here = rowsWith(page, `Ici ${stamp}`);
    const there = rowsWith(page, `Là ${stamp}`);
    await expect(here).toHaveCount(1);
    await expect(there).toHaveCount(1);

    // The lakes come first; the site list holds every site until a lake is chosen.
    const lake = page.locator("label", { hasText: fr.pinsPage.lake }).locator("select");
    const site = page.locator("label", { hasText: fr.pinsPage.site }).locator("select");
    await expect(lake.locator("option").first()).toHaveText(fr.pinsPage.allLakes);
    await expect(site.locator("option").first()).toHaveText(fr.pinsPage.allSites);

    await site.selectOption({ label: hereSite });
    await expect(there).toHaveCount(0);
    await expect(here).toHaveCount(1);

    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: fr.export.csv }).click();
    const text = await readDownload(await downloading);
    expect(text).toContain(`Ici ${stamp}`);
    expect(text).not.toContain(`Là ${stamp}`);

    // Another lake would hide every pin of this site: choosing a lake brings « Tous les sites » back.
    await lake.selectOption({ index: 1 });
    await expect(site).toHaveValue("");
  } finally {
    await diver.close();
  }
});
