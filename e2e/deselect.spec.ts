import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { mapBox, screenPosition } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

// The touch lands this far south of the pin: spots.ts keeps that water free of other pins.
const BARE_SOUTH_M = 400;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// Opening a pin eases the map to it: waits until the marker sits at the map's horizontal centre, then touches bare water.
async function touchBareWater(page: Page, spot: { e: number; n: number }): Promise<void> {
  const map = await mapBox(page);
  const marker = page.locator(".map-area .pin-marker[data-selected='true']");
  await expect
    .poll(async () => {
      const box = await marker.boundingBox();
      return box ? Math.abs(box.x + box.width / 2 - (map.x + map.width / 2)) : 99;
    })
    .toBeLessThan(3);
  const bare = screenPosition({ e: spot.e, n: spot.n - BARE_SOUTH_M }, map, spot);
  await page.mouse.click(bare.x, bare.y);
}

test("deselects a pin when the map is touched elsewhere", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Deselect ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "c");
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

    await touchBareWater(page, SPOTS.deselect[size]);
    await expect(page.getByRole("heading", { level: 3, name })).toHaveCount(0);
    await expect(marker).toHaveAttribute("data-selected", "false");
    await expect(page).not.toHaveURL(/pin=/);
    if (size !== "desktop") {
      await expect(page.locator(".pins-toggle")).toHaveAttribute("aria-expanded", "false");
    }
  } finally {
    await diver.close();
  }
});

test("keeps the form open when the map is touched", async ({ browser, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Deselect form ${size} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "c");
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
    await page.locator(".pins-panel").getByRole("button", { name: fr.pins.edit }).click();
    await expect(page.locator(".pin-editor")).toBeVisible();

    await touchBareWater(page, SPOTS.deselect[size]);
    // The touch started a reading: the form must still be there once its depth is shown.
    await expect(page.locator(".depth-readout .depth-readout-value")).toBeVisible();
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
  const diver = await openAsDiver(browser, testInfo, "c");
  try {
    await testPins.create(diver.token, { name, type: "wreck", at: SPOTS.deselect[size] });
    await page.goto("/");
    const marker = page.locator(".map-area").getByRole("button", { name: `${name}, Épave` });
    await marker.click();
    await expect(marker).toHaveAttribute("data-selected", "true");

    const measureButton = page.getByRole("button", { name: fr.measure.start });
    await measureButton.click();
    await touchBareWater(page, SPOTS.deselect[size]);
    await expect(page.getByRole("region", { name: fr.measure.label })).toContainText(fr.measure.to);
    await expect(marker).toHaveAttribute("data-selected", "true");
    const heading = page.getByRole("heading", { level: 3, name });
    // Below 1024 px the measure folds the panel, and it stays folded: the sheet is out of sight.
    if (size !== "desktop") await expect(heading).toBeHidden();
    else await expect(heading).toBeVisible();

    await measureButton.click();
    await expect(measureButton).toHaveAttribute("aria-pressed", "false");
    if (size !== "desktop") {
      // Still folded after the measure, and the pin is still the chosen one.
      await expect(heading).toBeHidden();
      const toggle = page.locator(".pins-toggle");
      await toggle.click();
      await expect(heading).toBeVisible();
      await expect(marker).toHaveAttribute("data-selected", "true");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      // The map grows back: a touch is placed only once it has its final size.
      const area = page.locator(".map-area");
      const canvas = page.locator(".maplibregl-canvas");
      await expect
        .poll(async () => {
          const [a, c] = await Promise.all([area.boundingBox(), canvas.boundingBox()]);
          return a?.height === c?.height;
        })
        .toBe(true);
    }
    await touchBareWater(page, SPOTS.deselect[size]);
    await expect(marker).toHaveAttribute("data-selected", "false");
    await expect(page.getByRole("heading", { level: 3, name })).toHaveCount(0);
  } finally {
    await diver.close();
  }
});
