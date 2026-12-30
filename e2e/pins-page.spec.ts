import type { Download, Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf, type Size } from "./divers";
import { expect, test, type TestPins } from "./fixtures";
import { optionsOf, pickIn } from "./pick-list";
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
    });
    await page.goto("/map/pins");
    await expect(page.getByRole("heading", { name: fr.screens.titles.pins })).toBeFocused();
    await expect(page.getByText(`${fr.map.title} · `)).toBeVisible();
    const row = rowsWith(page, stamp);
    await expect(row).toContainText(fr.pinTypes.wreck);
    await expect(row).toContainText("19 m");
    await expect(row).toContainText(fr.pinsPage.by(`b-${sizeOf(testInfo)}`));

    await page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) }).click();
    await page.getByRole("checkbox", { name: fr.pinTypes.wreck }).uncheck();
    await expect(row).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

// Presses a column's title; on a phone, its order in the menu, or the button beside it to turn the order round.
async function sortBy(page: Page, size: Size, order: "updated" | "name" | "depth") {
  if (size !== "phone") {
    await page.getByRole("button", { name: fr.pinsPage.columns[order], exact: true }).click();
    return;
  }
  const menu = page.getByLabel(fr.pinsPage.sort);
  if ((await menu.inputValue()) === order) {
    await page.getByRole("button", { name: fr.pinsPage.reverse }).click();
  } else {
    await menu.selectOption(order);
  }
}

// Three pins, made in this order: 6 m, 30 m, then one without a depth.
async function createThree(testPins: TestPins, token: string, stamp: string) {
  const pin = { type: "wreck", at: STACK } as const;
  await testPins.create(token, { ...pin, name: `B ${stamp}`, depthM: 6 });
  await testPins.create(token, { ...pin, name: `A ${stamp}`, depthM: 30 });
  await testPins.create(token, { ...pin, name: `C ${stamp}` });
}

test("sorts the pins by last change, name or depth, both ways", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = `Tri ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "f");
  try {
    await createThree(testPins, diver.token, stamp);
    await page.goto("/map/pins");
    const names = rowsWith(page, stamp).locator("strong");
    const expectOrder = (letters: string) =>
      expect(names).toHaveText([...letters].map((letter) => `${letter} ${stamp}`));
    await expectOrder("CAB");
    await sortBy(page, size, "updated");
    await expectOrder("BAC");
    await sortBy(page, size, "name");
    await expectOrder("ABC");
    await sortBy(page, size, "name");
    await expectOrder("CBA");
    await sortBy(page, size, "depth");
    await expectOrder("BAC");
    await sortBy(page, size, "depth");
    await expectOrder("ABC");
  } finally {
    await diver.close();
  }
});

test("says which way the pins are sorted, and sorts from the keyboard", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const diver = await openAsDiver(browser, testInfo, "f");
  try {
    await testPins.create(diver.token, {
      name: `Sens ${size} ${Date.now()}`,
      type: "wreck",
      at: STACK,
    });
    await page.goto("/map/pins");
    await expect(page.locator(".pins-table")).toBeVisible();
    const menu = page.getByLabel(fr.pinsPage.sort);
    const reverse = page.getByRole("button", { name: fr.pinsPage.reverse });
    const title = page.getByRole("button", { name: fr.pinsPage.columns.depth, exact: true });
    if (size === "phone") {
      await expect(title).toHaveCount(0);
      await expect(menu).toHaveValue("updated");
      await expect(reverse).toHaveAttribute("aria-pressed", "false");
      await reverse.press("Enter");
      await expect(reverse).toHaveAttribute("aria-pressed", "true");
      return;
    }
    await expect(menu).toBeHidden();
    await expect(reverse).toHaveCount(0);
    const sorted = page.locator(".pins-table th[aria-sort]");
    await expect(sorted).toHaveText(new RegExp(fr.pinsPage.columns.updated));
    await expect(sorted).toHaveAttribute("aria-sort", "descending");
    await page.getByRole("button", { name: fr.pinsPage.columns.name, exact: true }).focus();
    await page.keyboard.press("Tab");
    await expect(title).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(sorted).toHaveText(new RegExp(fr.pinsPage.columns.depth));
    await expect(sorted).toHaveAttribute("aria-sort", "ascending");
    await page.keyboard.press("Enter");
    await expect(sorted).toHaveAttribute("aria-sort", "descending");
  } finally {
    await diver.close();
  }
});

test("narrows the pins and the exports to a depth, with the other filters", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const stamp = `Limite ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "f");
  try {
    await createThree(testPins, diver.token, stamp);
    await page.goto("/map/pins");
    const rows = rowsWith(page, stamp);
    await expect(rows).toHaveCount(3);
    const limit = page.getByLabel(fr.pinsPage.depth);
    await limit.fill("20");
    await expect(limit).toHaveAttribute("aria-valuetext", fr.pinsPage.upTo(20));
    await expect(rows.locator("strong")).toHaveText([`B ${stamp}`]);

    for (const name of [fr.export.csv, fr.export.geoJson]) {
      const downloading = page.waitForEvent("download");
      await page.getByRole("button", { name }).click();
      const text = await readDownload(await downloading);
      expect(text).toContain(`B ${stamp}`);
      expect(text).not.toContain(`A ${stamp}`);
      expect(text).not.toContain(`C ${stamp}`);
    }

    await page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) }).click();
    const wrecks = page.getByRole("checkbox", { name: fr.pinTypes.wreck });
    await wrecks.uncheck();
    await expect(rows).toHaveCount(0);
    await wrecks.check();
    await page.keyboard.press("Escape");
    // At the end of the slider there is no limit any more.
    await limit.press("End");
    await expect(limit).toHaveAttribute("aria-valuetext", fr.pinsPage.anyDepth);
    await expect(rows).toHaveCount(3);
  } finally {
    await diver.close();
  }
});

