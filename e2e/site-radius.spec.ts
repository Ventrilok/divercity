import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { wgs84ToLv95, type Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { formatLv95 } from "./lv95";
import { sheetDepth, showWholeSheet, chooseType } from "./panel";
import { pinIdByName } from "./pins-api";
import { addressCentre, distanceM, formDepth, startPlacement } from "./placement";
import { tapInView, viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { siteStateOf } from "./sites-api";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// Open water off Marin, north-east of Neuchâtel: more than 2 km from every other test's pins, touches and sites,
// and from the sites of the owner's local data. One spot per screen size, as the sizes run at the same time.
const SPOTS = {
  phone: { e: 2_565_000, n: 1_201_500 },
  tablet: { e: 2_566_500, n: 1_201_500 },
  desktop: { e: 2_568_000, n: 1_201_500 },
} satisfies Record<string, Lv95>;
// Rivers, outside every lake: the Aare in Bern, at the Marzili and at Bremgarten, and the Rhône in Geneva.
const RIVERS = {
  phone: { e: 2_600_500, n: 1_199_200 },
  tablet: { e: 2_599_800, n: 1_203_000 },
  desktop: { e: 2_499_800, n: 1_118_000 },
} satisfies Record<string, Lv95>;

const north = (at: Lv95, metres: number): Lv95 => ({ e: at.e, n: at.n + metres });
const siteField = (page: Page) => page.getByRole("combobox", { name: fr.editor.site, exact: true });
const positionField = (page: Page) => page.getByLabel(fr.position.label, { exact: true });

// Types a position in the open form: the map brings it under the mark, and the point follows.
async function typePosition(page: Page, at: Lv95): Promise<void> {
  await positionField(page).fill(formatLv95(at));
  await positionField(page).press("Enter");
  await expect.poll(() => distanceM(addressCentre(page), at)).toBeLessThanOrEqual(2);
}

async function fillPin(page: Page, name: string): Promise<void> {
  await page.getByLabel(fr.editor.name, { exact: true }).fill(name);
  await chooseType(page, fr.pinTypes.wreck);
}

test("saves a pin only within 1 km of a site", async ({
  browser,
  request,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const site = `Rayon ${size} ${stamp}`;
  const name = `Rayon ${size} ${stamp}`;
  const spot = SPOTS[size];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testSites.create(diver.token, { name: site, at: spot });
    // 1.2 km south of the site: no site to choose, and « Enregistrer » sends nothing.
    await page.goto(viewLink(viewAt(north(spot, -1200), 15)));
    await expectReadyAsDiver(page);
    await startPlacement(page);
    await fillPin(page, name);
    await expect(siteField(page).locator("option:checked")).toHaveText(fr.editor.chooseSite);
    await expect(siteField(page).locator("option", { hasText: site })).toHaveCount(0);
    await expect(page.getByText(fr.editor.noSite)).toBeVisible();
    await page.getByRole("button", { name: fr.editor.save }).click();
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
    expect(
      await siteField(page).evaluate(
        (select) => select instanceof HTMLSelectElement && select.validity.valid,
      ),
    ).toBe(false);

    // 300 m south of the site: the site is offered and chosen, and the pin is saved.
    await typePosition(page, north(spot, -300));
    await expect(siteField(page).locator("option:checked")).toHaveText(site);
    await expect(page.getByText(fr.editor.noSite)).toHaveCount(0);
    await page.getByRole("button", { name: fr.editor.save }).click();
    await showWholeSheet(page, name);
  } finally {
    await pinIdByName(request, diver.token, name).then(
      (id) => testPins.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});

test("puts a pin on a site off every lake, with no depth", async ({
  browser,
  request,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const site = `Rivière ${size} ${stamp}`;
  const name = `Rivière ${size} ${stamp}`;
  const at = RIVERS[size];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testSites.create(diver.token, { name: site, at });
    await page.goto(viewLink(viewAt(north(at, 50), 16)));
    await expectReadyAsDiver(page);
    await startPlacement(page);
    await expect(siteField(page).locator("option:checked")).toHaveText(site);
    await expect(formDepth(page)).toHaveText(fr.editor.noDepthHere);
    await fillPin(page, name);
    await page.getByRole("button", { name: fr.editor.save }).click();
    await showWholeSheet(page, name);
    await expect(sheetDepth(page)).toHaveText(fr.pins.noDepth);
  } finally {
    await pinIdByName(request, diver.token, name).then(
      (id) => testPins.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});

test("says while a site's entry moves how many pins it would leave beyond 1 km, and saves none", async ({
  browser,
  request,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const site = `Entrée ${size} ${stamp}`;
  const spot = SPOTS[size];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    const id = await testSites.create(diver.token, { name: site, at: spot });
    await testPins.create(diver.token, {
      name: `Entrée ${size} ${stamp}`,
      type: "wreck",
      at: north(spot, -900),
      siteId: id,
    });
    const view = viewAt(spot, 15);
    await page.goto(viewLink(view));
    await expectReadyAsDiver(page);
    await page.locator(".map-area").getByRole("button", { name: site, exact: true }).click();
    await showWholeSheet(page, site);
    const sheet = page.locator(".site-sheet");
    await expect(sheet.getByRole("heading", { level: 3, name: site })).toBeFocused();
    await sheet.getByRole("button", { name: fr.pins.edit }).click();
    const form = page.locator(".site-form");
    await form.getByRole("button", { name: fr.editor.move }).click();
    // The map brings the entry under the ring.
    await expect.poll(() => distanceM(addressCentre(page), spot)).toBeLessThanOrEqual(2);
    // A tap 130 m north, below the views on a tablet's short map: the pin would lie 1,030 m from the new entry, which
    // the form says as the map moves.
    const message = form.getByText(fr.sites.stranded(1));
    await tapInView(page, north(spot, 130), view);
    await expect.poll(() => distanceM(addressCentre(page), north(spot, 130))).toBeLessThan(3);
    await expect(message).toBeVisible();
    // « Enregistrer » sends nothing: the form stays and the entry has not moved.
    await form.getByRole("button", { name: fr.sites.save }).click();
    await expect(form.getByRole("heading", { level: 3, name: fr.sites.editTitle })).toBeVisible();
    expect(
      await positionField(page).evaluate(
        (field) => field instanceof HTMLInputElement && field.validity.valid,
      ),
    ).toBe(false);
    const { entry } = await siteStateOf(request, diver.token, id);
    if (!entry) throw new Error("The site has no entry point");
    expect(distanceM(wgs84ToLv95(entry), spot)).toBeLessThan(1);

    // Back beside where it was (the site's marker still stands on the saved entry), the entry keeps every pin within
    // 1 km: the message goes.
    const back = { e: spot.e - 100, n: spot.n };
    await tapInView(page, back, viewAt(north(spot, 130), 15));
    await expect.poll(() => distanceM(addressCentre(page), back)).toBeLessThan(5);
    await expect(message).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("tells two sites of the same name apart by their water body", async ({
  browser,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Homonyme ${size} ${Date.now()}`;
  // North of the first test's site, out of its reach.
  const at = north(SPOTS[size], 3000);
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    // One on the lake, nearer, and one whose water body nobody has said.
    await testSites.create(diver.token, { name, at, lakeId: "neuchatel" });
    await testSites.create(diver.token, { name, at: north(at, 300) });
    await page.goto(viewLink(viewAt(at, 15)));
    await expectReadyAsDiver(page);
    await startPlacement(page);
    await expect(siteField(page).locator("option", { hasText: name })).toHaveText([
      `${name} · Lac de Neuchâtel`,
      name,
    ]);
  } finally {
    await diver.close();
  }
});
