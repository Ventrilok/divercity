import { fr } from "../src/i18n/fr";
import { formatDay } from "../src/lib/format";
import type { Page } from "@playwright/test";
import { openAsDiver, sizeOf, type Size } from "./divers";
import { expect, test, type TestSites } from "./fixtures";
import { pinIdByName, pseudonymOf } from "./pins-api";
import {
  addButtonOf,
  addressCentre,
  chooseAdd,
  distanceM,
  placementForm,
  settledPosition,
  startPlacement,
  stillCentre,
  tabUntilFocused,
} from "./placement";
import {
  dragMap,
  mapBox,
  readWgs84AsLv95,
  screenPositionInView,
  viewAt,
  viewLink,
} from "./pointer";
import { NEW_SITE_SPOTS, SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// Opens the map on the spot of the size and adds a pin: its form opens at once, its point under the fixed pin.
async function placePin(page: Page, size: Size): Promise<void> {
  await page.goto(viewLink(viewAt(SPOTS.create[size], 16)));
  await startPlacement(page);
}

// The test site of a pin placed on the spot of its size: south of it, out of the way of the pin and of the map's
// moves, and nearer than any other site, so the pin goes there.
const BESIDE_SOUTH_M = 150;

async function siteBeside(testSites: TestSites, token: string, size: Size): Promise<string> {
  const name = `Sur place ${size} ${Date.now()}`;
  const spot = SPOTS.create[size];
  await testSites.create(token, { name, at: { e: spot.e, n: spot.n - BESIDE_SOUTH_M } });
  return name;
}

// The test site north of the pin, the nearest within 1 km.
const NORTH_SITE_M = 400;
// A second test site south of the pin, farther than the first: it is the nearest once the point goes SOUTH_M south,
// where the first is still within 1 km.
const SOUTH_SITE_M = 900;
const SOUTH_M = 300;

const siteField = (page: Page) => page.getByRole("combobox", { name: fr.editor.site, exact: true });

test("creates a pin with the depth read on the map", async ({
  browser,
  request,
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Création ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    const site = await siteBeside(testSites, diver.token, size);
    await page.goto("/");
    // A form cancelled earlier must not hand the keyboard back to "Add a pin" after the save.
    await startPlacement(page);
    await page.getByRole("button", { name: fr.editor.cancel }).click();
    await placePin(page, size);
    // The point follows the map, and the pin is saved where the map's centre ends.
    await dragMap(page, 30, 0);
    const placed = await settledPosition(page);
    await expect.poll(() => distanceM(addressCentre(page), placed)).toBeLessThanOrEqual(3);

    const panel = page.locator(".pin-sheet");
    // The test site is the nearest to the spot: the pin goes there unless the diver says otherwise.
    await expect(siteField(page).locator("option:checked")).toHaveText(site);
    await expect(page.getByLabel(fr.editor.depth, { exact: true })).toHaveValue(/^\d+,\d$/);
    await expect(page.getByRole("radio", { name: fr.editor.model })).toBeChecked();
    await page.getByLabel(fr.editor.name, { exact: true }).fill(name);
    await page
      .getByRole("combobox", { name: fr.editor.type })
      .selectOption({ label: fr.pinTypes.wreck });
    await page.getByLabel(fr.editor.note, { exact: true }).fill("Bouée jaune");
    await page.getByRole("button", { name: fr.editor.save }).click();

    const title = panel.getByRole("heading", { level: 3, name });
    await expect(title).toBeFocused();
    await expect(panel.getByText(fr.depthSources.model)).toBeVisible();
    const author = await pseudonymOf(request, diver.token);
    await expect(
      panel.getByText(fr.pins.modified(formatDay(new Date().toISOString(), "fr-CH"), author)),
    ).toBeVisible();
    await expect(
      page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` }),
    ).toBeVisible();
    const saved = readWgs84AsLv95((await panel.locator(".pin-fact-position").textContent()) ?? "");
    expect(distanceM(saved, placed)).toBeLessThanOrEqual(1);
  } finally {
    // Whatever the outcome, a pin that was saved is removed after the test.
    await pinIdByName(request, diver.token, name).then(
      (id) => testPins.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});

test("shows the saved pin even when the pins cannot be read again", async ({
  browser,
  request,
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Relecture ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await siteBeside(testSites, diver.token, size);
    await placePin(page, size);
    await page.getByLabel(fr.editor.name, { exact: true }).fill(name);
    await page
      .getByRole("combobox", { name: fr.editor.type })
      .selectOption({ label: fr.pinTypes.statue });
    // The write goes through; every read of the pins after it fails at once (a 500 is not retried).
    const pinsRequests = /\/rest\/v1\/pins\?/;
    await page.route(pinsRequests, (route) =>
      route.request().method() === "GET"
        ? route.fulfill({ status: 500, json: { message: "unavailable" } })
        : route.continue(),
    );
    let failedReads = 0;
    page.on("response", (response) => {
      if (pinsRequests.test(response.url()) && response.status() === 500) failedReads += 1;
    });
    await page.getByRole("button", { name: fr.editor.save }).click();
    // Both lists were asked again, the live pins and "Mes suppressions", and neither could be read.
    await expect.poll(() => failedReads).toBeGreaterThanOrEqual(2);

    const panel = page.locator(".pin-sheet");
    await expect(panel.getByRole("heading", { level: 3, name })).toBeVisible();
    const map = page.locator(".map-area");
    await expect(map.getByRole("button", { name: `${name}, ${fr.pinTypes.statue}` })).toBeVisible();
    await expect(map.getByText(fr.pins.loadFailed)).toHaveCount(0);
  } finally {
    await pinIdByName(request, diver.token, name).then(
      (id) => testPins.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});

test("chooses the nearest site as the point moves, until the diver chooses one", async ({
  browser,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const north = `Loin ${size} ${stamp}`;
  const south = `Loin sud ${size} ${stamp}`;
  const spot = NEW_SITE_SPOTS[size];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testSites.create(diver.token, {
      name: north,
      at: { e: spot.e, n: spot.n + NORTH_SITE_M },
    });
    await testSites.create(diver.token, {
      name: south,
      at: { e: spot.e, n: spot.n - SOUTH_SITE_M },
    });
    const view = viewAt(spot, 15);
    await page.goto(viewLink(view));
    await startPlacement(page);
    const chosen = siteField(page).locator("option:checked");
    await expect(chosen).toHaveText(north);
    // A site is made on the map, not from the pin's form.
    await expect(siteField(page).locator("option", { hasText: "Nouveau site" })).toHaveCount(0);

    // Slid up, the map brings a point farther south under the pin: the south site is now the nearest.
    const map = await mapBox(page);
    const below = screenPositionInView({ e: spot.e, n: spot.n - SOUTH_M }, map, view);
    const up = map.y + map.height / 2 - below.y;
    await dragMap(page, 0, up);
    await expect(chosen).toHaveText(south);

    // Once the diver chooses a site, it stays as the point moves.
    await siteField(page).selectOption({ label: north });
    await dragMap(page, 0, -up);
    await settledPosition(page);
    await expect(chosen).toHaveText(north);
  } finally {
    await diver.close();
  }
});

test("says to make a site on the map first when there is none to choose", async ({
  browser,
}, testInfo) => {
  // Named as a test pin, so the next run's setup removes it should the form ever send it.
  const name = `Sans site ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    // The sites cannot be read: the form has no site to offer.
    await page.route(
      (url) => url.pathname.endsWith("/rest/v1/sites"),
      (route) => route.fulfill({ status: 500, json: { message: "unavailable" } }),
    );
    await page.goto("/");
    await placePin(page, sizeOf(testInfo));
    await expect(siteField(page).locator("option:checked")).toHaveText(fr.editor.chooseSite);
    await expect(page.getByText(fr.editor.noSite)).toBeVisible();
    await page.getByLabel(fr.editor.name, { exact: true }).fill(name);
    await page
      .getByRole("combobox", { name: fr.editor.type })
      .selectOption({ label: fr.pinTypes.other });
    await page.getByRole("button", { name: fr.editor.save }).click();
    // Nothing is sent: the form stays, as typed.
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
    await expect(page.getByLabel(fr.editor.name, { exact: true })).toHaveValue(name);
    expect(
      await siteField(page).evaluate(
        (select) => select instanceof HTMLSelectElement && select.validity.valid,
      ),
    ).toBe(false);
  } finally {
    await diver.close();
  }
});

test("marks a typed depth as measured", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await placePin(page, sizeOf(testInfo));
    const depth = page.getByLabel(fr.editor.depth, { exact: true });
    const model = page.getByRole("radio", { name: fr.editor.model });
    const measured = page.getByRole("radio", { name: fr.editor.measured });

    // Emptying a field still waiting for its suggestion changes nothing, and the digits would follow the suggestion.
    await expect(depth).toHaveValue(/^\d+,\d$/);
    // Typed key by key: a comma must not be dropped on the way, or 21,4 would become 214.
    await depth.fill("");
    await depth.pressSequentially("21,4");
    await expect(depth).toHaveValue("21,4");
    await expect(measured).toBeChecked();
    await expect(model).not.toBeChecked();
    expect(
      await depth.evaluate((input) => input instanceof HTMLInputElement && input.validity.valid),
    ).toBe(true);

    // The browser must really apply the format: a depth under a tenth is refused.
    await depth.fill("0");
    expect(
      await depth.evaluate((input) => input instanceof HTMLInputElement && input.validity.valid),
    ).toBe(false);

    await depth.fill("");
    await expect(measured).not.toBeChecked();
    await expect(model).not.toBeChecked();
    await expect(measured).toBeDisabled();
    await expect(model).toBeDisabled();
  } finally {
    await diver.close();
  }
});

