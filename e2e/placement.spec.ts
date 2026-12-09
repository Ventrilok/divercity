import type { Page, Route } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expectClearAtEverySize, expectClearOfMapCorners } from "./layout";
import { expect, test } from "./fixtures";
import { showWholeSheet } from "./panel";
import {
  cardPosition,
  confirmPlacement,
  distanceM,
  formPosition,
  startPlacement,
} from "./placement";
import { dragMap, mapBox, tapAt, viewAt, viewLink } from "./pointer";
import { SPOTS, STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

// On the shore at Boudry, outside the depth data.
const LAND: Lv95 = { e: 2_556_800, n: 1_200_400 };

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// The tip of the fixed pin sits on the centre of the map area.
async function expectTipOnCentre(page: Page): Promise<void> {
  await expect
    .poll(async () => {
      const [area, pin] = await Promise.all([
        mapBox(page),
        page.locator(".placement-pin").boundingBox(),
      ]);
      if (!pin) return Number.POSITIVE_INFINITY;
      return Math.hypot(
        pin.x + pin.width / 2 - (area.x + area.width / 2),
        pin.y + pin.height - (area.y + area.height / 2),
      );
    })
    .toBeLessThanOrEqual(3);
}

test("places a new pin under the centre pin", async ({ browser }, testInfo) => {
  const spot = SPOTS.depthTap[sizeOf(testInfo)];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(spot, 16)));
    const card = await startPlacement(page);
    await expect(card).toContainText(fr.placement.prompt);
    await expect(card).toContainText(/Profondeur \d+,\d m/);
    for (const value of await card.locator(".number").all()) {
      expect(await value.evaluate((e) => getComputedStyle(e).fontFamily)).toContain(
        "JetBrains Mono",
      );
    }
    await expect(card.locator(".number")).toHaveCount(2);
    expect(distanceM(await cardPosition(page), spot)).toBeLessThanOrEqual(10);
    await expectTipOnCentre(page);

    await confirmPlacement(page);
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeFocused();
    expect(distanceM(await formPosition(page), spot)).toBeLessThanOrEqual(10);
    const position = page.locator(".pin-editor .number").first();
    expect(await position.evaluate((e) => getComputedStyle(e).fontFamily)).toContain(
      "JetBrains Mono",
    );
  } finally {
    await diver.close();
  }
});

test("slides the map under the pin", async ({ browser }, testInfo) => {
  const spot = SPOTS.depthTap[sizeOf(testInfo)];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(spot, 16)));
    await startPlacement(page);
    const before = await cardPosition(page);

    await dragMap(page, -80, 0);
    await expect.poll(async () => (await cardPosition(page)).e - before.e).toBeGreaterThan(20);
    const shown = await cardPosition(page);
    await confirmPlacement(page);
    expect(distanceM(await formPosition(page), shown)).toBeLessThanOrEqual(2);
  } finally {
    await diver.close();
  }
});

test("keeps the tip on the centre when the panel folds", async ({
  browser,
  testPins,
}, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Only a phone shows a whole sheet in the panel");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    const name = `Pli ${Date.now()}`;
    const id = await testPins.create(diver.token, { name, type: "wreck", at: STACK });
    await page.goto(`/?pin=${id}`);
    await showWholeSheet(page, name);
    await startPlacement(page);
    await expectTipOnCentre(page);
  } finally {
    await diver.close();
  }
});

test("shows no depth off the bathymetry and still opens the form", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(LAND, 16)));
    const card = await startPlacement(page);
    await expect(card).toContainText(`${fr.readout.depth} ${fr.readout.noDepth}`);
    await cardPosition(page);

    await confirmPlacement(page);
    await expect(page.getByLabel(fr.editor.depth, { exact: true })).toHaveValue("");
  } finally {
    await diver.close();
  }
});

test("shows the position before the depth read ends", async ({ browser }, testInfo) => {
  const spot = SPOTS.depthTap[sizeOf(testInfo)];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(spot, 16)));
    await page.waitForLoadState("networkidle");
    const held: Route[] = [];
    let released = false;
    await page.route(/depth\.pmtiles/, (route) =>
      released ? route.continue() : void held.push(route),
    );

    const card = await startPlacement(page);
    await expect.poll(() => held.length).toBeGreaterThan(0);
    await expect(card).toContainText(fr.readout.coordinates);
    await expect(card).not.toContainText(fr.readout.depth);

    released = true;
    for (const route of held) await route.continue();
    await expect(card).toContainText(/Profondeur \d+,\d m/);
  } finally {
    await diver.close();
  }
});

