import type { Locator, Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { viewAt, viewLink } from "./pointer";
import { SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

const DETAILS = `${fr.pinTypes.wreck} · 12,5 m`;
const NOTE = "Coque retournée, hélice à l'est.";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// Close in on the pin: further out it may fold into a group with the divers' own pins.
const PREVIEW_ZOOM = 18;

const markerOf = (page: Page, name: string) =>
  page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });

test("previews a pin when the pointer rests on it or the keyboard reaches it", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  test.skip(!!testInfo.project.use.hasTouch, "Touch is covered by the tap test below");
  const size = sizeOf(testInfo);
  const name = `Aperçu ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "d");
  const at = SPOTS.preview[size];
  await testPins.create(diver.token, {
    name,
    type: "wreck",
    at,
    depthM: 12.5,
    depthSource: "measured",
    note: NOTE,
  });
  try {
    await page.goto(viewLink(viewAt(at, PREVIEW_ZOOM)));
    const marker = markerOf(page, name);
    const preview = marker.locator(".pin-marker-preview");
    await expect(marker).toHaveAccessibleDescription(DETAILS);

    // The pointer has to rest about a second.
    await marker.hover();
    await expect(preview).toBeHidden();
    await expect(preview).toBeVisible({ timeout: 2_000 });
    for (const text of [fr.pinTypes.wreck, name, "12,5", fr.depthSourceWords.measured]) {
      await expect(preview).toContainText(text);
    }
    // The short card a press opens says the same: same type, same name, same place, same depth and source, same colours.
    const look = (card: Locator) =>
      card.evaluate((element) => {
        const parts = [
          ".pin-type",
          ".pin-badge",
          ".pin-summary-name",
          ".pin-place",
          ".number",
          "[data-source]",
        ];
        const boxes = [element, ...parts.map((part) => element.querySelector(part))];
        return boxes.map((box) => {
          if (!box) return null;
          const { fontWeight, color } = getComputedStyle(box);
          return { text: box.textContent, fontWeight, color };
        });
      });
    const hovered = await look(preview);
    expect(hovered).not.toContain(null);
    const hoveredBox = await preview.boundingBox();
    // The note stays on the pin's sheet: the card keeps to what fits at a glance.
    await expect(preview).not.toContainText(NOTE);
    await page.mouse.move(0, 0);
    await expect(preview).toBeHidden();

    // Back to the marker with the keyboard, so that its focus shows.
    await marker.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(marker).toBeFocused();
    await expect(preview).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(preview).toBeHidden();

    await marker.hover();
    await expect(preview).toBeVisible({ timeout: 2_000 });
    await marker.click();
    await expect(page.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(preview).toBeHidden();
    const card = page.locator(".pin-summary");
    const pressed = await look(card);
    // The card's own text also holds its buttons' hint.
    expect(pressed.slice(1)).toEqual(hovered.slice(1));
    const pressedBox = await card.boundingBox();
    // Smaller under the pointer: the press adds room for its cross and its icons.
    expect(hoveredBox?.width ?? 0).toBeLessThan(pressedBox?.width ?? 0);
    // The press adds the cross and the row of icons, which a card under the pointer has not.
    await expect(card.locator(".sheet-actions .icon-button")).toHaveCount(2);
    await expect(preview.locator(".icon-button")).toHaveCount(0);
  } finally {
    await diver.close();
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
    depthSource: "measured",
  });
  try {
    await page.goto(viewLink(viewAt(at, PREVIEW_ZOOM)));
    const marker = markerOf(page, name);
    await marker.tap();
    await expect(page.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(marker.locator(".pin-marker-preview")).toBeHidden();
  } finally {
    await diver.close();
  }
});