test("opens a pin on the map from its line", async ({ browser, page, testPins }, testInfo) => {
  const name = `Voir ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    const id = await testPins.create(diver.token, { name, type: "wreck", at: STACK });
    await page.goto("/map/pins");
    await page.getByRole("link", { name: fr.pinsPage.seeOnMapNamed(name) }).click();
    await expect(page).toHaveURL(new RegExp(`/map\\?.*pin=${id}`));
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
      history.pushState(null, "", "/map/pins");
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
        // The tip sits in the middle of the map.
        return Math.max(
          Math.abs(box.x + box.width / 2 - (map.x + map.width / 2)),
          Math.abs(box.y + box.height - (map.y + map.height / 2)),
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
    await page.goto("/map/pins");
    await page.getByRole("button", { name: fr.pins.add }).click();
    await expect(page).toHaveURL(/\/map(\?|$)/);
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
  await page.goto("/map/pins");
  // The Supabase client retries a failed read a few times with growing pauses before it gives up.
  await expect(page.getByText(fr.pins.loadFailed)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".pins-page-summary")).toHaveCount(0);
  await page.unroute(pinsRequests);
  await page.getByRole("button", { name: fr.pins.retry }).click();
  await expect(page.locator(".pins-page-summary")).toContainText(fr.map.title);
});

test("offers no new pin to a visitor", async ({ page }) => {
  await page.goto("/map/pins");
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
    const siteId = await testSites.create(diver.token, {
      name: otherSite,
      at: OTHER_SITES[size],
      lakeId: "neuchatel",
    });
    await testPins.create(diver.token, {
      name: `Ici ${stamp}`,
      type: "wreck",
      at: STACK,
      siteId: hereId,
      depthM: 6,
    });
    await testPins.create(diver.token, {
      name: `Là ${stamp}`,
      type: "wreck",
      at: OTHER_SITES[size],
      siteId,
      depthM: 30,
    });
    await page.goto("/map/pins");
    const here = rowsWith(page, `Ici ${stamp}`);
    const there = rowsWith(page, `Là ${stamp}`);
    await expect(here).toHaveCount(1);
    await expect(there).toHaveCount(1);

    // The water bodies come first; the site list holds every site until one is chosen.
    const lake = page.getByRole("combobox", { name: fr.pinsPage.lake });
    const site = page.locator("label", { hasText: fr.pinsPage.site }).locator("select");
    await expect(lake).toHaveValue(fr.pinsPage.allLakes);
    await lake.click();
    await expect(optionsOf(lake).first()).toHaveText(fr.pinsPage.allLakes);
    await expect(site.locator("option").first()).toHaveText(fr.pinsPage.allSites);

    // This site was saved without a water body: « Non précisé », last, holds it.
    await expect(optionsOf(lake).last()).toHaveText(fr.pinsPage.noLake);
    await pickIn(lake, fr.pinsPage.noLake);
    await expect(here).toHaveCount(1);
    await expect(there).toHaveCount(0);
    await pickIn(lake, fr.pinsPage.allLakes);

    // Each filter offers only what the others leave.
    const offered = (label: string) => site.locator("option", { hasText: label });
    const limit = page.getByLabel(fr.pinsPage.depth);
    await limit.fill("20");
    await expect(offered(otherSite)).toHaveCount(0);
    await expect(offered(hereSite)).toHaveCount(1);
    await limit.press("End");
    await expect(offered(otherSite)).toHaveCount(1);
    await site.selectOption(hereId);
    await expect(limit).toHaveAttribute("max", "6");
    await expect(page.locator(".pin-filter-count").filter({ hasText: /^1$/ })).toHaveCount(1);
    await site.selectOption("");

    await site.selectOption({ label: hereSite });
    await expect(there).toHaveCount(0);
    await expect(here).toHaveCount(1);

    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: fr.export.csv }).click();
    const text = await readDownload(await downloading);
    expect(text).toContain(`Ici ${stamp}`);
    expect(text).not.toContain(`Là ${stamp}`);

    // Another lake would hide every pin of this site: choosing a lake brings « Tous les sites » back.
    await lake.fill("neuch");
    await lake.press("Enter");
    await expect(lake).toHaveValue("Lac de Neuchâtel");
    await expect(site).toHaveValue("");
    await expect(there).toHaveCount(1);
    await expect(here).toHaveCount(0);
  } finally {
    await diver.close();
  }
});
