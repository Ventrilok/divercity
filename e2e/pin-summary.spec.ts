import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import {
  chosenPinOf,
  chosenSiteOf,
  CLOSE_SHEET,
  focusedName,
  panelBeside,
  sheetOf,
  showWholeSheet,
} from "./panel";
import { waitForMotion } from "./layout";
import { addressCentre, stillCentre } from "./placement";
import { dragMap, settleOnLink, STACK_CLOSE_UP, stillBox, viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

// A site with its two pins, off every lake, 10 km east of site-counts.spec.ts: far from every other test's.
const CHAIN = {
  phone: { e: 2_590_000, n: 1_184_000 },
  tablet: { e: 2_590_000, n: 1_187_000 },
  desktop: { e: 2_590_000, n: 1_190_000 },
} satisfies Record<string, Lv95>;
// The pins, north-west and north-east of the site: on a phone's short map with it, which ends at its foot.
const PIN_ASIDE_M = 60;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const panelOf = (page: Page) => page.locator(".pins-panel");
const cardOf = (page: Page) => page.locator(".pin-summary");
const markerOf = (page: Page, name: string) =>
  page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });

// Let go, a pin on STACK stays alone at the closest zoom: other tests' pins share its spot.
const linkTo = (id: string) => `${STACK_CLOSE_UP}&pin=${id}`;

test("shows a linked pin's short card, its whole sheet once pressed, and beside the map opens the sheet on a press at once", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Résumé ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  await diver.close();
  const id = await testPins.create(diver.token, {
    name,
    type: "wreck",
    at: STACK,
    depthM: 18.5,
    depthSource: "measured",
  });
  await page.goto(linkTo(id));
  const card = cardOf(page);
  await expect(focusedName(page)).toHaveText(name);
  await expect(focusedName(page)).toHaveAccessibleDescription(fr.pins.openSheet);
  await expect(card.getByText(fr.pinTypes.wreck, { exact: true })).toBeVisible();
  // The test site's name.
  await expect(card.locator(".pin-place")).toHaveText(/^Essais /);
  await expect(card.getByText("18,5 m", { exact: true })).toBeVisible();
  await expect(card.getByText(fr.depthSourceWords.measured)).toBeVisible();
  await expect(card.getByRole("button", { name: fr.pins.edit, exact: true })).toHaveCount(0);
  await expect(panelOf(page)).toHaveCount(0);

  // A press on its depth, as anywhere but on its cross, opens the whole sheet in the panel.
  const depth = await card.getByText("18,5 m", { exact: true }).boundingBox();
  if (!depth) throw new Error("The card shows no depth");
  await page.mouse.click(depth.x + depth.width / 2, depth.y + depth.height / 2);
  const title = panelOf(page).getByRole("heading", { level: 3, name });
  await expect(title).toBeFocused();
  await expect(card).toHaveCount(0);

  if (!panelBeside(size)) {
    // Folded again, the short card is back.
    await page.locator(".pins-toggle").click();
    await expect(focusedName(page)).toHaveText(name);
    await expect(panelOf(page)).toHaveCount(0);
    await page.keyboard.press("Enter");
    await expect(title).toBeFocused();
  }
  // The cross lets the pin go and gives the keyboard to its marker, from the sheet and from the card.
  await panelOf(page).getByRole("button", CLOSE_SHEET).click();
  await expect(panelOf(page)).toHaveCount(0);
  await expect(page).not.toHaveURL(/pin=/);
  await expect(markerOf(page, name)).toBeFocused();
  // A press on the pin: beside the map, its whole sheet at once; below it, its short card.
  await page.keyboard.press("Enter");
  if (panelBeside(size)) {
    await expect(title).toBeFocused();
    await expect(card).toHaveCount(0);
    await panelOf(page).getByRole("button", CLOSE_SHEET).click();
    await expect(panelOf(page)).toHaveCount(0);
    await markerOf(page, name).click();
    await expect(title).toBeFocused();
    await expect(card).toHaveCount(0);
    await panelOf(page).getByRole("button", CLOSE_SHEET).click();
    await expect(panelOf(page)).toHaveCount(0);
  } else {
    await expect(focusedName(page)).toHaveText(name);
    await card.getByRole("button", CLOSE_SHEET).click();
    await expect(card).toHaveCount(0);
  }
  await expect(markerOf(page, name)).toBeFocused();
});