test("keeps the card clear of the map credits and buttons", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    const card = await startPlacement(page);
    await expect(card).toContainText(fr.readout.coordinates);
    await expectClearAtEverySize(page, card, expectClearOfMapCorners);
  } finally {
    await diver.close();
  }
});

test("places nothing and reads no depth on a tap", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    const card = await startPlacement(page);
    await tapAt(page, SPOTS.depthTap[sizeOf(testInfo)]);
    await page.waitForTimeout(500);

    await expect(page.locator(".tap-marker")).toHaveCount(0);
    await expect(card).toBeVisible();
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("places a new pin over an existing marker", async ({ browser, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const spot = SPOTS.create[size];
  const name = `Dessous ${size} ${Date.now()}`;
  const other = await openAsDiver(browser, testInfo, "b");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testPins.create(other.token, { name, type: "wreck", at: spot });
    await page.goto(viewLink(viewAt(spot, 16)));
    const marker = page
      .locator(".map-area")
      .getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
    await expect(marker).toBeVisible();
    await startPlacement(page);
    const before = await cardPosition(page);

    // The drag starts on the marker and must move the map, not open the pin.
    await dragMap(page, -80, 0);
    await expect.poll(async () => (await cardPosition(page)).e - before.e).toBeGreaterThan(20);
    await confirmPlacement(page);
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
    await expect(page.getByRole("heading", { name })).toHaveCount(0);
  } finally {
    await diver.close();
    await other.close();
  }
});

test("moves the map with the keyboard under the pin", async ({ browser }, testInfo) => {
  test.skip(sizeOf(testInfo) !== "desktop", "The keyboard is a desktop gesture");
  const spot = SPOTS.depthTap.desktop;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(spot, 16)));
    const card = await startPlacement(page);
    const confirm = card.getByRole("button", { name: fr.placement.confirm });
    await expect(confirm).toBeFocused();
    const before = await cardPosition(page);

    await page.locator(".maplibregl-canvas").focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => (await cardPosition(page)).e - before.e).toBeGreaterThan(20);

    for (
      let tabs = 0;
      tabs < 12 && !(await confirm.evaluate((el) => el === document.activeElement));
      tabs += 1
    ) {
      await page.keyboard.press("Tab");
    }
    await expect(confirm).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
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
    await page.goto(viewLink(viewAt(spot, 16)));
    await page.waitForLoadState("networkidle");
    // Hold the depth data: on a slow connection the form waits for the tile.
    const held: Route[] = [];
    let released = false;
    await page.route(/depth\.pmtiles/, (route) =>
      released ? route.continue() : void held.push(route),
    );

    const card = await startPlacement(page);
    await card.getByRole("button", { name: fr.placement.confirm }).click();
    await expect.poll(() => held.length).toBeGreaterThan(0);
    await card.getByRole("button", { name: fr.placement.cancel }).click();
    await page.getByRole("button", { name: fr.pins.add }).click();

    released = true;
    for (const route of held) await route.continue();
    await page.waitForLoadState("networkidle");
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toHaveCount(0);
    await expect(page.getByRole("region", { name: fr.placement.label })).toBeVisible();

    await confirmPlacement(page);
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
  } finally {
    await diver.close();
  }
});

async function expectPlacementEnded(page: Page): Promise<void> {
  await expect(page.getByRole("region", { name: fr.placement.label })).toHaveCount(0);
  await expect(page.locator(".placement-pin")).toHaveCount(0);
  await expect(
    page.locator(".map-area").getByRole("button", { name: fr.editor.draftMarker }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: fr.pins.add })).toBeFocused();
}

test("cancels with Annuler", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    const card = await startPlacement(page);
    await card.getByRole("button", { name: fr.placement.cancel }).click();
    await expectPlacementEnded(page);
  } finally {
    await diver.close();
  }
});

test("cancels with Escape", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await startPlacement(page);
    await page.keyboard.press("Escape");
    await expectPlacementEnded(page);
  } finally {
    await diver.close();
  }
});

test("goes back to the list when the form is cancelled", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(SPOTS.create[sizeOf(testInfo)], 16)));
    await startPlacement(page);
    await confirmPlacement(page);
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
  // The session is known once the header offers to sign in.
  await expect(page.getByRole("link", { name: fr.auth.signIn })).toBeVisible();
  await expect(page.getByRole("button", { name: fr.pins.add })).toHaveCount(0);
});
