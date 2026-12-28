import type { Page, Route } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { expectClearOfMapCorners } from "./layout";
import { chooseType, openSavedCard, sheetDepth } from "./panel";
import { pinIdByName } from "./pins-api";
import {
  addButtonOf,
  addressCentre,
  distanceM,
  depthField,
  formDepth,
  formPosition,
  settledPosition,
  startPlacement,
  chooseOwnSite,
} from "./placement";
import { dragMap, mapBox, tapInView, viewAt, viewLink } from "./pointer";
import { SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

// On the shore at Boudry, outside the depth data.
const LAND: Lv95 = { e: 2_556_800, n: 1_200_400 };
// The tapped point, east of the centre: about 50 px at zoom 16, on the map at every size and clear of its tools.
const TAP_EAST_M = 40;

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

test("opens the form at once, at the point under the pin at the centre", async ({
  browser,
}, testInfo) => {
  const spot = SPOTS.depthTap[sizeOf(testInfo)];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(spot, 16)));
    const form = await startPlacement(page);
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeFocused();
    await expect(addButtonOf(page)).toHaveCount(0);
    await expect(formDepth(page)).toHaveText(/^\d+ m$/);
    expect(distanceM(await settledPosition(page), spot)).toBeLessThanOrEqual(10);
    await expectTipOnCentre(page);
    const position = form.locator(".position-value");
    expect(await position.evaluate((e) => getComputedStyle(e).fontFamily)).toContain(
      "JetBrains Mono",
    );
  } finally {
    await diver.close();
  }
});

test("moves the point and its depth as the map is dragged", async ({ browser }, testInfo) => {
  const spot = SPOTS.depthTap[sizeOf(testInfo)];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(spot, 15)));
    await startPlacement(page);
    const before = await settledPosition(page);
    const depthBefore = await formDepth(page).innerText();

    await dragMap(page, -80, 0);
    await expect.poll(async () => (await formPosition(page)).e - before.e).toBeGreaterThan(50);
    await expect(formDepth(page)).not.toHaveText(depthBefore);
    await expect(formDepth(page)).toHaveText(/^\d+ m$/);
    // The point is the one under the pin at the centre of the map.
    const after = await settledPosition(page);
    await expect.poll(() => distanceM(addressCentre(page), after)).toBeLessThanOrEqual(3);
    await expectTipOnCentre(page);
  } finally {
    await diver.close();
  }
});

test("brings a tapped point under the pin, and opens no pin there", async ({
  browser,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const spot = SPOTS.create[size];
  const target = { e: spot.e + TAP_EAST_M, n: spot.n };
  const name = `Dessous ${size} ${Date.now()}`;
  const other = await openAsDiver(browser, testInfo, "b");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testPins.create(other.token, { name, type: "wreck", at: target });
    const view = viewAt(spot, 16);
    await page.goto(viewLink(view));
    const marker = page
      .locator(".map-area")
      .getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
    await expect(marker).toBeVisible();
    await startPlacement(page);

    // The tap lands on the other pin's marker: the map comes to it, and its sheet does not open.
    await tapInView(page, target, view);
    await expect
      .poll(async () => distanceM(await formPosition(page), target))
      .toBeLessThanOrEqual(5);
    await expect(page.getByRole("heading", { level: 3, name })).toHaveCount(0);
    await expect(page.locator(".tap-marker")).toHaveCount(0);

    // A drag that starts on the marker slides the map.
    const before = await settledPosition(page);
    await dragMap(page, -80, 0);
    await expect.poll(async () => (await formPosition(page)).e - before.e).toBeGreaterThan(20);
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
    await expect(page.getByRole("heading", { level: 3, name })).toHaveCount(0);
  } finally {
    await diver.close();
    await other.close();
  }
});

test("keeps the pin's point on the centre when the panel folds", async ({ browser }, testInfo) => {
  test.skip(sizeOf(testInfo) === "desktop", "The desktop panel never folds");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(SPOTS.depthTap[sizeOf(testInfo)], 16)));
    await startPlacement(page);
    const before = await settledPosition(page);
    await page.locator(".pins-toggle").click();
    await expect(page.locator(".pins-panel")).toHaveAttribute("data-open", "false");
    await expectTipOnCentre(page);
    await page.locator(".pins-toggle").click();
    expect(distanceM(await settledPosition(page), before)).toBeLessThanOrEqual(2);
  } finally {
    await diver.close();
  }
});

