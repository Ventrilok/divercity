import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { formatDay } from "../src/lib/format";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { chosenPinOf, openPinSheet, sheetOf, showWholeSheet } from "./panel";
import { pseudonymOf } from "./pins-api";
import { distanceM, formPosition, placementForm, settledPosition } from "./placement";
import {
  dragMap,
  holdFinger,
  longPressAt,
  mapBox,
  pressToPlace,
  readWgs84AsLv95,
  screenPosition,
} from "./pointer";
import { LONG_PRESS_SPOTS, NEW_SITE_SPOTS, SPOTS, STACK } from "./spots";
import { expectReadyAsDiver } from "./session";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// Opens the sheet of the pin from the pins page, then its form.
async function openForm(page: Page, name: string): Promise<void> {
  await openPinSheet(page, name);
  await page.locator(".pin-sheet").getByRole("button", { name: fr.pins.edit }).click();
}

// Opening a pin centres the map on it, so the pins of the move tests start 200 m (about 60 px) from their
// spot: it stays on screen, clear of the controls, whatever the size.
function startOf(spot: Lv95): Lv95 {
  return { e: spot.e, n: spot.n + 200 };
}

// Presses "Déplacer", waits for the map to be centred on the pin, and slides the map until the spot sits under the
// fixed pin.
async function moveTo(page: Page, name: string, spot: Lv95): Promise<void> {
  await page.getByRole("button", { name: fr.editor.move }).click();
  await placementForm(page);
  // The keyboard stays on the button, which now undoes the move.
  await expect(page.getByRole("button", { name: fr.editor.moveCancel })).toBeFocused();
  await expect(
    page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` }),
  ).toHaveCount(0);
  // The map is still easing to the pin until the form shows the pin's position.
  await expect
    .poll(async () => distanceM(await settledPosition(page), startOf(spot)))
    .toBeLessThan(5);
  const map = await mapBox(page);
  const from = screenPosition(spot, map, startOf(spot));
  await dragMap(page, map.x + map.width / 2 - from.x, map.y + map.height / 2 - from.y);
  await expect.poll(async () => distanceM(await settledPosition(page), spot)).toBeLessThan(5);
}

// Beside the pin, which sits at the centre of the map or above it: a drag from here moves the map, not the pin.
const BESIDE_PIN = { x: -60, y: 40 };
const sheetPosition = async (page: Page) =>
  readWgs84AsLv95((await page.locator(".pin-sheet .pin-fact-position").textContent()) ?? "");

const menuPoint = (page: Page) => page.locator(".menu-point");
const newPinForm = (page: Page) => page.locator(".pin-editor");
const anyMenu = (page: Page) => page.getByRole("menu");

test("places nothing when a long press is followed by a pan", async ({ browser }, testInfo) => {
  const spot = LONG_PRESS_SPOTS[sizeOf(testInfo)];
  if (!testInfo.project.use.hasTouch) {
    test.skip(true, "A long press needs a touch screen");
    return;
  }
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await expectReadyAsDiver(page);
    await longPressAt(page, spot, {
      whileHeld: async (finger) => {
        await expect(menuPoint(page)).toBeVisible();
        await finger(40);
        await expect(menuPoint(page)).toHaveCount(0);
      },
    });
    await page.waitForTimeout(500);
    await expect(newPinForm(page)).toHaveCount(0);
    await expect(anyMenu(page)).toHaveCount(0);

    // The same press without the pan does open the menu: the absence above is not a missed press.
    await longPressAt(page, spot);
    await expect(anyMenu(page)).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("leaves no panel when the form of a pressed pin is cancelled", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await expectReadyAsDiver(page);
    const panel = page.locator(".pins-panel");
    await expect(panel).toHaveCount(0);
    await pressToPlace(page, LONG_PRESS_SPOTS[sizeOf(testInfo)]);
    await placementForm(page);
    await page.getByRole("button", { name: fr.editor.cancel }).click();

    await expect(page.locator(".placement-pin")).toHaveCount(0);
    await expect(panel).toHaveCount(0);
    await expect(newPinForm(page)).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("does not start a pin when the map is turned with the right button", async ({
  browser,
}, testInfo) => {
  if (sizeOf(testInfo) !== "desktop") {
    test.skip(true, "The right button needs a mouse");
    return;
  }
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await expectReadyAsDiver(page);
    const compass = page.locator(".maplibregl-ctrl-compass .maplibregl-ctrl-icon");
    const before = await compass.getAttribute("style");
    const map = await mapBox(page);
    const x = map.x + map.width / 2;
    const y = map.y + map.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(x + 120, y, { steps: 12 });
    await page.mouse.up({ button: "right" });

    // The map did turn, so the right button was a drag and not a click.
    await expect.poll(() => compass.getAttribute("style")).not.toBe(before);
    await page.waitForTimeout(500);
    await expect(newPinForm(page)).toHaveCount(0);
    await expect(anyMenu(page)).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("keeps the form when the map is pressed while one is open", async ({
  browser,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Ouvert ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    // In open water, far from every other pin: the press beside it lands on the bare map. Its site is 500 m north.
    const spot = NEW_SITE_SPOTS[size];
    const siteId = await testSites.create(diver.token, {
      name: `Site ouvert ${size} ${Date.now()}`,
      at: { e: spot.e, n: spot.n + 500 },
    });
    await testPins.create(diver.token, { name, type: "wreck", at: spot, siteId });
    await openForm(page, name);
    const nameField = page.getByLabel(fr.editor.name, { exact: true });
    await expect(nameField).toHaveValue(name);
    // The map has stopped easing to the pin when two reads of the address agree: a press on a moving map is no press.
    let last = "";
    await expect
      .poll(
        async () => {
          const now = await page.evaluate(() => location.search);
          const still = now === last;
          last = now;
          return still;
        },
        { intervals: [250] },
      )
      .toBe(true);
    const map = await mapBox(page);
    const beside = { x: map.x + map.width / 2 + 60, y: map.y + map.height / 2 + 60 };
    if (testInfo.project.use.hasTouch) await holdFinger(page, beside);
    else await page.mouse.click(beside.x, beside.y, { button: "right" });
    await page.getByRole("menuitem", { name: fr.pins.add }).click();

    await expect(page.getByText(fr.pins.finishEditing)).toBeVisible();
    await expect(nameField).toHaveValue(name);
    await expect(page.locator(".placement-pin")).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("edits a pin and shows the new version", async ({ browser, request, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Édition ${size} ${Date.now()}`;
  const renamed = `Édition revue ${size} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "c");
  await testPins.create(preparer.token, { name, type: "wreck", at: STACK });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await openForm(page, name);
    const panel = page.locator(".pins-panel");
    await expect(panel.getByRole("heading", { level: 3, name: fr.editor.editTitle })).toBeFocused();
    await expect(page.getByLabel(fr.editor.name, { exact: true })).toHaveValue(name);
    await page.getByLabel(fr.editor.name, { exact: true }).fill(renamed);
    await page.getByLabel(fr.editor.note, { exact: true }).fill("Revue");
    await page.getByRole("button", { name: fr.editor.save }).click();

    // Saved, the pin is shown on the map: on a phone its short card, then its whole sheet.
    await expect(chosenPinOf(page).getByRole("heading", { level: 3, name: renamed })).toBeFocused();
    await showWholeSheet(page, renamed);
    const sheet = sheetOf(page);
    await expect(sheet.getByText("Revue", { exact: true })).toBeVisible();
    const author = await pseudonymOf(request, diver.token);
    await expect(
      sheet.getByText(fr.pins.modified(formatDay(new Date().toISOString(), "fr-CH"), author)),
    ).toBeVisible();
  } finally {
    await diver.close();
    await preparer.close();
  }
});

test("shows the pin's own site when the list of sites lacks it", async ({
  browser,
  testPins,
}, testInfo) => {
  const name = `Site actuel ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testPins.create(diver.token, { name, type: "wreck", at: STACK });
    // The sites cannot be read: the pin's site, its test site, is missing from the list.
    await page.route(
      (url) => url.pathname.endsWith("/rest/v1/sites"),
      (route) => route.fulfill({ status: 500, json: { message: "unavailable" } }),
    );
    await openForm(page, name);
    const site = page.getByRole("combobox", { name: fr.editor.site, exact: true });
    await expect(site.locator("option:checked")).toHaveText(fr.editor.currentSite);
  } finally {
    await diver.close();
  }
});

