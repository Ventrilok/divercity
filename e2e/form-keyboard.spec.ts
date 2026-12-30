import type { Locator, Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openPinSheet } from "./panel";
import { chooseAdd, depthField, settledPosition, startPlacement } from "./placement";
import { pickIn } from "./pick-list";
import { mapBox, viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { DEPTH_POINTS, SPOTS, STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// What an iPhone 17e leaves in sight above its keyboard, once Safari has slid the page up.
const ABOVE_KEYBOARD = { height: 369, offsetTop: 165 };
const VISIBLE_BOTTOM = ABOVE_KEYBOARD.offsetTop + ABOVE_KEYBOARD.height;

const formOf = (page: Page) => page.locator(".pin-editor");
const panelOf = (page: Page) => page.locator(".pins-panel");
const nameOf = (page: Page) => formOf(page).getByLabel(fr.editor.name, { exact: true });
const linkTo = (size: "phone" | "tablet") => viewLink(viewAt(SPOTS.depthTap[size], 16));

type Visible = { height: number; offsetTop?: number; scale?: number };

// The browser of the tests has no on-screen keyboard: the page is told of the area one would leave in sight.
async function showOnly(page: Page, { height, offsetTop = 0, scale = 1 }: Visible): Promise<void> {
  await page.evaluate(
    (visible) => {
      for (const [name, value] of Object.entries(visible)) {
        Object.defineProperty(window.visualViewport, name, { value, configurable: true });
      }
      window.visualViewport?.dispatchEvent(new Event("resize"));
    },
    { height, offsetTop, scale },
  );
}

const closeKeyboard = (page: Page) => showOnly(page, { height: 844 });

async function expectAboveKeyboard(shown: Locator): Promise<void> {
  await expect(async () => {
    const box = await shown.boundingBox();
    if (!box) throw new Error("Not displayed");
    expect(box.y).toBeGreaterThanOrEqual(ABOVE_KEYBOARD.offsetTop);
    expect(box.y + box.height).toBeLessThanOrEqual(VISIBLE_BOTTOM);
  }).toPass({ timeout: 5_000 });
}

async function expectButtonsAboveKeyboard(page: Page): Promise<void> {
  for (const name of [fr.editor.cancel, fr.editor.save]) {
    await expectAboveKeyboard(formOf(page).getByRole("button", { name, exact: true }));
  }
}

test("puts a pin's form in the room above the keyboard", async ({ browser }, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(linkTo("phone"));
    await startPlacement(page);
    const labels = [fr.editor.name, fr.editor.note, fr.position.label];
    for (const label of labels) {
      await closeKeyboard(page);
      const field = formOf(page).getByLabel(label, { exact: true });
      await field.focus();
      await showOnly(page, ABOVE_KEYBOARD);
      expect(await panelOf(page).boundingBox()).toEqual({ x: 0, y: 165, width: 390, height: 369 });
      await expect(page.locator(".pins-toggle")).toBeHidden();
      await expect(field).toBeFocused();
      await expectAboveKeyboard(field);
      await expectButtonsAboveKeyboard(page);
    }
    // Left with the keyboard still open, the form gives back the map and the tabs.
    await formOf(page).getByRole("button", { name: fr.editor.cancel, exact: true }).click();
    await expect(panelOf(page)).toBeHidden();
    await expect(page.locator(".tab-bar")).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("keeps the depth field and its error above the keyboard", async ({ browser }, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(DEPTH_POINTS.land, 16)));
    await startPlacement(page);
    await expect(depthField(page)).toHaveAttribute("inputmode", "decimal");
    await depthField(page).focus();
    await showOnly(page, ABOVE_KEYBOARD);
    await expectAboveKeyboard(depthField(page));
    await depthField(page).fill("500");
    await nameOf(page).focus();
    await expectAboveKeyboard(formOf(page).getByText(fr.editor.depthRefused));
  } finally {
    await diver.close();
  }
});

test("gives the map back when the keyboard closes", async ({ browser }, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(linkTo("phone"));
    await startPlacement(page);
    const [panel, map] = [await panelOf(page).boundingBox(), await mapBox(page)];
    const position = await settledPosition(page);
    await nameOf(page).focus();
    await showOnly(page, ABOVE_KEYBOARD);
    await nameOf(page).fill("Épave tapée");
    // The map is covered, not resized: a new size could move the point under its mark.
    expect(await mapBox(page)).toEqual(map);

    await closeKeyboard(page);
    expect(await panelOf(page).boundingBox()).toEqual(panel);
    expect(await mapBox(page)).toEqual(map);
    expect(await settledPosition(page)).toEqual(position);
    await expect(nameOf(page)).toHaveValue("Épave tapée");
  } finally {
    await diver.close();
  }
});