test("holds the short card above its marker on a desktop, or below it near the top of the map", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  test.skip(!panelBeside(sizeOf(testInfo)), "Under the map, the card is at its foot");
  const name = `Au-dessus ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  await diver.close();
  const id = await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  await page.goto(linkTo(id));
  await expect(focusedName(page)).toHaveText(name);
  await stillCentre(page);
  const gaps = async () => {
    const card = await cardOf(page).boundingBox();
    const marker = await markerOf(page, name).boundingBox();
    if (!card || !marker) throw new Error("No card or no marker on screen");
    return {
      above: marker.y - (card.y + card.height),
      below: card.y - (marker.y + marker.height),
    };
  };
  expect((await gaps()).above).toBeGreaterThanOrEqual(0);
  // From beside the card, the map slides up and takes the marker near its top edge.
  await dragMap(page, 0, -250, { x: -250, y: 100 });
  await expect.poll(async () => (await gaps()).below).toBeGreaterThanOrEqual(0);
});

test("gives the panel to another pin or site chosen on the map beside it, or closes it for one found by search", async ({
  browser,
  page,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = `${size} ${Date.now()}`;
  const [site, pinA, pinB] = [`Chaîne ${stamp}`, `Maillon A ${stamp}`, `Maillon B ${stamp}`];
  const at = CHAIN[size];
  const diver = await openAsDiver(browser, testInfo, "b");
  await diver.close();
  const siteId = await testSites.create(diver.token, { name: site, at });
  for (const [name, side] of [
    [pinA, -1],
    [pinB, 1],
  ] as const) {
    const aside = { e: at.e + side * PIN_ASIDE_M, n: at.n + PIN_ASIDE_M };
    await testPins.create(diver.token, { name, type: "wreck", at: aside, siteId });
  }
  await page.goto(viewLink(viewAt(at, 16)));
  const label = page.locator(".map-area").getByRole("button", { name: site, exact: true });
  await label.press("Enter");
  await expect(focusedName(page)).toHaveText(site);
  await showWholeSheet(page, site);
  // Chosen on the map beside it, the new pin or site takes the panel at once; else the panel closes for its card.
  const beside = panelBeside(size);
  const expectChosen = async (name: string, onMap: boolean) => {
    if (beside && onMap) {
      await expect(sheetOf(page).getByRole("heading", { level: 3, name })).toBeFocused();
      await expect(cardOf(page)).toHaveCount(0);
      return;
    }
    await expect(cardOf(page).getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(panelOf(page)).toHaveCount(0);
    await showWholeSheet(page, name);
  };
  const search = async (name: string) => {
    await page.getByRole("combobox", { name: fr.search.label }).fill(name);
    await page.locator(".search").getByRole("option").click();
  };

  // By keyboard, as the site: once the sheet below has slid the map, the pin may sit under a map control.
  await markerOf(page, pinA).press("Enter");
  await expectChosen(pinA, true);
  await label.press("Enter");
  await expectChosen(site, true);
  await search(pinB);
  await expectChosen(pinB, false);
  await search(site);
  await expectChosen(site, false);
});

test("gives back on « Annuler » the site's short card or the whole sheet, whichever showed", async ({
  browser,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = `${size} ${Date.now()}`;
  const [site, pin] = [`Reprise ${stamp}`, `Rendu ${stamp}`];
  const at = CHAIN[size];
  const diver = await openAsDiver(browser, testInfo, "b");
  const { page } = diver;
  try {
    const siteId = await testSites.create(diver.token, { name: site, at });
    const aside = { e: at.e - PIN_ASIDE_M, n: at.n + PIN_ASIDE_M };
    await testPins.create(diver.token, { name: pin, type: "wreck", at: aside, siteId });
    await page.goto(viewLink(viewAt(at, 16)));
    await expectReadyAsDiver(page);
    const label = page.locator(".map-area").getByRole("button", { name: site, exact: true });
    const below = !panelBeside(size);
    for (const { name, marker, chosen, form, cardEdits } of [
      {
        name: pin,
        marker: markerOf(page, pin),
        chosen: chosenPinOf(page),
        form: ".pin-editor",
        cardEdits: false,
      },
      {
        name: site,
        marker: label,
        chosen: chosenSiteOf(page),
        form: ".site-form",
        cardEdits: below,
      },
    ]) {
      const editAndCancel = async () => {
        await chosen.getByRole("button", { name: fr.pins.edit }).click();
        await expect(page.locator(form)).toBeVisible();
        await expect(chosen).toHaveCount(0);
        await page
          .locator(form)
          .getByRole("button", { name: fr.editor.cancel, exact: true })
          .click();
        await expect(focusedName(page)).toHaveText(name);
      };
      await marker.press("Enter");
      await expect(focusedName(page)).toHaveText(name);
      // A site's short card below the map has « Modifier »; a pin's waits for its whole sheet.
      if (cardEdits) {
        await editAndCancel();
        await expect(cardOf(page)).toBeVisible();
        await expect(panelOf(page)).toHaveCount(0);
      }

      await showWholeSheet(page, name);
      await editAndCancel();
      await expect(sheetOf(page)).toBeVisible();
      await expect(cardOf(page)).toHaveCount(0);
      await sheetOf(page).getByRole("button", CLOSE_SHEET).click();
      await expect(panelOf(page)).toHaveCount(0);
      // The keyboard goes back to the marker a moment later: the next press waits for it.
      await expect(marker).toBeFocused();
    }
  } finally {
    await diver.close();
  }
});

test("scrolls a long sheet without moving the map", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const name = `Longue ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  await diver.close();
  const note = "Une ligne de note.\n".repeat(105);
  const id = await testPins.create(diver.token, { name, type: "wreck", at: STACK, note });
  await page.goto(linkTo(id));
  await settleOnLink(page, markerOf(page, name));
  await showWholeSheet(page, name);
  await stillBox(markerOf(page, name));
  const centre = await stillCentre(page);
  const content = page.locator(".pins-content");
  await content.hover();
  const left = () =>
    content.evaluate((element) =>
      Math.round(element.scrollHeight - element.clientHeight - element.scrollTop),
    );
  expect(await left()).toBeGreaterThan(100);
  await page.mouse.wheel(0, 10_000);
  await expect.poll(left).toBeLessThanOrEqual(1);
  // At its end, it passes nothing on to the map.
  await page.mouse.wheel(0, 1_000);
  await page.waitForTimeout(300);
  expect(addressCentre(page)).toEqual(centre);
});

