import type { Locator, Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { lv95ToWgs84, type Lv95 } from "../src/lib/coords";
import { distanceM } from "../src/lib/geodesy";
import { formatDay, formatDepthM } from "../src/lib/format";
import { NEAR_FROM_ZOOM } from "../src/map/site";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import {
  addButtonOf,
  addressCentre,
  chooseAdd,
  slideMap,
  stillCentre,
  tabUntilFocused,
} from "./placement";
import { expectClearOfMapCorners } from "./layout";
import {
  chosenSiteOf,
  editChosenPin,
  focusedName,
  openSavedCard,
  panelBeside,
  pinOnlyOf,
  showWholeSheet,
  siteCardOf,
} from "./panel";
import { dragMap, holdFinger, stillBox, tapInView, viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { pseudonymOf } from "./pins-api";
import { catchShare } from "./share";
import { siteIdByName, siteStateOf } from "./sites-api";
import { expectSupabaseRunning } from "./supabase";

// Open water 3 to 5 km south-east of Boudry, far from every other test's pins and touches; one site per screen
// size, as the sizes run at the same time.
const TEST_SITES = {
  phone: { e: 2_559_000, n: 1_197_500 },
  tablet: { e: 2_560_000, n: 1_197_500 },
  desktop: { e: 2_561_000, n: 1_197_500 },
} satisfies Record<string, Lv95>;
// The new entry point: north of the site, below the map's top controls on a phone, whose map sits above the panel.
const MOVED_NORTH_M = 100;
// A second tap while the move is being saved, east of the first.
const SECOND_TAP_EAST_M = 150;
// The pin of the test where a pin waits for a site's form: beside the site, on screen with it.
const PIN_WEST_M = 100;
// The pin whose form waits while a site is tapped: just south of it. The pin's name, beside it, would cover the site's
// label; north of the site, on a phone's short map, whose foot the pin reaches, the site would be out of it.
const PIN_SOUTH_M = 120;
// The pins of a site's sheet, away from that one.
const PINS_SOUTH_M = 100;
// Where the map opens, beside the site, in the test where choosing the site leaves the map still.
const BESIDE_EAST_M = 200;
// The other site of the taken-name test, out of the way of the first one's label.
const TAKEN_NORTH_M = 600;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

function siteMarker(page: Page, name: string) {
  return page.locator(".map-area").getByRole("button", { name, exact: true });
}

// The card under the pointer, the label's neighbour.
const sitePreviewOf = (page: Page, name: string) =>
  page
    .locator(".pin-marker-wrap")
    .filter({ has: page.locator(`.site-marker[aria-label="${name}"]`) })
    .locator(".pin-marker-preview");
// A site's whole sheet and its form, in the panel beside or below the map.
const siteSheetOf = (page: Page) => page.locator(".site-sheet");
// The number of the site's pins, a link to them, or the words that say there are none.
const sitePinsOf = (sheet: Locator) => sheet.locator(".sheet-tile", { hasText: fr.pins.title });
const siteFormOf = (page: Page) => page.locator(".site-form");
// The ring at the centre of the map while a site's entry follows the map.
const ringOf = (page: Page) => page.locator(".site-pick-centre");

// Waits until the map is still with its centre, the point under the ring, within 3 m of `point`.
async function expectCentreOn(page: Page, point: Lv95): Promise<void> {
  await expect
    .poll(() => distanceM(lv95ToWgs84(addressCentre(page)), lv95ToWgs84(point)))
    .toBeLessThan(3);
}

// Holds every change to a site in the browser until `release`; `sent` resolves once the first one is asked for.
async function holdSiteWrites(page: Page) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  let sent = () => {};
  const asked = new Promise<void>((resolve) => (sent = resolve));
  await page.route(
    (url) => url.pathname.endsWith("/rest/v1/sites"),
    async (route) => {
      if (route.request().method() === "PATCH") {
        sent();
        await released;
      }
      await route.continue();
    },
  );
  return { sent: asked, release };
}

// A site chosen on the map, then its short card pressed.
async function openSiteSheet(page: Page, name: string) {
  await siteMarker(page, name).click();
  await showWholeSheet(page, name);
  const sheet = siteSheetOf(page);
  await expect(sheet.getByRole("heading", { level: 3, name })).toBeFocused();
  return sheet;
}

test("names a site in the near view and shows its sheet to a visitor", async ({
  browser,
  page,
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const name = `Visite ${size} ${stamp}`;
  const at = TEST_SITES[size];
  const owner = await openAsDiver(browser, testInfo, "b");
  await owner.close();
  const siteId = await testSites.create(owner.token, { name, at, lakeId: "neuchatel" });
  await testPins.create(owner.token, {
    name: `Sur le site ${size} ${stamp}`,
    type: "wreck",
    at: { e: at.e, n: at.n - PINS_SOUTH_M },
    depthM: 18.5,
    siteId,
  });
  await page.goto(viewLink(viewAt(at, NEAR_FROM_ZOOM)));
  await expect(siteMarker(page, name)).toBeVisible();

  await page.goto(viewLink(viewAt(at, 16)));
  const sheet = await openSiteSheet(page, name);
  await expect(sheet.locator(".pin-type")).toHaveText(`${fr.sites.kind}, Lac de Neuchâtel`);
  await expect(sheet.locator(".sheet-info-row").first()).toHaveText("Lac de Neuchâtel");
  await expect(sheet).toContainText(fr.sites.deepestPin);
  await expect(sitePinsOf(sheet).getByRole("link")).toHaveText("1");
  await expect(sheet).toContainText(/Modifié le /);
  await expect(sheet.getByText(fr.pins.signInToEdit)).toBeVisible();
  for (const change of [fr.pins.edit, fr.pins.move, fr.pins.remove]) {
    await expect(sheet.getByRole("button", { name: change })).toHaveCount(0);
  }

  await sheet.getByRole("button", { name: fr.pins.close }).click();
  await expect(sheet).toHaveCount(0);
  await expect(siteMarker(page, name)).toBeFocused();
  await expect(addButtonOf(page)).toHaveCount(0);
});

test("shows a chosen site's short card below the map, or its whole sheet at once beside it, the map still", async ({
  browser,
  page,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Carte ${size} ${Date.now()}`;
  const at = TEST_SITES[size];
  const owner = await openAsDiver(browser, testInfo, "b");
  await owner.close();
  await testSites.create(owner.token, { name, at, lakeId: "neuchatel" });
  await page.goto(viewLink(viewAt({ e: at.e + BESIDE_EAST_M, n: at.n }, 15)));
  const dot = siteMarker(page, name).locator(".site-marker-dot");
  const start = await stillBox(dot);
  const expectStill = async () => {
    const now = await stillBox(dot);
    expect(Math.abs(now.x - start.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(now.y - start.y)).toBeLessThanOrEqual(2);
  };
  await siteMarker(page, name).click();
  const card = siteCardOf(page);
  const panel = page.getByRole("complementary", { name: fr.sites.panelLabel });
  const title = panel.locator(".site-sheet").getByRole("heading", { level: 3, name });
  if (panelBeside(size)) {
    // Beside the map, no short card: the whole sheet opens in the panel at once.
    await expect(title).toBeFocused();
    await expect(card).toHaveCount(0);
    await expectStill();
  } else {
    await expect(focusedName(page)).toHaveText(name);
    await expect(card).toContainText("Lac de Neuchâtel");
    await expect(card.getByRole("button", { name: fr.pins.edit })).toHaveCount(0);
    await expect(page.locator(".anchored-card")).toHaveCount(0);
    await expect(page.locator(".pins-panel")).toHaveCount(0);
    await expectStill();
    await expectClearOfMapCorners(page, card);

    // Pressed, the card gives way to the whole sheet in the panel.
    await showWholeSheet(page, name);
    await expect(title).toBeFocused();
    await expect(card).toHaveCount(0);
    // Folded again, the short card is back.
    const toggle = panel.locator(".pins-toggle");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).toHaveText(name);
    await toggle.click();
    await expect(card).toBeVisible();
  }
  // The cross lets the site go and gives the keyboard to its label.
  await chosenSiteOf(page).getByRole("button", { name: fr.pins.close }).click();
  await expect(chosenSiteOf(page)).toHaveCount(0);
  await expect(siteMarker(page, name)).toBeFocused();
});

test("shows a site's deepest pin, its pins, its description and its last editor", async ({
  browser,
  page,
  request,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const name = `Fiche ${size} ${stamp}`;
  const at = TEST_SITES[size];
  const owner = await openAsDiver(browser, testInfo, "b");
  await owner.close();
  const description = "Entrée par la plage.\nParking au port.";
  const siteId = await testSites.create(owner.token, { name, at, description });
  const south = { e: at.e, n: at.n - PINS_SOUTH_M };
  for (const [index, depthM] of [12.5, 31.2].entries()) {
    await testPins.create(owner.token, {
      name: `Fiche ${index} ${size} ${stamp}`,
      type: "wreck",
      at: south,
      depthM,
      siteId,
    });
  }
  await page.goto(viewLink(viewAt(at, 15)));
  const sheet = await openSiteSheet(page, name);
  await expect(sheet.locator(".sheet-tile-depth")).toHaveText(formatDepthM(31.2));
  await expect(sitePinsOf(sheet).getByRole("link")).toHaveAccessibleName(fr.sites.pinCount(2));
  // Shown as typed, its line break kept.
  const note = sheet.locator(".pin-note");
  expect(await note.evaluate((element) => element.textContent)).toBe(description);
  await expect(note).toHaveCSS("white-space", "pre-wrap");
  const pseudonym = await pseudonymOf(request, owner.token);
  const modified = fr.sites.modified(formatDay(new Date().toISOString(), "fr-CH"));
  await expect(sheet.locator(".pin-modified")).toHaveText(
    `${modified} ${fr.pinsPage.by(pseudonym)}`,
  );
});

test("says a site has neither pin nor depth, and offers no link", async ({
  browser,
  page,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Sans profondeur ${size} ${Date.now()}`;
  const at = TEST_SITES[size];
  const owner = await openAsDiver(browser, testInfo, "b");
  await owner.close();
  await testSites.create(owner.token, { name, at });
  await page.goto(viewLink(viewAt(at, 15)));
  // Its card says so, under the pointer beside the map, chosen below it.
  const depth = `${fr.sites.pinCount(0)}${fr.sites.noDepth}`;
  if (panelBeside(size)) {
    await siteMarker(page, name).hover();
    await expect(sitePreviewOf(page, name).locator(".card-depth")).toHaveText(depth);
  }
  await siteMarker(page, name).click();
  if (!panelBeside(size))
    await expect(siteCardOf(page).locator(".pin-summary-depth")).toHaveText(depth);
  await showWholeSheet(page, name);
  const sheet = siteSheetOf(page);
  await expect(sheet.locator(".sheet-tile-depth")).toHaveText(fr.sites.noDepth);
  await expect(sitePinsOf(sheet).locator(".sheet-tile-none")).toHaveText(fr.sites.pinCount(0));
  await expect(sitePinsOf(sheet).getByRole("link")).toHaveCount(0);
  await expect(sheet.getByRole("heading", { level: 4 })).toHaveText([
    fr.sites.gettingThere,
    fr.sites.emergency.title,
  ]);
});

test("refuses to delete a site that has pins", async ({
  browser,
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const name = `Occupé ${size} ${stamp}`;
  const at = TEST_SITES[size];
  const owner = await openAsDiver(browser, testInfo, "b");
  await owner.close();
  const siteId = await testSites.create(owner.token, { name, at });
  await testPins.create(owner.token, {
    name: `Sur le site ${size} ${stamp}`,
    type: "wreck",
    at: { e: at.e, n: at.n - PINS_SOUTH_M },
    siteId,
  });
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    await diver.page.goto(viewLink(viewAt(at, 15)));
    await expectReadyAsDiver(diver.page);
    const sheet = await openSiteSheet(diver.page, name);
    await sheet.getByRole("button", { name: fr.pins.remove }).click();
    await expect(sheet.getByText(fr.sites.confirmRemove)).toBeFocused();
    await sheet.getByRole("button", { name: fr.deletion.remove }).click();
    // At the foot, beside the question, which stays.
    const refusal = sheet.locator(".sheet-foot").getByRole("alert");
    await expect(refusal).toHaveText(fr.sites.inUse);
    await expect(refusal).toBeInViewport();
    await sheet.getByRole("button", { name: fr.deletion.keep }).click();
    await expect(refusal).toHaveCount(0);
    await expect(sheet.getByRole("button", { name: fr.pins.remove })).toBeFocused();
    await expect(siteMarker(diver.page, name)).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("lets a diver change a site's name, description and entry, and delete it", async ({
  browser,
  request,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const name = `Site ${size} ${stamp}`;
  const renamed = `Site renommé ${size} ${stamp}`;
  const description = "Mise à l'eau au ponton.\nAttention aux bateaux.";
  const at = TEST_SITES[size];
  const owner = await openAsDiver(browser, testInfo, "b");
  const id = await testSites.create(owner.token, { name, at });
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const view = viewAt(at, 15);
    await page.goto(viewLink(view));
    await expectReadyAsDiver(page);
    const sheet = await openSiteSheet(page, name);

    // « Modifier »: the name and the description, saved together; the entry stays put.
    await sheet.getByRole("button", { name: fr.pins.edit }).click();
    const form = siteFormOf(page);
    await expect(form.getByRole("heading", { level: 3, name: fr.sites.editTitle })).toBeFocused();
    await expect(ringOf(page)).toHaveCount(0);
    await form.getByLabel(fr.sites.name).fill(renamed);
    await form.getByLabel(fr.sites.description).fill(description);
    await form.getByRole("button", { name: fr.sites.save }).click();
    await expect(sheet.getByRole("heading", { level: 3, name: renamed })).toBeFocused();
    expect(await sheet.locator(".pin-note").evaluate((note) => note.textContent)).toBe(description);
    await expect(siteMarker(page, renamed)).toBeVisible();
    const changed = await siteStateOf(request, diver.token, id);
    expect([changed.name, changed.description]).toEqual([renamed, description]);

    // « Déplacer »: the entry follows the map under the ring, and the pin's tools go. « Annuler le déplacement »
    // puts it back.
    const target = { e: at.e, n: at.n + MOVED_NORTH_M };
    await sheet.getByRole("button", { name: fr.pins.edit }).click();
    await form.getByRole("button", { name: fr.editor.move }).click();
    await expect(form.getByRole("button", { name: fr.editor.moveCancel })).toBeFocused();
    await expect(form.getByText(fr.sites.movePrompt)).toBeVisible();
    await expect(ringOf(page)).toBeVisible();
    // The entry slides under the ring first.
    await expectCentreOn(page, at);
    await expect(addButtonOf(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: fr.measure.start })).toHaveCount(0);
    await tapInView(page, target, view);
    await expectCentreOn(page, target);
    await form.getByRole("button", { name: fr.editor.moveCancel }).click();
    await expect(ringOf(page)).toHaveCount(0);
    await form.getByRole("button", { name: fr.sites.save }).click();
    await expect(sheet.getByRole("heading", { level: 3, name: renamed })).toBeFocused();
    const kept = (await siteStateOf(request, diver.token, id)).entry;
    if (!kept) throw new Error("The site has no entry point");
    expect(distanceM(kept, lv95ToWgs84(at))).toBeLessThan(1);

    // Again, straight from the sheet: the map slides the entry back under the ring first. « Annuler » gives the sheet
    // back.
    const moveFromSheet = sheet.getByRole("button", { name: fr.pins.move });
    await moveFromSheet.click();
    await expect(ringOf(page)).toBeVisible();
    await form.getByRole("button", { name: fr.sites.cancel, exact: true }).click();
    await expect(sheet.getByRole("heading", { level: 3, name: renamed })).toBeFocused();
    await moveFromSheet.click();
    await expectCentreOn(page, at);
    await tapInView(page, target, view);
    await expectCentreOn(page, target);
    // The save is held while a second tap lands: that tap must not change the saved point.
    const held = await holdSiteWrites(page);
    await form.getByRole("button", { name: fr.sites.save }).click();
    await held.sent;
    await tapInView(page, { e: at.e + SECOND_TAP_EAST_M, n: target.n }, viewAt(target, 15));
    await expect(form.getByText(fr.sites.movePrompt)).toBeVisible();
    held.release();
    await expect(sheet.getByRole("heading", { level: 3, name: renamed })).toBeFocused();
    await expect(ringOf(page)).toHaveCount(0);
    const { entry } = await siteStateOf(request, diver.token, id);
    if (!entry) throw new Error("The site has no entry point");
    expect(distanceM(entry, lv95ToWgs84(target))).toBeLessThan(3);

    // « Supprimer » asks first.
    await sheet.getByRole("button", { name: fr.pins.remove }).click();
    await expect(sheet.getByText(fr.sites.confirmRemove)).toBeFocused();
    await sheet.getByRole("button", { name: fr.deletion.remove }).click();
    await expect(siteMarker(page, renamed)).toHaveCount(0);
    await expect(sheet).toHaveCount(0);
    expect((await siteStateOf(request, diver.token, id)).deleted).toBe(true);
  } finally {
    await diver.close();
    await owner.close();
  }
});

test("keeps the typed name when it is already taken on the lake", async ({
  browser,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const name = `Site ${size} ${stamp}`;
  const other = `Site voisin ${size} ${stamp}`;
  const at = TEST_SITES[size];
  const owner = await openAsDiver(browser, testInfo, "b");
  await testSites.create(owner.token, { name, at, lakeId: "neuchatel" });
  await testSites.create(owner.token, {
    name: other,
    at: { e: at.e, n: at.n + TAKEN_NORTH_M },
    lakeId: "neuchatel",
  });
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    await page.goto(viewLink(viewAt(at, 15)));
    await expectReadyAsDiver(page);
    const sheet = await openSiteSheet(page, name);
    await sheet.getByRole("button", { name: fr.pins.edit }).click();
    const form = siteFormOf(page);
    // Capitals do not make another name.
    const typed = other.toUpperCase();
    await form.getByLabel(fr.sites.name).fill(typed);
    await form.getByRole("button", { name: fr.sites.save }).click();

    await expect(form.getByRole("alert")).toHaveText(fr.sites.taken);
    await expect(form.getByLabel(fr.sites.name)).toHaveValue(typed);
    await expect(form.getByRole("button", { name: fr.sites.save })).toBeEnabled();
    // « Annuler » gives the sheet back, unchanged.
    await form.getByRole("button", { name: fr.sites.cancel }).click();
    await expect(siteSheetOf(page).getByRole("heading", { level: 3, name })).toBeFocused();
  } finally {
    await diver.close();
    await owner.close();
  }
});

const pinMarkerOf = (page: Page, name: string) =>
  page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });

// What opens a pin's menu: a long press on its drop on a touch screen, a right click with a mouse.
async function pressPinMarker(page: Page, name: string): Promise<void> {
  // The form that just opened may slide the map.
  const box = await stillBox(pinMarkerOf(page, name).locator(".pin-marker-shape"));
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  if (test.info().project.use.hasTouch) await holdFinger(page, at);
  else await page.mouse.click(at.x, at.y, { button: "right" });
}

test("asks to finish a site's form before a pin opens", async ({
  browser,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const at = TEST_SITES[size];
  const siteName = `Attente ${size} ${stamp}`;
  const pinName = `Avant ${size} ${stamp}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const siteId = await testSites.create(diver.token, { name: siteName, at });
    await testPins.create(diver.token, {
      name: pinName,
      type: "wreck",
      at: { e: at.e - PIN_WEST_M, n: at.n },
      siteId,
    });
    await catchShare(page, false);
    await page.goto(viewLink(viewAt(at, 15)));
    await expectReadyAsDiver(page);
    const sheet = await openSiteSheet(page, siteName);
    await sheet.getByRole("button", { name: fr.pins.edit }).click();
    await expect(addButtonOf(page)).toHaveCount(0);
    const notPinShown = async () => {
      await expect(page.getByText(fr.pins.finishEditing)).toBeVisible();
      await expect(siteFormOf(page)).toBeVisible();
      await expect(pinOnlyOf(page)).toHaveCount(0);
    };

    // « Partager » in the pin's menu is a tap on the pin: it only asks, and shares nothing.
    await pressPinMarker(page, pinName);
    const menu = page.getByRole("menu", { name: fr.mapMenu.pinLabel(pinName) });
    await menu.getByRole("menuitem", { name: fr.mapMenu.share }).click();
    await notPinShown();
    expect(await page.evaluate(() => Reflect.get(window, "shared"))).toBeUndefined();

    // With the keyboard: on a phone's short map, the notice lies over the pin.
    await pinMarkerOf(page, pinName).press("Enter");
    await notPinShown();
  } finally {
    await diver.close();
  }
});

test("asks to finish a pin's form before a site opens", async ({
  browser,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const at = TEST_SITES[size];
  const siteName = `Ensuite ${size} ${stamp}`;
  const pinName = `D'abord ${size} ${stamp}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const siteId = await testSites.create(diver.token, { name: siteName, at });
    await testPins.create(diver.token, {
      name: pinName,
      type: "wreck",
      at: { e: at.e, n: at.n - PIN_SOUTH_M },
      siteId,
    });
    await page.goto(viewLink(viewAt(at, 15)));
    await expectReadyAsDiver(page);
    await pinMarkerOf(page, pinName).click();
    await editChosenPin(page, pinName);
    const pinForm = page.getByLabel(fr.editor.name, { exact: true });
    await expect(pinForm).toHaveValue(pinName);

    await siteMarker(page, siteName).click();
    await expect(page.getByText(fr.pins.finishEditing)).toBeVisible();
    await expect(pinForm).toHaveValue(pinName);
    await expect(chosenSiteOf(page)).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("brings back the sheet that showed when a new site is given up", async ({
  browser,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const at = TEST_SITES[size];
  const siteName = `Retour ${size} ${stamp}`;
  const pinName = `Rendue ${size} ${stamp}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const siteId = await testSites.create(diver.token, { name: siteName, at });
    await testPins.create(diver.token, {
      name: pinName,
      type: "wreck",
      // South-west of the site, out from under its card.
      at: { e: at.e - PIN_WEST_M, n: at.n - PIN_WEST_M },
      siteId,
    });
    await page.goto(viewLink(viewAt(at, 15)));
    await expectReadyAsDiver(page);
    const cancel = siteFormOf(page).getByRole("button", { name: fr.sites.cancel });

    const chosenSite = chosenSiteOf(page);
    await siteMarker(page, siteName).click();
    await expect(focusedName(page)).toHaveText(siteName);
    await chooseAdd(page, fr.add.site);
    await expect(chosenSite).toHaveCount(0);
    await cancel.click();
    await expect(focusedName(page)).toHaveText(siteName);

    const chosenPin = pinOnlyOf(page);
    await pinMarkerOf(page, pinName).click();
    await expect(focusedName(page)).toHaveText(pinName);
    await chooseAdd(page, fr.add.site);
    await expect(chosenPin).toHaveCount(0);
    await cancel.click();
    await expect(focusedName(page)).toHaveText(pinName);
  } finally {
    await diver.close();
  }
});

// The ring sits on the map, beside or above the panel that holds the form, never under it.
async function expectRingClearOfPanel(page: Page): Promise<void> {
  const ring = await ringOf(page).boundingBox();
  const panel = await page.locator(".pins-panel").boundingBox();
  if (!ring || !panel) throw new Error("No ring or no panel on screen");
  const apart =
    ring.x + ring.width <= panel.x ||
    panel.x + panel.width <= ring.x ||
    ring.y + ring.height <= panel.y ||
    panel.y + panel.height <= ring.y;
  expect(apart).toBe(true);
}

// « + Ajouter » then « Un site » on a map centred on `at`: the new site's form at once, in the panel, and the ring on `at`.
async function startNewSite(page: Page, at: Lv95) {
  await page.goto(viewLink(viewAt(at, 15)));
  await expectReadyAsDiver(page);
  await chooseAdd(page, fr.add.site);
  const form = siteFormOf(page);
  await expect(form.getByRole("heading", { level: 3, name: fr.sites.newTitle })).toBeFocused();
  // The panel is named for what it holds.
  await expect(page.getByRole("complementary", { name: fr.sites.panelLabel })).toContainText(
    fr.sites.addPrompt,
  );
  await expect(form.getByText(fr.sites.addPrompt)).toBeVisible();
  await expect(form.getByRole("button", { name: fr.editor.move })).toHaveCount(0);
  await expect(ringOf(page)).toBeVisible();
  await expectRingClearOfPanel(page);
  await expect(addButtonOf(page)).toHaveCount(0);
  return form;
}

test("lets a diver create a site from the panel", async ({
  browser,
  request,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Créé ${size} ${Date.now()}`;
  const at = TEST_SITES[size];
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const form = await startNewSite(page, at);
    // A drag moves the entry point with the map.
    await dragMap(page, 0, -60);
    await expect
      .poll(() => distanceM(lv95ToWgs84(addressCentre(page)), lv95ToWgs84(at)))
      .toBeGreaterThan(50);
    const centre = await stillCentre(page);
    await form.getByLabel(fr.sites.name).fill(name);
    await form.getByLabel(fr.sites.description).fill("Depuis la rive.");
    await form.getByRole("button", { name: fr.sites.save }).click();

    const sheet = siteSheetOf(page);
    await openSavedCard(page, name);
    await expect(sheet).toContainText(fr.sites.pinCount(0));
    await expect(sheet.locator(".pin-note")).toHaveText("Depuis la rive.");
    await expect(siteMarker(page, name)).toBeVisible();
    await expect(form).toHaveCount(0);
    await expect(ringOf(page)).toHaveCount(0);
    const { entry } = await siteStateOf(
      request,
      diver.token,
      await siteIdByName(request, diver.token, name),
    );
    if (!entry) throw new Error("The site has no entry point");
    expect(distanceM(entry, lv95ToWgs84(centre))).toBeLessThan(3);
  } finally {
    await siteIdByName(request, diver.token, name).then(
      (id) => testSites.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});

test("keeps the new site's form and its name when the name is taken", async ({
  browser,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const at = TEST_SITES[size];
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const taken = `Pris ${size} ${Date.now()}`;
    await testSites.create(diver.token, {
      name: taken,
      at: { e: at.e, n: at.n + TAKEN_NORTH_M },
      lakeId: "neuchatel",
    });
    const form = await startNewSite(diver.page, at);
    // The form suggests the same lake; capitals do not make another name.
    const typed = taken.toUpperCase();
    await form.getByLabel(fr.sites.name).fill(typed);
    await form.getByRole("button", { name: fr.sites.save }).click();

    await expect(form.getByRole("alert")).toHaveText(fr.sites.taken);
    await expect(form.getByLabel(fr.sites.name)).toHaveValue(typed);
    await expect(form.getByRole("button", { name: fr.sites.save })).toBeEnabled();
  } finally {
    await diver.close();
  }
});

test("offers no measure while a site is made", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const form = await startNewSite(page, TEST_SITES[sizeOf(testInfo)]);
    await expect(page.getByRole("button", { name: fr.measure.start })).toHaveCount(0);

    await form.getByRole("button", { name: fr.sites.cancel }).click();
    await expect(form).toHaveCount(0);
    await expect(ringOf(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: fr.measure.start })).toBeVisible();
    await expect(addButtonOf(page)).toBeFocused();
  } finally {
    await diver.close();
  }
});

test("lets a diver create a site with the keyboard alone", async ({
  browser,
  request,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Clavier ${size} ${Date.now()}`;
  const at = TEST_SITES[size];
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    await page.goto(viewLink(viewAt(at, 15)));
    await expectReadyAsDiver(page);
    await addButtonOf(page).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    const form = siteFormOf(page);
    await expect(form.getByRole("heading", { level: 3, name: fr.sites.newTitle })).toBeFocused();
    await expect(ringOf(page)).toBeVisible();

    // Back to the map, whose arrow keys slide it under the ring, then forward to the name.
    const canvas = page.locator(".maplibregl-canvas");
    const steps = await tabUntilFocused(page, canvas, "Shift+Tab");
    const centre = await slideMap(page, "ArrowUp", 3);
    expect(distanceM(lv95ToWgs84(centre), lv95ToWgs84(at))).toBeGreaterThan(100);
    expect(await tabUntilFocused(page, form.getByLabel(fr.sites.name), "Tab")).toBe(steps);
    await page.keyboard.type(name);
    await page.keyboard.press("Enter");

    await openSavedCard(page, name);
    const id = await siteIdByName(request, diver.token, name);
    testSites.track(diver.token, id);
    const { entry } = await siteStateOf(request, diver.token, id);
    if (!entry) throw new Error("The site has no entry point");
    expect(distanceM(entry, lv95ToWgs84(centre))).toBeLessThan(3);
  } finally {
    await diver.close();
  }
});
