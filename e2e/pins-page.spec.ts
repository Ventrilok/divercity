import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { cardLiftPx } from "../src/map/card-lift";
import { cardOnMap } from "./panel";
import { placementForm, settledPosition } from "./placement";
import { mapBox, viewAt, viewLink } from "./pointer";
import { MEASURE, STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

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