test("puts the panel beside the map on a phone held sideways", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  await page.setViewportSize({ width: 844, height: 390 });
  const name = `Couchée ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  await diver.close();
  const id = await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  await page.goto(linkTo(id));
  await expect(page.locator(".anchored-card .pin-summary")).toBeVisible();
  // The map is too low for the card above a pin at its centre: the pin goes lower, and the card is whole.
  await settleOnLink(page, markerOf(page, name));
  const marker = await stillBox(markerOf(page, name));
  const card = await cardOf(page).boundingBox();
  const whole = await page.locator(".map-area").boundingBox();
  if (!card || !whole) throw new Error("No card or no map on screen");
  expect(card.y).toBeGreaterThanOrEqual(whole.y);
  expect(card.y + card.height).toBeLessThanOrEqual(marker.y);
  expect(marker.y + marker.height).toBeLessThanOrEqual(whole.y + whole.height);
  await showWholeSheet(page, name);
  await waitForMotion(panelOf(page));
  const map = await page.locator(".map-area").boundingBox();
  const panel = await panelOf(page).boundingBox();
  if (!map || !panel) throw new Error("No map or no panel on screen");
  expect(panel.width).toBe(360);
  expect(panel.x).toBeGreaterThan(map.x + map.width);
  expect(panel.y).toBe(map.y);
  await expect(page.locator(".pins-toggle")).toBeHidden();
});

test("keeps the credit in sight and the cross in reach under a long name on a narrow phone", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  await page.setViewportSize({ width: 320, height: 568 });
  const name = `${"Très long nom ".repeat(6)}phone ${Date.now()}`.slice(-79);
  const diver = await openAsDiver(browser, testInfo, "b");
  await diver.close();
  const id = await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  await page.goto(linkTo(id));
  await expect(focusedName(page)).toHaveText(name);
  await settleOnLink(page, markerOf(page, name));
  const card = await cardOf(page).boundingBox();
  if (!card) throw new Error("No card on screen");
  // It leaves its marker in sight.
  const marker = await stillBox(markerOf(page, name));
  expect(marker.y + marker.height).toBeLessThanOrEqual(card.y + 1);
  for (const corner of [".maplibregl-ctrl-attrib", ".maplibregl-ctrl-scale"]) {
    const box = await page.locator(corner).boundingBox();
    if (!box) throw new Error(`No ${corner} on screen`);
    expect(card.y + card.height).toBeLessThanOrEqual(box.y);
  }
  // The cross stays within reach of a finger.
  await page.locator(".pin-summary").getByRole("button", CLOSE_SHEET).click();
  await expect(cardOf(page)).toHaveCount(0);
});
