import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { lv95ToWgs84, type Lv95 } from "../src/lib/coords";
import { distanceM } from "../src/lib/geodesy";
import { formatDay, formatDepthM } from "../src/lib/format";
import { cardLiftPx } from "../src/map/card-lift";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { addButtonOf, addressCentre, chooseAdd, stillCentre, tabUntilFocused } from "./placement";
import { expectClearOfMapCorners } from "./layout";
import { chosenPinOf } from "./panel";
import { dragMap, holdFinger, mapBox, tapInView, viewAt, viewLink } from "./pointer";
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
// The pin whose form waits while a site is tapped: just north of it. The pin's name, beside it, would cover the site's
// label; lifted with the pin above its card, the site would go under the map's top controls, and further south, on a
// phone's short map, under the credit.
const PIN_NORTH_M = 120;
// The pins of a site's sheet, away from that one.
const PINS_SOUTH_M = 100;
// Where the map opens, beside the site, in the test where choosing the site brings it to the middle.
const BESIDE_EAST_M = 200;
// The other site of the taken-name test, out of the way of the first one's label.
const TAKEN_NORTH_M = 600;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

function siteMarker(page: Page, name: string) {
  return page.locator(".map-area").getByRole("button", { name, exact: true });
}

// A site's sheet, where a pin's shows: a card at the site wider than a phone, in the panel on a phone. Its form is in
// the panel beside or below the map.
const siteSheetOf = (page: Page) => page.locator(".site-sheet");
const siteFormOf = (page: Page) => page.locator(".site-form");
// On a phone, the chosen site's short card at the foot of the map.
const siteSummaryOf = (page: Page) => page.locator(".site-summary");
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

// A site chosen on the map, its whole sheet shown: on a phone, the short card's « Voir la fiche » unfolds it.
async function openSiteSheet(page: Page, name: string) {
  await siteMarker(page, name).click();
  if (sizeOf(test.info()) === "phone") {
    const summary = siteSummaryOf(page);
    await expect(summary.getByRole("heading", { level: 3, name })).toBeFocused();
    await summary.getByRole("button", { name: fr.pins.openSheet }).click();
  }
  const sheet = siteSheetOf(page);
  await expect(sheet.getByRole("heading", { level: 3, name })).toBeFocused();
  return sheet;
}

