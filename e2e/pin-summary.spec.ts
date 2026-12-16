import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { cardOnMap, CLOSE_SHEET, sheetOf } from "./panel";
import { STACK_CLOSE_UP } from "./pointer";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("shows a chosen pin's short card, then its whole sheet", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  test.skip(cardOnMap(size), "Wider than a phone, the whole sheet is a card on the map");
  const name = `Résumé ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  const id = await testPins.create(diver.token, {
    name,
    type: "wreck",
    at: STACK,
    depthM: 18.5,
    depthSource: "measured",
  });
  try {
    // Let go, the pin stays alone at the closest zoom: other tests' pins share its spot.
    await page.goto(`${STACK_CLOSE_UP}&pin=${id}`);
    const card = page.locator(".pin-summary");
    const toggle = page.locator(".pins-toggle");
    await expect(card.getByRole("heading", { level: 3, name })).toBeFocused();
    await expect(card.getByText("18,5 m", { exact: true })).toBeVisible();
    await expect(card.getByText(fr.depthSources.measured)).toBeVisible();
    await expect(page.locator(".pins-panel")).toHaveCount(0);

    await card.getByRole("button", { name: fr.pins.openSheet }).click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).toHaveText(name);
    await expect(sheetOf(page).getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(card).toHaveCount(0);

    // Folded again, the short card is back; its cross lets the pin go and gives the keyboard to its marker.
    await toggle.click();
    await card.getByRole("button", CLOSE_SHEET).click();
    await expect(card).toHaveCount(0);
    await expect(page).not.toHaveURL(/pin=/);
    const marker = page
      .locator(".map-area")
      .getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
    await expect(marker).toBeFocused();
  } finally {
    await diver.close();
  }
});
