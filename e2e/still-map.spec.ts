import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import {
  CLOSE_SHEET,
  chosenPinOf,
  focusedName,
  panelBeside,
  sheetOf,
  showWholeSheet,
} from "./panel";
import { addButtonOf, addressCentre, distanceM } from "./placement";
import { mapBox, stillBox, viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { expectSupabaseRunning } from "./supabase";

// Off every lake, 5 km east of pin-summary.spec.ts: each size's pin, alone, its test site 600 m north, out of sight.
const ALONE = {
  phone: { e: 2_595_000, n: 1_184_000 },
  tablet: { e: 2_595_000, n: 1_187_000 },
  desktop: { e: 2_595_000, n: 1_190_000 },
} satisfies Record<string, Lv95>;
const SITE_NORTH_M = 600;
const ZOOM = 17;
// What a pixel covers at that zoom, in Switzerland.
const M_PER_PX = 0.41;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const cardOf = (page: Page) => page.locator(".pin-summary");
const panelOf = (page: Page) => page.locator(".pins-panel");
const markerOf = (page: Page, name: string) =>
  page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
const tipOf = async (page: Page, name: string) => {
  const box = await stillBox(markerOf(page, name));
  return { x: box.x + box.width / 2, y: box.y + box.height };
};

type Made = {
  testSites: { create: (token: string, site: { name: string; at: Lv95 }) => Promise<string> };
  testPins: {
    create: (
      token: string,
      pin: { name: string; type: "wreck"; at: Lv95; siteId: string },
    ) => Promise<string>;
  };
};

async function makeAlone({ testSites, testPins }: Made, token: string, name: string, at: Lv95) {
  const siteId = await testSites.create(token, {
    name: `Site ${name}`,
    at: { e: at.e, n: at.n + SITE_NORTH_M },
  });
  await testPins.create(token, { name, type: "wreck", at, siteId });
}

// The map opened so that the pin's tip lies this far from its centre, in pixels.
async function openWithPinAt(
  page: Page,
  pin: Lv95,
  offset: (map: { width: number; height: number }) => { x: number; y: number },
) {
  await page.goto(viewLink(viewAt(pin, ZOOM)));
  const { x, y } = offset(await mapBox(page));
  await page.goto(viewLink(viewAt({ e: pin.e - x * M_PER_PX, n: pin.n + y * M_PER_PX }, ZOOM)));
}

test("keeps the map still from a pin chosen on it to its sheet and back", async ({
  browser,
  page,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Immobile ${size} ${Date.now()}`;
  const at = ALONE[size];
  const diver = await openAsDiver(browser, testInfo, "c");
  await diver.close();
  await makeAlone({ testSites, testPins }, diver.token, name, at);
  await openWithPinAt(page, at, () => ({ x: -60, y: 0 }));
  const start = await tipOf(page, name);
  const expectStill = async () => {
    const now = await tipOf(page, name);
    expect(Math.abs(now.x - start.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(now.y - start.y)).toBeLessThanOrEqual(2);
  };
  const before = addressCentre(page);
  // Beside the map, the click opens the whole sheet at once; below it, the short card.
  await markerOf(page, name).click();
  await expect(focusedName(page)).toHaveText(name);
  await expectStill();
  await expect(page).toHaveURL(/pin=/);
  if (!panelBeside(size)) return;

  await expect(panelOf(page)).toBeVisible();
  // The map lost its right part: its centre, in the address, is now west of where it was.
  await expect.poll(() => before.e - addressCentre(page).e).toBeGreaterThan(50);
  await panelOf(page).getByRole("button", CLOSE_SHEET).click();
  await expect(panelOf(page)).toHaveCount(0);
  await expectStill();
  await expect.poll(() => distanceM(addressCentre(page), before)).toBeLessThan(3);
});

test("slides the map just enough to show a pin that the card or the panel would hide", async ({
  browser,
  page,
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Cachée ${size} ${Date.now()}`;
  const at = ALONE[size];
  const diver = await openAsDiver(browser, testInfo, "c");
  await diver.close();
  await makeAlone({ testSites, testPins }, diver.token, name, at);
  const beside = panelBeside(size);
  // Near the right edge, where the panel opens; or in the lower third, where the card and the panel do.
  await openWithPinAt(page, at, ({ width, height }) =>
    beside
      ? { x: width / 2 - 24, y: 100 }
      : { x: 0, y: size === "phone" ? height * 0.3 : height * 0.45 },
  );
  const start = await tipOf(page, name);
  await markerOf(page, name).press("Enter");
  await expect(focusedName(page)).toHaveText(name);
  const withCard = await tipOf(page, name);
  if (!beside) {
    const card = await cardOf(page).boundingBox();
    expect(withCard.y).toBeLessThan(start.y - 2);
    expect(Math.abs(withCard.y - (card?.y ?? 0))).toBeLessThanOrEqual(2);
  }

  // Beside the map, the press opened the whole sheet at once.
  await showWholeSheet(page, name);
  const withSheet = await tipOf(page, name);
  const map = await mapBox(page);
  // The drop is whole, against the edge the panel took.
  if (beside) {
    expect(withSheet.x + 22).toBeLessThanOrEqual(map.x + map.width + 1);
    expect(withSheet.x + 22).toBeGreaterThan(map.x + map.width - 4);
    expect(Math.abs(withSheet.y - start.y)).toBeLessThanOrEqual(2);
  } else {
    const credit = await page.locator(".maplibregl-ctrl-attrib").boundingBox();
    expect(withSheet.y).toBeLessThanOrEqual(map.y + map.height + 1);
    expect(withSheet.y).toBeGreaterThanOrEqual((credit?.y ?? 0) - 2);
    expect(Math.abs(withSheet.x - withCard.x)).toBeLessThanOrEqual(2);
  }
});

test("keeps a site chosen in the near view where it is", async ({
  browser,
  page,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Posé ${size} ${Date.now()}`;
  const at = ALONE[size];
  const diver = await openAsDiver(browser, testInfo, "e");
  await diver.close();
  await testSites.create(diver.token, { name, at });
  await openWithPinAt(page, at, () => ({ x: -60, y: 0 }));
  const label = page.locator(`.site-marker[aria-label="${name}"]`);
  const start = await stillBox(label);
  await label.click();
  await expect(focusedName(page)).toHaveText(name);
  const now = await stillBox(label);
  expect(Math.abs(now.x - start.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(now.y - start.y)).toBeLessThanOrEqual(2);
});

test("closes on Escape what is open on top, then the card or the sheet, never a form", async ({
  browser,
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Échap ${size} ${Date.now()}`;
  const at = ALONE[size];
  const diver = await openAsDiver(browser, testInfo, "e");
  const { page } = diver;
  try {
    await makeAlone({ testSites, testPins }, diver.token, name, at);
    await page.goto(viewLink(viewAt(at, ZOOM)));
    await expectReadyAsDiver(page);
    const marker = markerOf(page, name);
    // The short card below the map; beside it, the whole sheet a press opens at once.
    const card = chosenPinOf(page);
    const choose = async () => {
      await marker.press("Enter");
      await expect(focusedName(page)).toHaveText(name);
    };
    const escape = () => page.keyboard.press("Escape");

    // From the card or the sheet, then from the map.
    await choose();
    await escape();
    await expect(card).toHaveCount(0);
    await expect(marker).toBeFocused();
    await choose();
    await page.locator(".maplibregl-canvas").focus();
    await escape();
    await expect(card).toHaveCount(0);
    await expect(marker).toBeFocused();

    await choose();
    const types = page.locator(".type-filter-list");
    await page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) }).click();
    await expect(types).toBeVisible();
    await escape();
    await expect(types).toBeHidden();
    await expect(card).toBeVisible();

    await addButtonOf(page).press("Enter");
    await expect(page.getByRole("menuitem").first()).toBeFocused();
    await escape();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(card).toBeVisible();

    const search = page.getByRole("combobox", { name: fr.search.label });
    await search.fill(name);
    const results = page.locator(".search").getByRole("option");
    await expect(results.first()).toBeVisible();
    await escape();
    await expect(results).toHaveCount(0);
    await expect(card).toBeVisible();

    // A measure hides the card at the foot of the map: ended, the card is back; the sheet beside the map stays.
    const bar = page.getByRole("region", { name: fr.measure.label });
    await page.getByRole("button", { name: fr.measure.start, exact: true }).press("Enter");
    await expect(bar).toBeVisible();
    await escape();
    await expect(bar).toHaveCount(0);
    await expect(card).toBeVisible();

    await showWholeSheet(page, name);
    await escape();
    await expect(panelOf(page)).toHaveCount(0);
    await expect(marker).toBeFocused();

    await choose();
    await showWholeSheet(page, name);
    await sheetOf(page).getByRole("button", { name: fr.pins.edit }).click();
    const field = page.getByLabel(fr.editor.name, { exact: true });
    await field.fill("Nom en cours");
    await escape();
    await expect(field).toHaveValue("Nom en cours");
  } finally {
    await diver.close();
  }
});
