import { fr } from "../src/i18n/fr";
import { wgs84ToLv95, lv95ToWgs84 } from "../src/lib/coords";
import { formatDay, formatLv95 } from "../src/lib/format";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { cardLiftPx } from "../src/map/card-lift";
import { cardOnMap, chosenPinOf, CLOSE_SHEET, openPanel, sheetOf } from "./panel";
import { pseudonymOf } from "./pins-api";
import { mapBox } from "./pointer";
import { SPOTS, STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("opens a pin from the list and comes back", async ({
  browser,
  page,
  request,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Fiche ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  await testPins.create(diver.token, {
    name,
    type: "wreck",
    at: STACK,
    depthM: 12.5,
    depthSource: "measured",
    note: "Ligne 1\nLigne 2",
  });
  try {
    const author = await pseudonymOf(request, diver.token);
    await page.goto("/");
    await openPanel(page);
    const panel = page.locator(".pins-panel");
    const item = panel.getByRole("button", { name });
    await item.click();

    const sheet = sheetOf(page);
    const title = sheet.getByRole("heading", { level: 3, name });
    await expect(title).toBeFocused();
    await expect(sheet.getByText(fr.pinTypes.wreck, { exact: true })).toBeVisible();
    await expect(sheet.getByText("12,5 m", { exact: true })).toBeVisible();
    await expect(sheet.getByText(fr.pins.position)).toBeVisible();
    await expect(sheet.getByText(formatLv95(wgs84ToLv95(lv95ToWgs84(STACK))))).toBeVisible();
    const note = sheet.locator(".pin-note");
    expect(
      await note.evaluate((element) => element instanceof HTMLElement && element.innerText),
    ).toBe("Ligne 1\nLigne 2");
    await expect(
      sheet.getByText(fr.pins.modified(formatDay(new Date().toISOString()), author)),
    ).toBeVisible();

    await sheet.getByRole("button", CLOSE_SHEET).click();
    await expect(sheet).toHaveCount(0);
    // The keyboard goes back to the pin: on the map beside a card, in the list on a phone.
    const pin = cardOnMap(size)
      ? page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` })
      : panel.getByRole("button", { name });
    await expect(pin).toBeFocused();
  } finally {
    await diver.close();
  }
});

test("opens the sheet from the map and brings the pin to the middle, its card below", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Centrée ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  await testPins.create(diver.token, {
    name,
    type: "wreck",
    at: SPOTS.sheet[size],
  });
  try {
    await page.goto("/");
    const marker = page
      .locator(".map-area")
      .getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
    await marker.click();
    await expect(chosenPinOf(page).getByRole("heading", { level: 3, name })).toBeVisible();
    await expect
      .poll(async () => {
        const box = await marker.boundingBox();
        const map = await mapBox(page);
        if (!box) return Number.POSITIVE_INFINITY;
        // A card on the map hangs under the pin: the pin goes up to leave it room.
        const lift = cardOnMap(size) ? cardLiftPx(map.height) : 0;
        return Math.max(
          Math.abs(box.x + box.width / 2 - (map.x + map.width / 2)),
          // The tip of the pin, not its middle, is the position the map centres on.
          Math.abs(box.y + box.height - (map.y + map.height / 2 - lift)),
        );
      })
      .toBeLessThanOrEqual(2);
  } finally {
    await diver.close();
  }
});

test("shows a pin without depth or note", async ({ browser, page, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Nue ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  await testPins.create(diver.token, { name, type: "hazard", at: STACK });
  try {
    await page.goto("/");
    await openPanel(page);
    await page.locator(".pins-panel").getByRole("button", { name }).click();
    const sheet = sheetOf(page);
    await expect(sheet.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(sheet.getByText(fr.pins.noDepth)).toBeVisible();
    await expect(sheet.locator(".pin-note")).toHaveCount(0);
  } finally {
    await diver.close();
  }
});
