import { fr } from "../src/i18n/fr";
import { formatDay } from "../src/lib/format";
import type { Page } from "@playwright/test";
import { openAsDiver, sizeOf, type Size } from "./divers";
import { expect, test } from "./fixtures";
import { pinIdByName, pseudonymOf } from "./pins-api";
import { confirmPlacement, placementCard, startPlacement } from "./placement";
import { viewAt, viewLink } from "./pointer";
import { SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// Opens the map on the spot of the size and places a pin under the fixed pin: the form of a new pin opens there.
async function placePin(page: Page, size: Size): Promise<void> {
  await page.goto(viewLink(viewAt(SPOTS.create[size], 16)));
  await startPlacement(page);
  await confirmPlacement(page);
}

test("creates a pin with the depth read on the map", async ({
  browser,
  request,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Création ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    // A placement cancelled earlier must not hand the keyboard back to "Add a pin" after the save.
    const bar = await startPlacement(page);
    await bar.getByRole("button", { name: fr.placement.cancel }).click();
    await placePin(page, size);

    const panel = page.locator(".pins-panel");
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
      panel.getByText(fr.pins.modified(formatDay(new Date().toISOString()), author)),
    ).toBeVisible();
    await expect(
      page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` }),
    ).toBeVisible();
  } finally {
    // Whatever the outcome, a pin that was saved is removed after the test.
    await pinIdByName(request, diver.token, name).then(
      (id) => testPins.track(diver.token, id),
      () => undefined,
    );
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

test("starts the placement from the button on the map", async ({ browser }, testInfo) => {
  const size = sizeOf(testInfo);
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    // An orange « + » at the foot of a phone's tools, a pill with its words left of them on a wider map.
    const tools = page.locator(".maplibregl-ctrl-top-right");
    const add = tools.getByRole("button", { name: fr.pins.add });
    await expect(add).toBeVisible();
    const box = await add.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.width ?? 0)[size === "phone" ? "toBe" : "toBeGreaterThan"](44);
    await expect(page.getByRole("banner").getByRole("button", { name: fr.pins.add })).toHaveCount(
      0,
    );
    await expect(
      page.locator(".pins-panel").getByRole("button", { name: fr.pins.add }),
    ).toHaveCount(0);
    await add.click();
    await placementCard(page);
    await expect(page.getByRole("button", { name: fr.pins.add })).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("shows no add button to a visitor", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: fr.pins.add })).toHaveCount(0);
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
