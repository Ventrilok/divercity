import type { Route } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { wgs84ToLv95 } from "../src/lib/coords";
import { BOUDRY } from "../src/map/site";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openPanel } from "./panel";
import { formPosition, startPlacement } from "./placement";
import { tapAt } from "./pointer";
import { SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

function distanceM(a: { e: number; n: number }, b: { e: number; n: number }): number {
  return Math.hypot(a.e - b.e, a.n - b.n);
}

test("places a new pin where the diver taps", async ({ browser }, testInfo) => {
  const spot = SPOTS.depthTap[sizeOf(testInfo)];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  const readout = page.getByRole("region", { name: fr.readout.label });
  try {
    await page.goto("/");
    // A depth reading taken before placement must not follow the diver into it.
    await tapAt(page, spot);
    await expect(page.locator(".tap-marker")).toHaveCount(1);

    const bar = await startPlacement(page);
    await expect(bar).toContainText(fr.placement.prompt);
    await expect(page.locator(".tap-marker")).toHaveCount(0);
    await expect(readout).toHaveCount(0);

    await tapAt(page, spot);
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeFocused();
    expect(distanceM(await formPosition(page), spot)).toBeLessThanOrEqual(10);
    await expect(
      page.locator(".map-area").getByRole("button", { name: fr.editor.draftMarker }),
    ).toHaveCount(1);
    // The tap is not read as a depth: the readout is back, blank.
    await expect(readout).toContainText(fr.readout.hint);
    await expect(page.locator(".tap-marker")).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("places a new pin over an existing marker", async ({ browser, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Dessous ${size} ${Date.now()}`;
  const other = await openAsDiver(browser, testInfo, "b");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testPins.create(other.token, { name, type: "wreck", at: SPOTS.create[size] });
    await page.goto("/");
    const marker = page
      .locator(".map-area")
      .getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
    await expect(marker).toBeVisible();
    await startPlacement(page);

    await tapAt(page, SPOTS.create[size]);
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
    await expect(page.getByRole("heading", { name })).toHaveCount(0);
  } finally {
    await diver.close();
    await other.close();
  }
});

test("places a new pin at the centre after moving the map with the keyboard", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    const bar = await startPlacement(page);
    const centre = bar.getByRole("button", { name: fr.placement.centre });
    await expect(centre).toBeFocused();

    await page.locator(".maplibregl-canvas").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    // Each key starts a short glide: the centre is read once both have ended.
    await page.waitForTimeout(1_000);
    await centre.click();

    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
    const shown = await formPosition(page);
    const start = wgs84ToLv95(BOUDRY.center);
    expect(shown.e - start.e).toBeGreaterThanOrEqual(300);
    expect(Math.abs(shown.n - start.n)).toBeLessThanOrEqual(20);
  } finally {
    await diver.close();
  }
});

test("ignores a depth read that ends after the placement was cancelled", async ({
  browser,
}, testInfo) => {
  const spot = SPOTS.create[sizeOf(testInfo)];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    // Hold the depth data: a tap on a slow connection has no visible effect until the tile comes.
    const held: Route[] = [];
    let released = false;
    await page.route(/depth\.pmtiles/, (route) =>
      released ? route.continue() : void held.push(route),
    );

    const bar = await startPlacement(page);
    await tapAt(page, spot);
    await expect.poll(() => held.length).toBeGreaterThan(0);
    await bar.getByRole("button", { name: fr.placement.cancel }).click();
    await page.getByRole("button", { name: fr.pins.add }).click();

    released = true;
    for (const route of held) await route.continue();
    await page.waitForLoadState("networkidle");
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toHaveCount(0);
    await expect(page.getByRole("region", { name: fr.placement.label })).toBeVisible();

    await tapAt(page, spot);
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("cancels the placement", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    const bar = await startPlacement(page);

    await bar.getByRole("button", { name: fr.placement.cancel }).click();
    await expect(bar).toHaveCount(0);
    await expect(page.getByRole("button", { name: fr.pins.add })).toBeFocused();
  } finally {
    await diver.close();
  }
});

test("cancels the placement with Escape", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    const bar = await startPlacement(page);

    await page.keyboard.press("Escape");
    await expect(bar).toHaveCount(0);
    await expect(page.getByRole("button", { name: fr.pins.add })).toBeFocused();
  } finally {
    await diver.close();
  }
});

test("goes back to the list when the form is cancelled", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await startPlacement(page);
    await tapAt(page, SPOTS.create[sizeOf(testInfo)]);
    const draftMarker = page
      .locator(".map-area")
      .getByRole("button", { name: fr.editor.draftMarker });
    await expect(draftMarker).toHaveCount(1);

    await page.getByRole("button", { name: fr.editor.cancel }).click();
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toHaveCount(0);
    await expect(page.getByRole("button", { name: fr.pins.add })).toBeFocused();
    await expect(draftMarker).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("offers no placement to a visitor", async ({ page }) => {
  await page.goto("/");
  await openPanel(page);
  await expect(page.getByText(fr.pins.signInToEdit)).toBeVisible();
  await expect(page.getByRole("button", { name: fr.pins.add })).toHaveCount(0);
});
