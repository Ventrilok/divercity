import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { lv95ToWgs84, wgs84ToLv95, type Lv95 } from "../src/lib/coords";
import { formatPosition } from "../src/lib/position-format";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { formatLv95 } from "./lv95";
import { openPinSheet, sheetOf } from "./panel";
import { pinIdByName } from "./pins-api";
import { addressCentre, chooseAdd, distanceM, startPlacement, stillCentre } from "./placement";
import { readWgs84AsLv95, viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { siteIdByName, siteStateOf } from "./sites-api";
import { SPOTS, STACK, TYPED_SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// The position field of a form or a card.
const positionField = (page: Page) => page.getByLabel(fr.position.label, { exact: true });

// Waits until the map is still, with the point under the mark within 2 m of `point`.
async function expectCentreOn(page: Page, point: Lv95): Promise<void> {
  await expect.poll(() => distanceM(addressCentre(page), point)).toBeLessThanOrEqual(2);
  expect(distanceM(await stillCentre(page), point)).toBeLessThanOrEqual(2);
}

test("brings a typed LV95 position under the pin and saves the pin there", async ({
  browser,
  request,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Saisie ${size} ${Date.now()}`;
  const target = TYPED_SPOTS.pin[size];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    // The site within 1 km of the typed position: the pin goes there, as the nearest site follows the point.
    await testSites.create(diver.token, {
      name: `Site saisi ${size} ${Date.now()}`,
      at: { e: target.e, n: target.n + 300 },
    });
    await page.goto(viewLink(viewAt(SPOTS.create[size], 15)));
    await startPlacement(page);
    await page.getByLabel(fr.editor.name, { exact: true }).fill(name);
    await page
      .getByRole("combobox", { name: fr.editor.type })
      .selectOption({ label: fr.pinTypes.wreck });
    // The model depth of the spot the form opened on, which belongs to that spot only.
    const depth = page.getByLabel(fr.editor.depth, { exact: true });
    await expect(depth).toHaveValue(/^\d+,\d$/);
    const oldDepth = await depth.inputValue();
    // « Enregistrer » straight after typing: leaving the field reads the position, the map jumps there, and the pin
    // is saved at the point now under the mark, without the old spot's depth.
    await positionField(page).fill(formatLv95(target));
    await page.getByRole("button", { name: fr.editor.save }).click();

    const sheet = sheetOf(page);
    await expect(sheet.getByRole("heading", { level: 3, name })).toBeFocused();
    const saved = readWgs84AsLv95((await sheet.locator(".pin-fact-position").textContent()) ?? "");
    expect(distanceM(saved, target)).toBeLessThanOrEqual(2);
    await expect(sheet.locator(".pin-fact").first()).not.toContainText(oldDepth);
  } finally {
    await pinIdByName(request, diver.token, name).then(
      (id) => testPins.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});

test("keeps a position it cannot read, says so and moves nothing", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(SPOTS.create[sizeOf(testInfo)], 15)));
    await startPlacement(page);
    const centre = await stillCentre(page);
    const field = positionField(page);
    const message = page.locator(".pin-editor").getByRole("alert");
    // Words, then a point in Paris, both on Enter.
    for (const typed of ["bouée jaune", "48.8566, 2.3522"]) {
      await field.fill(typed);
      await field.press("Enter");
      await expect(message).toHaveText(fr.position.unknown);
      await expect(field).toHaveValue(typed);
      await expect(field).toHaveAttribute("aria-invalid", "true");
      await expect(field).toHaveAccessibleDescription(fr.position.unknown);
    }
    // One number, on leaving the field.
    await field.fill("46.54");
    await page.getByLabel(fr.editor.name, { exact: true }).focus();
    await expect(message).toHaveText(fr.position.unknown);
    await expect(field).toHaveValue("46.54");
    expect(distanceM(await stillCentre(page), centre)).toBeLessThanOrEqual(1);

    // « Enregistrer » with a refused position saves nothing: the form stays, with the field and its message.
    await page.getByLabel(fr.editor.name, { exact: true }).fill("Jamais enregistrée");
    await page
      .getByRole("combobox", { name: fr.editor.type })
      .selectOption({ label: fr.pinTypes.wreck });
    await field.fill("bouée jaune");
    await page.getByRole("button", { name: fr.editor.save }).click();
    await expect(field).toBeFocused();
    await expect(message).toHaveText(fr.position.unknown);
    await expect(field).toHaveValue("bouée jaune");
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
    await expect(sheetOf(page)).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("writes a pin's position in WGS 84 decimal, under « Coordonnées », on its sheet and in its form", async ({
  browser,
  testPins,
}, testInfo) => {
  const name = `Format ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  const shown = formatPosition(lv95ToWgs84(STACK), "wgs84");
  try {
    await testPins.create(diver.token, { name, type: "wreck", at: STACK });
    await openPinSheet(page, name);
    await expect(sheetOf(page).locator(".pin-fact-position")).toHaveText(shown);
    await expect(sheetOf(page).getByText(fr.position.label, { exact: true })).toBeVisible();

    await sheetOf(page).getByRole("button", { name: fr.pins.edit }).click();
    await expect(page.locator(".pin-editor .position-value")).toHaveText(shown);
    await expect(
      page.locator(".pin-editor").getByText(fr.position.label, { exact: true }),
    ).toBeVisible();
    await expect(page.locator(".pin-editor select.position-format")).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("brings a position typed in WGS 84 under a new site's ring and saves the site there", async ({
  browser,
  request,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Saisi ${size} ${Date.now()}`;
  const target = TYPED_SPOTS.site[size];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(TYPED_SPOTS.pin[size], 15)));
    await expectReadyAsDiver(page);
    await chooseAdd(page, fr.add.site);
    const form = page.locator(".site-form");
    const field = form.getByLabel(fr.position.label, { exact: true });
    await form.getByLabel(fr.sites.name).fill(name);
    // « Enregistrer » with a refused position saves nothing: the form stays, with the field and its message. The
    // message is shown first, on Enter: shown by the click itself, it would push « Enregistrer » from under the
    // pointer, as in a pin's form.
    await field.fill("bouée jaune");
    await field.press("Enter");
    await expect(form.getByRole("alert")).toHaveText(fr.position.unknown);
    await field.fill("bouée verte");
    await form.getByRole("button", { name: fr.sites.save }).click();
    await expect(field).toBeFocused();
    await expect(form.getByRole("alert")).toHaveText(fr.position.unknown);
    await expect(field).toHaveValue("bouée verte");
    await expect(page.locator(".site-sheet")).toHaveCount(0);

    const { lat, lon } = lv95ToWgs84(target);
    await field.fill(`${lat.toFixed(6)}, ${lon.toFixed(6)}`);
    await field.press("Enter");
    await expectCentreOn(page, target);
    // Typed in WGS 84, written back in WGS 84 decimal; the keyboard stays in the field.
    expect(distanceM(readWgs84AsLv95(await field.inputValue()), target)).toBeLessThanOrEqual(2);
    await expect(field).toBeFocused();

    await form.getByRole("button", { name: fr.sites.save }).click();
    const saved = page.locator(".site-sheet");
    await expect(saved.getByRole("heading", { level: 3, name })).toBeFocused();
    const { entry } = await siteStateOf(
      request,
      diver.token,
      await siteIdByName(request, diver.token, name),
    );
    if (!entry) throw new Error("The site has no entry point");
    expect(distanceM(wgs84ToLv95(entry), target)).toBeLessThanOrEqual(2);
    // The site's sheet writes its entry in WGS 84 decimal, under « Coordonnées ».
    await expect(saved.locator(".pin-fact-position")).toHaveText(formatPosition(entry, "wgs84"));
    await expect(saved.getByText(fr.position.label, { exact: true })).toBeVisible();
  } finally {
    await siteIdByName(request, diver.token, name).then(
      (id) => testSites.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});