test("moves a pin and reads its model depth again", async ({ browser, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const spot = SPOTS.move[size];
  const name = `Déplacement ${size} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "c");
  await testPins.create(preparer.token, {
    name,
    type: "wreck",
    at: startOf(spot),
    depthM: 5,
    depthSource: "model",
  });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await openForm(page, name);
    await moveTo(page, name, spot);

    const depth = page.getByLabel(fr.editor.depth, { exact: true });
    expect(distanceM(await formPosition(page), spot)).toBeLessThanOrEqual(10);
    await expect(depth).toHaveValue(/^\d+,\d$/);
    await expect(depth).not.toHaveValue("5,0");
    await expect(page.getByRole("radio", { name: fr.editor.model })).toBeChecked();

    await page.getByRole("button", { name: fr.editor.save }).click();
    const sheet = page.locator(".pin-sheet");
    await expect(sheet.getByRole("heading", { level: 3, name })).toBeFocused();
    expect(distanceM(await sheetPosition(page), spot)).toBeLessThanOrEqual(10);
  } finally {
    await diver.close();
    await preparer.close();
  }
});

test("keeps a measured depth when moving", async ({ browser, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const spot = SPOTS.move[size];
  const name = `Mesure ${size} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "c");
  await testPins.create(preparer.token, {
    name,
    type: "wreck",
    at: startOf(spot),
    depthM: 12.5,
    depthSource: "measured",
  });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await openForm(page, name);
    await moveTo(page, name, spot);

    await expect(page.getByLabel(fr.editor.depth, { exact: true })).toHaveValue("12,5");
    await expect(page.getByRole("radio", { name: fr.editor.measured })).toBeChecked();

    // « Annuler » leaves the pin where it was.
    await page.getByRole("button", { name: fr.editor.cancel, exact: true }).click();
    await expect(page.locator(".pin-sheet").getByRole("heading", { level: 3, name })).toBeFocused();
    expect(distanceM(await sheetPosition(page), startOf(spot))).toBeLessThanOrEqual(2);
  } finally {
    await diver.close();
    await preparer.close();
  }
});

