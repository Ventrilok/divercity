import { fr } from "../src/i18n/fr";
import { wgs84ToLv95, lv95ToWgs84 } from "../src/lib/coords";
import { formatDay, formatLv95 } from "../src/lib/format";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { BACK_TO_LIST, openPanel } from "./panel";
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

    const title = panel.getByRole("heading", { level: 3, name });
    await expect(title).toBeFocused();
    await expect(panel.getByText(fr.pinTypes.wreck, { exact: true })).toBeVisible();
    await expect(panel.getByText("12,5 m", { exact: true })).toBeVisible();
    await expect(panel.getByText(fr.pins.position)).toBeVisible();
    await expect(panel.getByText(formatLv95(wgs84ToLv95(lv95ToWgs84(STACK))))).toBeVisible();
    const note = panel.locator(".pin-note");
    expect(
      await note.evaluate((element) => element instanceof HTMLElement && element.innerText),
    ).toBe("Ligne 1\nLigne 2");
    await expect(
      panel.getByText(fr.pins.modified(formatDay(new Date().toISOString()), author)),
    ).toBeVisible();

    await panel.getByRole("button", { name: BACK_TO_LIST }).click();
    await expect(panel.getByRole("button", { name })).toBeFocused();
  } finally {
    await diver.close();
  }
});

test("opens the sheet from the map and centres the map on the pin", async ({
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
    await expect(
      page.locator(".pins-panel").getByRole("heading", { level: 3, name }),
    ).toBeVisible();
    await expect
      .poll(async () => {
        const box = await marker.boundingBox();
        const map = await mapBox(page);
        if (!box) return Number.POSITIVE_INFINITY;
        return Math.max(
          Math.abs(box.x + box.width / 2 - (map.x + map.width / 2)),
          // The tip of the pin, not its middle, is the position the map centres on.
          Math.abs(box.y + box.height - (map.y + map.height / 2)),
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
    const panel = page.locator(".pins-panel");
    await panel.getByRole("button", { name }).click();
    await expect(panel.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(panel.getByText(fr.pins.noDepth)).toBeVisible();
    await expect(panel.locator(".pin-note")).toHaveCount(0);
  } finally {
    await diver.close();
  }
});
