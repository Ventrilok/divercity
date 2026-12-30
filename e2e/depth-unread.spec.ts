import type { Browser, Page, Route, TestInfo } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test, type TestPins } from "./fixtures";
import { chooseType, editChosenPin, openPinSheet, openSavedCard, sheetDepth } from "./panel";
import { pinIdByName } from "./pins-api";
import {
  depthField,
  distanceM,
  formDepth,
  formPosition,
  placementForm,
  settledPosition,
  startPlacement,
  chooseOwnSite,
} from "./placement";
import { viewAt, viewLink } from "./pointer";
import { DEPTH_POINTS, SPOTS, STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";
import { expectLakeTilesServed } from "./tiles";

const LAKES = /\/rest\/v1\/lakes\?/;
const READ = /^\d+ m$/;
// The Supabase client retries a failed read with growing pauses, and the form gives up after 10 seconds.
const FAILED = { timeout: 20_000 };

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
  await expectLakeTilesServed(request);
});

type Placing = "new" | "moved";

/** A new pin's form, or that of a pin whose depth is 150 m after « Déplacer », its point following the map. */
async function openPlacing(page: Page, placing: Placing, name: string): Promise<void> {
  if (placing === "new") {
    await page.goto(viewLink(viewAt(STACK, 16)));
    await startPlacement(page);
    return;
  }
  await openPinSheet(page, name);
  await editChosenPin(page, name);
  await expect(formDepth(page)).toHaveText("150 m");
  await page.getByRole("button", { name: fr.editor.move }).click();
  await placementForm(page);
}

async function openWithPin(browser: Browser, testInfo: TestInfo, testPins: TestPins, name: string) {
  const preparer = await openAsDiver(browser, testInfo, "f");
  await testPins.create(preparer.token, { name, type: "wreck", at: STACK, depthM: 150 });
  await preparer.close();
  return openAsDiver(browser, testInfo, "a");
}

const retryOf = (page: Page) =>
  page.locator(".pin-editor").getByRole("button", { name: fr.pins.retry });

for (const placing of ["new", "moved"] as const) {
  test(`shows the depth of a ${placing} pin once the list of lakes arrives, the map still`, async ({
    browser,
    testPins,
  }, testInfo) => {
    const name = `Lacs lents ${placing} ${sizeOf(testInfo)} ${Date.now()}`;
    const diver = await openWithPin(browser, testInfo, testPins, name);
    const { page } = diver;
    try {
      const held: Route[] = [];
      await page.route(LAKES, (route) => void held.push(route));
      await openPlacing(page, placing, name);
      const before = await settledPosition(page);
      await expect(formDepth(page)).toHaveText(fr.editor.depthReading);

      for (const route of held) await route.continue();
      await expect(formDepth(page)).toHaveText(READ);
      await expect(formDepth(page)).not.toHaveText("150 m");
      // « Déplacer » may still be sliding the pin under the mark.
      await expect
        .poll(async () => distanceM(await formPosition(page), before))
        .toBeLessThanOrEqual(1);
    } finally {
      await diver.close();
    }
  });

  test(`reads the depth of a ${placing} pin again after the list of lakes failed`, async ({
    browser,
    testPins,
  }, testInfo) => {
    const name = `Lacs perdus ${placing} ${sizeOf(testInfo)} ${Date.now()}`;
    const diver = await openWithPin(browser, testInfo, testPins, name);
    const { page } = diver;
    try {
      await page.route(LAKES, (route) => route.abort());
      await openPlacing(page, placing, name);
      await expect(formDepth(page)).toHaveText(fr.editor.depthUnread, FAILED);
      const line = page.locator(".pin-editor .card-depth");
      await expect(line.getByRole("status")).toHaveText(fr.editor.depthUnread);

      await page.unroute(LAKES);
      await retryOf(page).focus();
      await page.keyboard.press("Enter");
      await expect(line).toBeFocused();
      await expect(formDepth(page)).toHaveText(READ);
      await expect(retryOf(page)).toHaveCount(0);
    } finally {
      await diver.close();
    }
  });
}

test("ignores a water body without a depth map", async ({ browser }, testInfo) => {
  const json = [
    { id: "doubs", name: "Doubs", tiles_url: null, bounds: null },
    { id: "neuchatel", name: "Lac de Neuchâtel", tiles_url: "/tiles/neuchatel", bounds: null },
  ];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    const files: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes(".pmtiles")) files.push(new URL(request.url()).pathname);
    });
    await page.route(LAKES, (route) => route.fulfill({ json }));
    // Off every lake, a map that could not be read would say so in place of the field.
    await page.goto(viewLink(viewAt(DEPTH_POINTS.north, 16)));
    await startPlacement(page);
    await expect(depthField(page)).toBeVisible();

    await page.goto(viewLink(viewAt(DEPTH_POINTS.deep, 16)));
    await startPlacement(page);
    await expect(formDepth(page)).toHaveText(READ);
    expect(files.length).toBeGreaterThan(0);
    expect(files.filter((path) => !path.startsWith("/tiles/neuchatel/"))).toEqual([]);
  } finally {
    await diver.close();
  }
});

test("saves a pin without a depth after a failed read, then gives it one with « Modifier »", async ({
  browser,
  request,
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const spot = SPOTS.create[size];
  const name = `Sans profondeur ${size} ${Date.now()}`;
  const site = `Site sans profondeur ${size} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "f");
  await testSites.create(preparer.token, {
    name: site,
    at: { e: spot.e, n: spot.n - 150 },
  });
  await preparer.close();
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.route(LAKES, (route) => route.abort());
    await page.goto(viewLink(viewAt(spot, 16)));
    await startPlacement(page);
    await chooseOwnSite(page, site);
    await page.getByLabel(fr.editor.name, { exact: true }).fill(name);
    await chooseType(page, fr.pinTypes.wreck);
    await expect(formDepth(page)).toHaveText(fr.editor.depthUnread, FAILED);
    await page.getByRole("button", { name: fr.editor.save }).click();
    await openSavedCard(page, name);
    await expect(sheetDepth(page)).toHaveText(fr.pins.noDepth);

    await page.unroute(LAKES);
    await openPinSheet(page, name);
    await editChosenPin(page, name);
    await expect(formDepth(page)).toHaveText(READ);
    const depth = await formDepth(page).innerText();
    await page.getByRole("button", { name: fr.editor.save }).click();
    await expect(sheetDepth(page)).toHaveText(depth);
  } finally {
    await pinIdByName(request, diver.token, name).then(
      (id) => testPins.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});

test("keeps the depth of a pin when only its note changes", async ({
  browser,
  testPins,
}, testInfo) => {
  const name = `Garde ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openWithPin(browser, testInfo, testPins, name);
  const { page } = diver;
  try {
    await openPinSheet(page, name);
    await editChosenPin(page, name);
    await page.getByLabel(fr.editor.note, { exact: true }).fill("Bouée jaune");
    await page.getByRole("button", { name: fr.editor.save }).click();
    await expect(page.locator(".pin-sheet").getByText("Bouée jaune")).toBeVisible();
    await expect(sheetDepth(page)).toHaveText("150 m");
  } finally {
    await diver.close();
  }
});