test("leaves the pin where it is when the map moves before « Déplacer »", async ({
  browser,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const at = startOf(SPOTS.move[size]);
  const name = `Immobile ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testPins.create(diver.token, { name, type: "wreck", at });
    await openForm(page, name);
    const centre = await page.evaluate(() => location.search);
    await dragMap(page, -80, 0, BESIDE_PIN);
    // The map did move.
    await expect.poll(() => page.evaluate(() => location.search)).not.toBe(centre);
    await expect(page.locator(".placement-pin")).toHaveCount(0);
    expect(distanceM(await formPosition(page), at)).toBeLessThanOrEqual(2);

    await page.getByRole("button", { name: fr.editor.save }).click();
    await expect(page.locator(".pin-sheet").getByRole("heading", { level: 3, name })).toBeFocused();
    expect(distanceM(await sheetPosition(page), at)).toBeLessThanOrEqual(2);
  } finally {
    await diver.close();
  }
});

test("puts a moved pin back with « Annuler le déplacement »", async ({
  browser,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const spot = SPOTS.move[size];
  const name = `Retour ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testPins.create(diver.token, {
      name,
      type: "wreck",
      at: startOf(spot),
      depthM: 5,
      depthSource: "model",
    });
    await openForm(page, name);
    await moveTo(page, name, spot);
    const depth = page.getByLabel(fr.editor.depth, { exact: true });
    await expect(depth).not.toHaveValue("5,0");

    await page.getByRole("button", { name: fr.editor.moveCancel }).click();
    await expect(page.getByRole("button", { name: fr.editor.move })).toBeFocused();
    await expect(page.locator(".placement-pin")).toHaveCount(0);
    await expect(page.getByText(fr.editor.follow)).toHaveCount(0);
    expect(distanceM(await formPosition(page), startOf(spot))).toBeLessThanOrEqual(2);
    await expect(depth).toHaveValue("5,0");

    // The map moves alone again.
    await dragMap(page, -80, 0, BESIDE_PIN);
    await page.waitForTimeout(300);
    expect(distanceM(await formPosition(page), startOf(spot))).toBeLessThanOrEqual(2);
  } finally {
    await diver.close();
  }
});
