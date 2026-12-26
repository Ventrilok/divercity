import type { Locator, Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { CLOSE_SHEET, sheetOf } from "./panel";
import { viewAt, viewLink } from "./pointer";
import { catchShare } from "./share";
import { expectReadyAsDiver } from "./session";
import { SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

const DETAILS = `${fr.pinTypes.wreck} · 13 m`;
const NOTE = "Coque retournée, hélice à l'est.";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// Off every lake, 3 km north of icon-row.spec.ts's site: far from every other test's.
const EDIT_AT = { e: 2_600_000, n: 1_193_000 };

// Close in on the pin: further out it may fold into a group with the divers' own pins.
const PREVIEW_ZOOM = 18;

const markerOf = (page: Page, name: string) =>
  page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
// The card is the marker's neighbour, in the same wrap.
const previewOf = (page: Page, name: string) =>
  page
    .locator(".pin-marker-wrap")
    .filter({ has: page.getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` }) })
    .locator(".pin-marker-preview");

// A key first: the browser then shows the focus that a script moves. Tabbing back and forth instead could stop on the
// icons of the neighbour's card, which shows in between.
async function focusByKeyboard(page: Page, marker: Locator): Promise<void> {
  await page.keyboard.press("Tab");
  await marker.focus();
  await expect(marker).toBeFocused();
}

test("shows a pin's card under the pointer or the keyboard, whose icons act without opening the pin", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  test.skip(!!testInfo.project.use.hasTouch, "Touch is covered by the tap test below");
  const size = sizeOf(testInfo);
  const name = `Aperçu ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "d");
  const at = SPOTS.preview[size];
  const id = await testPins.create(diver.token, {
    name,
    type: "wreck",
    at,
    depthM: 12.5,
    note: NOTE,
  });
  try {
    await catchShare(page, true);
    await page.goto(viewLink(viewAt(at, PREVIEW_ZOOM)));
    const marker = markerOf(page, name);
    const preview = previewOf(page, name);
    await expect(marker).toHaveAccessibleDescription(
      new RegExp(`^${DETAILS} · ${fr.sightings.never} ${fr.sightings.since("")}`),
    );

    // The keyboard shows the card, and reaches its two icons.
    await focusByKeyboard(page, marker);
    await expect(preview).toBeVisible();
    for (const icon of [fr.mapMenu.measureFrom, fr.share.button]) {
      await page.keyboard.press("Tab");
      await expect(preview.getByRole("button", { name: icon, exact: true })).toBeFocused();
    }
    await page.keyboard.press("Tab");
    await expect(preview).toBeHidden();

    await marker.hover();
    await expect(preview).toBeVisible({ timeout: 2_000 });
    for (const text of [fr.pinTypes.wreck, name, "13 m", NOTE]) {
      await expect(preview).toContainText(text);
    }
    // The pointer crosses from the drop onto the card: the card stays.
    const title = await preview.locator(".pin-summary-name").boundingBox();
    if (!title) throw new Error("The card shows no name");
    await page.mouse.move(title.x + title.width / 2, title.y + title.height / 2, { steps: 5 });
    await page.waitForTimeout(800);
    await expect(preview).toBeVisible();

    // Its icons do their own thing: the pin stays unopened.
    await preview.getByRole("button", { name: fr.mapMenu.measureFrom, exact: true }).click();
    await expect(page.getByRole("region", { name: fr.measure.label })).toContainText(fr.measure.to);
    await expect(page.locator(".pins-panel")).toHaveCount(0);
    await expect(page).not.toHaveURL(/pin=/);
    await page.mouse.move(0, 0);
    await page.getByRole("button", { name: fr.measure.start, exact: true }).click();
    await expect(page.getByRole("region", { name: fr.measure.label })).toHaveCount(0);

    // A press elsewhere on the card opens the pin's whole sheet, and the card goes.
    await marker.hover();
    await expect(preview).toBeVisible({ timeout: 2_000 });
    await preview.locator(".pin-summary-name").click();
    const sheet = sheetOf(page);
    await expect(sheet.getByRole("heading", { level: 3, name })).toBeFocused();
    await expect(preview).toBeHidden();
    await sheet.getByRole("button", CLOSE_SHEET).click();
    await expect(sheet).toHaveCount(0);

    await page.mouse.move(0, 0);
    await marker.hover();
    await expect(preview).toBeVisible({ timeout: 2_000 });
    await preview.getByRole("button", { name: fr.share.button, exact: true }).click();
    const link = `${String(testInfo.project.use.baseURL)}/map?pin=${id}`;
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(link);
    await expect(page.locator(".pin-summary")).toHaveCount(0);
    await expect(page.locator(".pins-panel")).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("edits a pin from its card, by keyboard or mouse, and never replaces an open form", async ({
  browser,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  test.skip(!!testInfo.project.use.hasTouch, "The card shows under a mouse or a keyboard only");
  const stamp = `${sizeOf(testInfo)} ${Date.now()}`;
  const name = `Carte ${stamp}`;
  const other = `Voisine ${stamp}`;
  const { page, token, close } = await openAsDiver(browser, testInfo, "f");
  const { e, n } = EDIT_AT;
  const siteId = await testSites.create(token, { name: `Site ${stamp}`, at: { e, n: n - 600 } });
  await testPins.create(token, { name, type: "wreck", at: EDIT_AT, siteId });
  // To the south: the names run east, and the form's panel, once open, hides the east of the map.
  await testPins.create(token, { name: other, type: "wreck", at: { e, n: n - 60 }, siteId });
  const field = page.getByLabel(fr.editor.name, { exact: true });
  const editOn = (pin: string) =>
    previewOf(page, pin).getByRole("button", { name: fr.pins.edit, exact: true });
  const open = async () => {
    await page.goto(viewLink(viewAt(EDIT_AT, 17)));
    await expectReadyAsDiver(page);
  };
  try {
    await open();
    await focusByKeyboard(page, markerOf(page, name));
    // The card's icons take the focus only once it shows.
    await expect(previewOf(page, name)).toBeVisible();
    for (const icon of [fr.mapMenu.measureFrom, fr.pins.edit, fr.share.button]) {
      await page.keyboard.press("Tab");
      const button = previewOf(page, name).getByRole("button", { name: icon, exact: true });
      await expect(button).toBeFocused();
    }
    await page.keyboard.press("Shift+Tab");
    await expect(editOn(name)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(field).toHaveValue(name);

    await open();
    await markerOf(page, name).hover();
    await editOn(name).click();
    await expect(page.getByRole("heading", { name: fr.editor.editTitle })).toBeVisible();
    await expect(field).toHaveValue(name);

    // Another pin's card only asks to finish the form, whose changes stay.
    await field.fill(`${name} bis`);
    await markerOf(page, other).hover();
    await editOn(other).click();
    await expect(page.getByText(fr.pins.finishEditing)).toBeVisible();
    await expect(field).toHaveValue(`${name} bis`);
  } finally {
    await close();
  }
});

test("shows no preview on a tap, which opens the pin", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  test.skip(!testInfo.project.use.hasTouch, "The mouse is covered by the test above");
  const size = sizeOf(testInfo);
  const name = `Aperçu ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "d");
  const at = SPOTS.preview[size];
  await testPins.create(diver.token, {
    name,
    type: "wreck",
    at,
    depthM: 12.5,
  });
  try {
    await page.goto(viewLink(viewAt(at, PREVIEW_ZOOM)));
    const marker = markerOf(page, name);
    await marker.tap();
    await expect(page.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(previewOf(page, name)).toBeHidden();
  } finally {
    await diver.close();
  }
});
