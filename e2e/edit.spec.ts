import type { Page, Route } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { formatDay } from "../src/lib/format";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openPanel } from "./panel";
import { pseudonymOf } from "./pins-api";
import {
  cardPosition,
  confirmPlacement,
  formPosition,
  placementCard,
  startPlacement,
} from "./placement";
import { dragMap, longPressAt, mapBox, readLv95, screenPosition } from "./pointer";
import { LONG_PRESS_SPOTS, SPOTS, STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

function distanceM(a: { e: number; n: number }, b: { e: number; n: number }): number {
  return Math.hypot(a.e - b.e, a.n - b.n);
}

// Opens the sheet of the pin from the list, then its form.
async function openForm(page: Page, name: string): Promise<void> {
  await page.goto("/");
  await openPanel(page);
  const panel = page.locator(".pins-panel");
  await panel.getByRole("button", { name }).click();
  await panel.getByRole("button", { name: fr.pins.edit }).click();
}

// Opening a pin centres the map on it, so the pins of the move tests start 200 m (about 60 px) from their
// spot: it stays on screen, clear of the controls, whatever the size.
function startOf(spot: Lv95): Lv95 {
  return { e: spot.e, n: spot.n + 200 };
}

// Presses "Déplacer", waits for the map to be whole and centred on the pin, slides the map until the spot
// sits under the fixed pin, and validates.
async function moveTo(page: Page, name: string, spot: Lv95): Promise<void> {
  await page.getByRole("button", { name: fr.editor.move }).click();
  await placementCard(page);
  await expect(
    page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` }),
  ).toHaveCount(0);
  // The map is still easing to the pin until the card shows the pin's position.
  await expect.poll(async () => distanceM(await cardPosition(page), startOf(spot))).toBeLessThan(5);
  const map = await mapBox(page);
  const from = screenPosition(spot, map, startOf(spot));
  await dragMap(page, map.x + map.width / 2 - from.x, map.y + map.height / 2 - from.y);
  await expect.poll(async () => distanceM(await cardPosition(page), spot)).toBeLessThan(5);
  await confirmPlacement(page);
}

test("places a pin with a long press", async ({ browser }, testInfo) => {
  const size = sizeOf(testInfo);
  if (size === "desktop") {
    test.skip(true, "A long press needs a touch screen");
    return;
  }
  const spot = LONG_PRESS_SPOTS[size];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await longPressAt(page, spot);

    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
    expect(distanceM(await formPosition(page), spot)).toBeLessThanOrEqual(10);
    await page.getByRole("button", { name: fr.editor.cancel }).click();
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("ignores a long-press depth read that ends after a placement began", async ({
  browser,
}, testInfo) => {
  const size = sizeOf(testInfo);
  if (size === "desktop") {
    test.skip(true, "A long press needs a touch screen");
    return;
  }
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    // Hold the depth data: the press has no visible effect until the tile comes.
    const held: Route[] = [];
    let released = false;
    await page.route(/depth\.pmtiles/, (route) =>
      released ? route.continue() : void held.push(route),
    );

    await longPressAt(page, LONG_PRESS_SPOTS[size]);
    await expect.poll(() => held.length).toBeGreaterThan(0);
    await startPlacement(page);

    released = true;
    for (const route of held) await route.continue();
    await page.waitForLoadState("networkidle");
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toHaveCount(0);
    await expect(page.getByRole("region", { name: fr.placement.label })).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("ignores a long press from a visitor", async ({ page }, testInfo) => {
  const size = sizeOf(testInfo);
  if (size === "desktop") {
    test.skip(true, "A long press needs a touch screen");
    return;
  }
  await page.goto("/");
  await openPanel(page);
  await expect(page.getByText(fr.pins.signInToEdit)).toBeVisible();
  await longPressAt(page, LONG_PRESS_SPOTS[size]);

  // Past the 500 ms of the press and the depth read that follows it, nothing opened.
  await page.waitForTimeout(500);
  await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toHaveCount(0);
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

    await expect(panel.getByRole("heading", { level: 3, name: renamed })).toBeFocused();
    await expect(panel.getByText("Revue", { exact: true })).toBeVisible();
    const author = await pseudonymOf(request, diver.token);
    await expect(
      panel.getByText(fr.pins.modified(formatDay(new Date().toISOString()), author)),
    ).toBeVisible();
  } finally {
    await diver.close();
    await preparer.close();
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
    await expect(page.getByRole("button", { name: fr.editor.move })).toBeFocused();
    expect(distanceM(await formPosition(page), spot)).toBeLessThanOrEqual(10);
    await expect(depth).toHaveValue(/^\d+,\d$/);
    await expect(depth).not.toHaveValue("5,0");
    await expect(page.getByRole("radio", { name: fr.editor.model })).toBeChecked();

    await page.getByRole("button", { name: fr.editor.save }).click();
    const sheet = page.locator(".pin-sheet");
    await expect(sheet.getByRole("heading", { level: 3, name })).toBeFocused();
    expect(distanceM(readLv95((await sheet.textContent()) ?? ""), spot)).toBeLessThanOrEqual(10);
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

    await expect(page.getByRole("button", { name: fr.editor.move })).toBeFocused();
    await expect(page.getByLabel(fr.editor.depth, { exact: true })).toHaveValue("12,5");
    await expect(page.getByRole("radio", { name: fr.editor.measured })).toBeChecked();

    await page.getByRole("button", { name: fr.editor.cancel }).click();
    await expect(
      page.locator(".pins-panel").getByRole("heading", { level: 3, name }),
    ).toBeFocused();
  } finally {
    await diver.close();
    await preparer.close();
  }
});