test("refuses an invisible character and keeps the input", async ({ browser }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Épave\u200b ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await placePin(page, size);
    const field = page.getByLabel(fr.editor.name, { exact: true });
    await field.fill(name);
    await page
      .getByRole("combobox", { name: fr.editor.type })
      .selectOption({ label: fr.pinTypes.other });
    await page.getByRole("button", { name: fr.editor.save }).click();

    await expect(page.getByRole("alert").filter({ hasText: fr.editor.refused })).toBeVisible();
    await expect(field).toHaveValue(name);
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("lets a diver add a pin with the keyboard alone", async ({
  browser,
  request,
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Clavier ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await siteBeside(testSites, diver.token, size);
    await page.goto(viewLink(viewAt(SPOTS.create[size], 16)));
    await addButtonOf(page).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: fr.add.pin, exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeFocused();
    await placementForm(page);
    const start = await stillCentre(page);

    // Back to the map, whose arrow keys slide it under the pin, then forward to the name and the type.
    await tabUntilFocused(page, page.locator(".maplibregl-canvas"), "Shift+Tab");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => distanceM(addressCentre(page), start)).toBeGreaterThan(50);
    const centre = await stillCentre(page);
    const nameField = page.getByLabel(fr.editor.name, { exact: true });
    await tabUntilFocused(page, nameField, "Tab");
    await page.keyboard.type(name);
    await page.keyboard.press("Tab");
    const type = page.getByRole("combobox", { name: fr.editor.type });
    await expect(type).toBeFocused();
    // The list of types is the browser's own: its keys are not this site's to test, and headless browsers ignore them.
    await type.selectOption({ label: fr.pinTypes.wreck });
    await page.keyboard.press("Shift+Tab");
    await expect(nameField).toBeFocused();
    await page.keyboard.press("Enter");

    const panel = page.locator(".pin-sheet");
    await expect(panel.getByRole("heading", { level: 3, name })).toBeFocused();
    const saved = readWgs84AsLv95((await panel.locator(".pin-fact-position").textContent()) ?? "");
    expect(distanceM(saved, centre)).toBeLessThanOrEqual(3);
  } finally {
    await pinIdByName(request, diver.token, name).then(
      (id) => testPins.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});

test("opens the form of a new pin from « + Ajouter » on the map", async ({ browser }, testInfo) => {
  const size = sizeOf(testInfo);
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    // An orange « + » at the foot of a phone's tools, a pill with its word left of them on a wider map.
    const tools = page.locator(".maplibregl-ctrl-top-right");
    const add = tools.getByRole("button", { name: fr.add.button, exact: true });
    await expect(add).toBeVisible();
    const box = await add.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.width ?? 0)[size === "phone" ? "toBe" : "toBeGreaterThan"](44);
    await expect(page.getByRole("banner").getByRole("button", { name: fr.add.button })).toHaveCount(
      0,
    );
    await expect(
      page.locator(".pins-panel").getByRole("button", { name: fr.add.button }),
    ).toHaveCount(0);
    await chooseAdd(page, fr.add.pin);
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeFocused();
    await expect(add).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("shows no add button to a visitor", async ({ page }) => {
  await page.goto("/");
  // The session is known once the header offers to sign in.
  await expect(page.getByRole("link", { name: fr.auth.signIn })).toBeVisible();
  await expect(addButtonOf(page)).toHaveCount(0);
});

test("draws the depth source choices in the accent", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await placePin(page, sizeOf(testInfo));
    const radio = page.getByRole("radio", { name: fr.editor.model });
    expect(await radio.evaluate((element) => getComputedStyle(element).accentColor)).toBe(
      "rgb(255, 122, 26)",
    );
  } finally {
    await diver.close();
  }
});
