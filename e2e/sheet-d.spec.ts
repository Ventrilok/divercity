import type { Browser, Page, TestInfo } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { BACK_TO_LIST, openPanel } from "./panel";
import { confirmPlacement, formPosition, placementCard } from "./placement";
import type { TestPin } from "./pins-api";
import { dragMap, readLv95 } from "./pointer";
import { SPOTS, STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const panelOf = (page: Page) => page.locator(".pins-panel");

test("moves a pin from its sheet", async ({ browser, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const spot = SPOTS.move[size];
  const name = `Déplacée ${size} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "c");
  await testPins.create(preparer.token, { name, type: "wreck", at: spot });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await openPanel(page);
    const panel = panelOf(page);
    await panel.getByRole("button", { name }).click();
    await panel.getByRole("button", { name: fr.pins.move }).click();

    await placementCard(page);
    await dragMap(page, 40, 0);
    await confirmPlacement(page);
    const moved = await formPosition(page);
    expect(Math.hypot(moved.e - spot.e, moved.n - spot.n)).toBeGreaterThan(20);

    await page.getByRole("button", { name: fr.editor.save }).click();
    const sheet = page.locator(".pin-sheet");
    await expect(sheet.getByRole("heading", { level: 3, name })).toBeFocused();
    const saved = readLv95((await sheet.locator(".pin-fact-position").textContent()) ?? "");
    expect(Math.hypot(saved.e - moved.e, saved.n - moved.n)).toBeLessThanOrEqual(1);
  } finally {
    await diver.close();
    await preparer.close();
  }
});

async function openSheetAsDiver(
  browser: Browser,
  testInfo: TestInfo,
  testPins: { create: (token: string, pin: TestPin) => Promise<string> },
  label: string,
) {
  const size = sizeOf(testInfo);
  const name = `${label} ${size} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "c");
  await testPins.create(preparer.token, { name, type: "wreck", at: STACK });
  const diver = await openAsDiver(browser, testInfo, "a");
  await diver.page.goto("/");
  await openPanel(diver.page);
  await panelOf(diver.page).getByRole("button", { name }).click();
  return {
    page: diver.page,
    close: async () => {
      await diver.close();
      await preparer.close();
    },
  };
}

test("goes back to every pin", async ({ browser, page, testPins }, testInfo) => {
  const name = `Retour ${sizeOf(testInfo)} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "c");
  await testPins.create(preparer.token, { name, type: "wreck", at: STACK });
  try {
    await page.goto("/");
    await openPanel(page);
    const panel = panelOf(page);
    await expect(panel.getByRole("button", { name })).toBeVisible();
    const count = await panel.locator(".pin-list li").count();
    await panel.getByRole("button", { name }).click();
    const back = panel.getByRole("button", { name: BACK_TO_LIST });
    await expect(back).toHaveText(fr.pins.seeAll(count));
    await back.click();
    await expect(panel.locator(".pin-list li")).toHaveCount(count);
  } finally {
    await preparer.close();
  }
});