test("shows a failed save above the keyboard", async ({ browser }, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.route("**/rest/v1/sites*", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 500, json: { message: "unavailable" } })
        : route.continue(),
    );
    await page.goto(linkTo("phone"));
    await expectReadyAsDiver(page);
    await chooseAdd(page, fr.add.site);
    await formOf(page).getByLabel(fr.sites.name).fill("Site refusé");
    // The last field of the longest form.
    const last = formOf(page).getByLabel(fr.sites.facts.dangers, { exact: true });
    await last.focus();
    await showOnly(page, ABOVE_KEYBOARD);
    await expectAboveKeyboard(last);
    await formOf(page).getByRole("button", { name: fr.sites.save }).click();
    const message = formOf(page).getByRole("alert");
    await expect(message).toHaveText(fr.sites.failed);
    await expectAboveKeyboard(message);
    await expectButtonsAboveKeyboard(page);
  } finally {
    await diver.close();
  }
});

test("leaves a form in its place without room, zoomed in, or while the search is typed in", async ({
  browser,
}, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(linkTo("phone"));
    await startPlacement(page);
    const box = await panelOf(page).boundingBox();
    await nameOf(page).focus();
    // Sideways, Safari's bars and the keyboard leave less than nothing.
    await showOnly(page, { height: -8 });
    expect(await panelOf(page).boundingBox()).toEqual(box);
    await showOnly(page, { height: 422, scale: 2 });
    expect(await panelOf(page).boundingBox()).toEqual(box);
    await page.getByRole("combobox", { name: fr.search.label }).focus();
    await showOnly(page, ABOVE_KEYBOARD);
    expect(await panelOf(page).boundingBox()).toEqual(box);
  } finally {
    await diver.close();
  }
});

test("leaves a pin's sheet in its place", async ({ browser, page, testPins }, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  const name = `Clavier phone ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "d");
  await diver.close();
  await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  await openPinSheet(page, name);
  const box = await panelOf(page).boundingBox();
  await showOnly(page, ABOVE_KEYBOARD);
  expect(await panelOf(page).boundingBox()).toEqual(box);
});

test("leaves a tablet's form in its place", async ({ browser }, testInfo) => {
  test.skip(sizeOf(testInfo) !== "tablet", "Tablet only");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(linkTo("tablet"));
    await startPlacement(page);
    const box = await panelOf(page).boundingBox();
    await nameOf(page).focus();
    await showOnly(page, { height: 700 });
    expect(await panelOf(page).boundingBox()).toEqual(box);
  } finally {
    await diver.close();
  }
});

test("keeps the water body being typed and its list above the keyboard", async ({
  browser,
}, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  const diver = await openAsDiver(browser, testInfo, "e");
  const { page } = diver;
  const form = page.locator(".site-form");
  const field = form.getByRole("combobox", { name: fr.sites.lake, exact: true });
  try {
    await page.goto(linkTo("phone"));
    await expectReadyAsDiver(page);
    await chooseAdd(page, fr.add.site);
    await expect(field).toHaveValue("Lac de Neuchâtel");
    await field.click();
    await showOnly(page, ABOVE_KEYBOARD);
    await expectAboveKeyboard(field);
    await expectAboveKeyboard(form.locator(".pick-list-drop"));
    await field.fill("neuch");
    await expectAboveKeyboard(field);
    await pickIn(field, "Lac de Neuchâtel");
    // Chosen, the field lets the keyboard go.
    await expect(field).not.toBeFocused();
  } finally {
    await diver.close();
  }
});
