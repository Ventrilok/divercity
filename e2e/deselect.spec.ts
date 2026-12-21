import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf, type Size } from "./divers";
import { expect, test } from "./fixtures";
import { chosenPinOf } from "./panel";
import { expectNoDiversPinAt, mapBox, screenPosition } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// Opening a pin eases the map to it: waits until the marker sits at the map's horizontal centre, then touches bare water
// where it lies from the pin, wherever the pin's card has lifted it. The touch lands on water that spots.ts keeps
// free of other pins.
async function touchBareWater(page: Page, size: Size): Promise<void> {
  const spot = SPOTS.deselect[size];
  const map = await mapBox(page);
  const marker = page.locator(".map-area .pin-marker[data-selected='true']");
  await expect
    .poll(async () => {
      const box = await marker.boundingBox();
      return box ? Math.abs(box.x + box.width / 2 - (map.x + map.width / 2)) : 99;
    })
    .toBeLessThan(3);
  const box = await marker.boundingBox();
  if (!box) throw new Error("The chosen marker has no box");
  const bare = screenPosition(SPOTS.deselectBare[size], map, spot);
  const tip = { x: box.x + box.width / 2, y: box.y + box.height };
  const centre = { x: map.x + map.width / 2, y: map.y + map.height / 2 };
  const touch = { x: tip.x + bare.x - centre.x, y: tip.y + bare.y - centre.y };
  await expectNoDiversPinAt(page, touch);
  await page.mouse.click(touch.x, touch.y);
}

test("deselects a pin when the map is touched elsewhere", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Deselect ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "e");
  try {
    const id = await testPins.create(diver.token, {
      name,
      type: "wreck",
      at: SPOTS.deselect[size],
    });
    await page.goto("/");
    const marker = page.locator(".map-area").getByRole("button", { name: `${name}, Épave` });
    await marker.click();
    await expect(page.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(marker).toHaveAttribute("data-selected", "true");
    await expect(page).toHaveURL(new RegExp(`pin=${id}`));

    await touchBareWater(page, size);
    await expect(page.getByRole("heading", { level: 3, name })).toHaveCount(0);
    await expect(marker).toHaveAttribute("data-selected", "false");
    await expect(page).not.toHaveURL(/pin=/);
    await expect(page.locator(".pins-panel")).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("keeps the form open when the map is touched", async ({ browser, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Deselect form ${size} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "e");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testPins.create(author.token, { name, type: "wreck", at: SPOTS.deselect[size] });
    await page.goto("/");
    await expectReadyAsDiver(page);
    await page
      .locator(".map-area")
      .getByRole("button", { name: `${name}, Épave` })
      .click();
    await chosenPinOf(page).getByRole("button", { name: fr.pins.edit }).click();
    await expect(page.locator(".pin-editor")).toBeVisible();

    await touchBareWater(page, size);
    // The touch started a reading: the form must still be there once its depth is shown.
    const depth = page.locator(".depth-readout .depth-readout-value");
    await expect(depth).toHaveCount(1);
    // A phone hides the depth label while a form is open.
    await expect(depth).toBeVisible({ visible: size !== "phone" });
    await expect(page.locator(".pin-editor")).toBeVisible();
  } finally {
    await diver.close();
    await author.close();
  }
});

test("keeps the sheet while measuring and closes it once the measure is off", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Deselect mesure ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "e");
  try {
    await testPins.create(diver.token, { name, type: "wreck", at: SPOTS.deselect[size] });
    await page.goto("/");
    const marker = page.locator(".map-area").getByRole("button", { name: `${name}, Épave` });
    await marker.click();
    await expect(marker).toHaveAttribute("data-selected", "true");

    const measureButton = page.getByRole("button", { name: fr.measure.start, exact: true });
    await measureButton.click();
    await touchBareWater(page, size);
    await expect(page.getByRole("region", { name: fr.measure.label })).toContainText(fr.measure.to);
    await expect(marker).toHaveAttribute("data-selected", "true");
    const heading = page.getByRole("heading", { level: 3, name });
    // On a phone the pin's short card leaves the foot of the map to the measure; wider, the sheet is a card on
    // the map, and it stays.
    if (size === "phone") await expect(heading).toBeHidden();
    else await expect(heading).toBeVisible();

    await measureButton.click();
    await expect(measureButton).toHaveAttribute("aria-pressed", "false");
    // The measure off, the pin is still the chosen one, its card back.
    await expect(chosenPinOf(page).getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(marker).toHaveAttribute("data-selected", "true");
    await touchBareWater(page, size);
    await expect(marker).toHaveAttribute("data-selected", "false");
    await expect(page.getByRole("heading", { level: 3, name })).toHaveCount(0);
  } finally {
    await diver.close();
  }
});