test("names a site at every zoom and shows its sheet to a visitor", async ({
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
  const siteId = await testSites.create(owner.token, { name, at });
  await testPins.create(owner.token, {
    name: `Sur le site ${size} ${stamp}`,
    type: "wreck",
    at: { e: at.e, n: at.n - PINS_SOUTH_M },
    depthM: 18.5,
    depthSource: "measured",
    siteId,
  });
  await page.goto(viewLink(viewAt(at, 10)));
  await expect(siteMarker(page, name)).toBeVisible();

  await page.goto(viewLink(viewAt(at, 16)));
  const sheet = await openSiteSheet(page, name);
  await expect(sheet).toContainText(fr.sites.kind);
  await expect(sheet).toContainText("Lac de Neuchâtel");
  await expect(sheet).toContainText(fr.sites.maxDepthLabel);
  await expect(sheet).toContainText(fr.sites.pinCount(1));
  await expect(sheet).toContainText(/Modifié le /);
  await expect(sheet.getByText(fr.pins.signInToEdit)).toBeVisible();
  await expect(sheet.getByRole("button", { name: fr.pins.edit })).toHaveCount(0);
  await expect(sheet.getByRole("button", { name: fr.pins.more })).toHaveCount(0);

  await sheet.getByRole("button", { name: fr.pins.close }).click();
  await expect(sheet).toHaveCount(0);
  await expect(siteMarker(page, name)).toBeFocused();
  await expect(addButtonOf(page)).toHaveCount(0);
});

test("shows a chosen site where a pin's sheet shows, the site in the middle, clear of the map's corners", async ({
  browser,
  page,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Carte ${size} ${Date.now()}`;
  const at = TEST_SITES[size];
  const owner = await openAsDiver(browser, testInfo, "b");
  await owner.close();
  await testSites.create(owner.token, { name, at });
  // The map opens beside the site: choosing it brings it to the middle.
  await page.goto(viewLink(viewAt({ e: at.e + BESIDE_EAST_M, n: at.n }, 15)));
  await siteMarker(page, name).click();
  const card =
    size === "phone"
      ? siteSummaryOf(page)
      : page.locator(".anchored-card").filter({ has: siteSheetOf(page) });
  await expect(card.getByRole("heading", { level: 3, name })).toBeFocused();
  await expect(page.locator(".pins-panel")).toHaveCount(0);
  const dot = siteMarker(page, name).locator(".site-marker-dot");
  await expect
    .poll(async () => {
      const box = await dot.boundingBox();
      const map = await mapBox(page);
      if (!box) return Number.POSITIVE_INFINITY;
      // A card on the map hangs under the site: the site goes up to leave it room, as a pin does.
      const lift = size === "phone" ? 0 : cardLiftPx(map.height);
      return Math.max(
        Math.abs(box.x + box.width / 2 - (map.x + map.width / 2)),
        Math.abs(box.y + box.height / 2 - (map.y + map.height / 2 - lift)),
      );
    })
    .toBeLessThanOrEqual(2);
  await expectClearOfMapCorners(page, card);

  if (size === "phone") {
    // « Voir la fiche » unfolds the whole sheet in the panel; folded again, the short card is back.
    await card.getByRole("button", { name: fr.pins.openSheet }).click();
    const panel = page.getByRole("complementary", { name: fr.sites.panelLabel });
    const toggle = panel.locator(".pins-toggle");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).toHaveText(name);
    await expect(
      panel.locator(".site-sheet").getByRole("heading", { level: 3, name }),
    ).toBeFocused();
    await expect(card).toHaveCount(0);
    await toggle.click();
  }
  // Its cross lets the site go and gives the keyboard to its label.
  await card.getByRole("button", { name: fr.pins.close }).click();
  await expect(card).toHaveCount(0);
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
      depthSource: "measured",
      siteId,
    });
  }
  await page.goto(viewLink(viewAt(at, 15)));
  const sheet = await openSiteSheet(page, name);
  await expect(sheet.locator(".pin-fact-depth")).toHaveText(formatDepthM(31.2));
  await expect(sheet).toContainText(fr.sites.pinCount(2));
  // Shown as typed, its line break kept.
  const note = sheet.locator(".pin-note");
  expect(await note.evaluate((element) => element.textContent)).toBe(description);
  await expect(note).toHaveCSS("white-space", "pre-wrap");
  const pseudonym = await pseudonymOf(request, owner.token);
  await expect(sheet.locator(".pin-modified")).toHaveText(
    fr.sites.modified(formatDay(new Date().toISOString()), pseudonym),
  );
});

test("says a site has no depth while none of its pins has one", async ({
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
  const sheet = await openSiteSheet(page, name);
  await expect(sheet.locator(".pin-fact-none")).toHaveText(fr.sites.noDepth);
  await expect(sheet).toContainText(fr.sites.pinCount(0));
  await expect(sheet.locator(".pin-note")).toHaveCount(0);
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
    await sheet.getByRole("button", { name: fr.pins.more }).click();
    await sheet.getByRole("button", { name: fr.pins.remove }).click();
    await expect(sheet.getByText(fr.sites.confirmRemove)).toBeFocused();
    await sheet.getByRole("button", { name: fr.deletion.remove }).click();
    await expect(sheet.getByRole("alert")).toHaveText(fr.sites.inUse);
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
    // The site came to the middle when chosen, lifted above its card wider than a phone: the entry slides back
    // under the ring first.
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

    // Again: the map slides the entry back under the ring first.
    await sheet.getByRole("button", { name: fr.pins.edit }).click();
    await form.getByRole("button", { name: fr.editor.move }).click();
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

    // « Supprimer » waits behind « ⋯ » and asks first.
    await sheet.getByRole("button", { name: fr.pins.more }).click();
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
  await testSites.create(owner.token, { name, at });
  await testSites.create(owner.token, { name: other, at: { e: at.e, n: at.n + TAKEN_NORTH_M } });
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
  const box = await pinMarkerOf(page, name).locator(".pin-marker-shape").boundingBox();
  if (!box) throw new Error("The pin's marker is not displayed");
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
      await expect(
        page.locator(".pin-sheet:not(.site-sheet), .pin-summary:not(.site-summary)"),
      ).toHaveCount(0);
    };

    // « Partager » in the pin's menu is a tap on the pin: it only asks, and shares nothing.
    await pressPinMarker(page, pinName);
    const menu = page.getByRole("menu", { name: fr.mapMenu.pinLabel(pinName) });
    await menu.getByRole("menuitem", { name: fr.mapMenu.share }).click();
    await notPinShown();
    expect(await page.evaluate(() => Reflect.get(window, "shared"))).toBeUndefined();

    await pinMarkerOf(page, pinName).click();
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
      at: { e: at.e, n: at.n + PIN_NORTH_M },
      siteId,
    });
    await page.goto(viewLink(viewAt(at, 15)));
    await expectReadyAsDiver(page);
    await pinMarkerOf(page, pinName).click();
    await chosenPinOf(page).getByRole("button", { name: fr.pins.edit }).click();
    const pinForm = page.getByLabel(fr.editor.name, { exact: true });
    await expect(pinForm).toHaveValue(pinName);

    await siteMarker(page, siteName).click();
    await expect(page.getByText(fr.pins.finishEditing)).toBeVisible();
    await expect(pinForm).toHaveValue(pinName);
    await expect(page.locator(".site-sheet, .site-summary")).toHaveCount(0);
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
      at: { e: at.e - PIN_WEST_M, n: at.n },
      siteId,
    });
    await page.goto(viewLink(viewAt(at, 15)));
    await expectReadyAsDiver(page);
    const cancel = siteFormOf(page).getByRole("button", { name: fr.sites.cancel });

    const chosenSite = page.locator(".site-sheet, .site-summary");
    await siteMarker(page, siteName).click();
    await expect(chosenSite.getByRole("heading", { level: 3, name: siteName })).toBeFocused();
    await chooseAdd(page, fr.add.site);
    await expect(chosenSite).toHaveCount(0);
    await cancel.click();
    await expect(chosenSite.getByRole("heading", { level: 3, name: siteName })).toBeFocused();

    const chosenPin = page.locator(".pin-sheet:not(.site-sheet), .pin-summary:not(.site-summary)");
    await pinMarkerOf(page, pinName).click();
    await expect(chosenPin.getByRole("heading", { level: 3, name: pinName })).toBeFocused();
    await chooseAdd(page, fr.add.site);
    await expect(chosenPin).toHaveCount(0);
    await cancel.click();
    await expect(chosenPin.getByRole("heading", { level: 3, name: pinName })).toBeFocused();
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
    await expect(sheet.getByRole("heading", { level: 3, name })).toBeFocused();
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
    await testSites.create(diver.token, { name: taken, at: { e: at.e, n: at.n + TAKEN_NORTH_M } });
    const form = await startNewSite(diver.page, at);
    // The other site is on the same lake; capitals do not make another name.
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
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect
      .poll(() => distanceM(lv95ToWgs84(addressCentre(page)), lv95ToWgs84(at)))
      .toBeGreaterThan(100);
    const centre = await stillCentre(page);
    expect(await tabUntilFocused(page, form.getByLabel(fr.sites.name), "Tab")).toBe(steps);
    await page.keyboard.type(name);
    await page.keyboard.press("Enter");

    await expect(siteSheetOf(page).getByRole("heading", { level: 3, name })).toBeFocused();
    const id = await siteIdByName(request, diver.token, name);
    testSites.track(diver.token, id);
    const { entry } = await siteStateOf(request, diver.token, id);
    if (!entry) throw new Error("The site has no entry point");
    expect(distanceM(entry, lv95ToWgs84(centre))).toBeLessThan(3);
  } finally {
    await diver.close();
  }
});