test("keeps the credit clear of the tools on a short phone", async ({ browser }, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    for (const size of [
      { width: 375, height: 667 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(size);
      await page.goto(viewLink(viewAt(SPOTS.depthTap.phone, 16)));
      await startPlacement(page);
      const tools = await page.locator(".maplibregl-ctrl-group:visible").all();
      expect(tools.length).toBeGreaterThan(0);
      for (const tool of [...tools, page.locator(".type-filter-button")]) {
        await expectClearOfMapCorners(page, tool);
      }
    }
  } finally {
    await diver.close();
  }
});

test("offers a field for the depth off the bathymetry", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(LAND, 16)));
    await startPlacement(page);
    await settledPosition(page);
    await expect(depthField(page)).toHaveValue("");
    await expect(formDepth(page)).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

// Holds the depth data in the browser: on a slow connection the depth comes after the position.
async function holdDepthTiles(page: Page) {
  const held: Route[] = [];
  let released = false;
  await page.route(/depth\.pmtiles/, (route) =>
    released ? route.continue() : void held.push(route),
  );
  return {
    held,
    release: async () => {
      released = true;
      for (const route of held) await route.continue();
    },
  };
}

test("shows the position before the depth read ends", async ({ browser }, testInfo) => {
  const spot = SPOTS.depthTap[sizeOf(testInfo)];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(spot, 16)));
    await page.waitForLoadState("networkidle");
    const tiles = await holdDepthTiles(page);

    await startPlacement(page);
    await expect.poll(() => tiles.held.length).toBeGreaterThan(0);
    expect(distanceM(await formPosition(page), spot)).toBeLessThanOrEqual(10);
    await expect(formDepth(page)).toHaveText(fr.editor.depthReading);

    await tiles.release();
    await expect(formDepth(page)).toHaveText(/^\d+ m$/);
  } finally {
    await diver.close();
  }
});

test("waits for the depth before it saves", async ({
  browser,
  request,
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const spot = SPOTS.create[size];
  const name = `Attente ${size} ${Date.now()}`;
  const site = `Site attente ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testSites.create(diver.token, {
      name: site,
      at: { e: spot.e, n: spot.n - 150 },
    });
    await page.goto(viewLink(viewAt(spot, 16)));
    await page.waitForLoadState("networkidle");
    const tiles = await holdDepthTiles(page);
    let written = 0;
    page.on("request", (sent) => {
      if (sent.method() === "POST" && sent.url().includes("/rest/v1/pins")) written += 1;
    });
    await startPlacement(page);
    await chooseOwnSite(page, site);
    await expect.poll(() => tiles.held.length).toBeGreaterThan(0);
    await page.getByLabel(fr.editor.name, { exact: true }).fill(name);
    await chooseType(page, fr.pinTypes.wreck);
    const save = page.getByRole("button", { name: fr.editor.save });
    await save.click();
    await expect(save).toBeDisabled();
    expect(written).toBe(0);

    await tiles.release();
    await openSavedCard(page, name);
    await expect(sheetDepth(page)).toHaveText(/^\d+ m$/);
    expect(written).toBe(1);
  } finally {
    await pinIdByName(request, diver.token, name).then(
      (id) => testPins.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});

test("says a depth that never comes is unread, then shows it if it comes late", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(SPOTS.depthTap[sizeOf(testInfo)], 16)));
    await page.waitForLoadState("networkidle");
    const tiles = await holdDepthTiles(page);
    await startPlacement(page);
    await expect(formDepth(page)).toHaveText(fr.editor.depthReading);
    await expect(formDepth(page)).toHaveText(fr.editor.depthUnread, { timeout: 15_000 });

    await tiles.release();
    await expect(formDepth(page)).toHaveText(/^\d+ m$/);
  } finally {
    await diver.close();
  }
});

test("opens no form when a depth read ends after the form was cancelled", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(SPOTS.create[sizeOf(testInfo)], 16)));
    await page.waitForLoadState("networkidle");
    const tiles = await holdDepthTiles(page);
    await startPlacement(page);
    await expect.poll(() => tiles.held.length).toBeGreaterThan(0);
    await page.getByRole("button", { name: fr.editor.cancel }).click();

    await tiles.release();
    await page.waitForLoadState("networkidle");
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    await expect(page.locator(".pin-editor")).toHaveCount(0);
    await expect(page.locator(".placement-pin")).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("closes the form with « Annuler »", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(SPOTS.create[sizeOf(testInfo)], 16)));
    await startPlacement(page);
    await page.getByRole("button", { name: fr.editor.cancel }).click();

    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toHaveCount(0);
    await expect(page.locator(".placement-pin")).toHaveCount(0);
    await expect(addButtonOf(page)).toBeFocused();
  } finally {
    await diver.close();
  }
});

test("offers no placement to a visitor", async ({ page }) => {
  await page.goto("/");
  // The session is known once the header offers to sign in.
  await expect(page.getByRole("link", { name: fr.auth.signIn })).toBeVisible();
  await expect(addButtonOf(page)).toHaveCount(0);
});
