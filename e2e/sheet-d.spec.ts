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

test("marks depths read from the map", async ({ browser, page, testPins }, testInfo) => {
  const stamp = `${sizeOf(testInfo)} ${Date.now()}`;
  const names = { model: `Modèle ${stamp}`, measured: `Mesure ${stamp}`, none: `Sans ${stamp}` };
  const preparer = await openAsDiver(browser, testInfo, "c");
  const { token } = preparer;
  await testPins.create(token, {
    name: names.model,
    type: "wreck",
    at: STACK,
    depthM: 6.5,
    depthSource: "model",
  });
  await testPins.create(token, {
    name: names.measured,
    type: "wreck",
    at: STACK,
    depthM: 18.5,
    depthSource: "measured",
  });
  await testPins.create(token, { name: names.none, type: "landmark", at: STACK });
  try {
    await page.goto("/");
    await openPanel(page);
    const panel = panelOf(page);
    await expect(panel.getByRole("button", { name: names.model })).toContainText(/≈\s6,5 m/);
    await expect(panel.getByRole("button", { name: names.measured })).toContainText("18,5 m");
    await expect(panel.getByRole("button", { name: names.measured })).not.toContainText("≈");
    const noDepthRow = panel.getByRole("button", { name: names.none });
    await expect(noDepthRow.locator(".pin-item-depth")).toHaveCount(0);
    await expect(noDepthRow).not.toContainText("≈");
    await expect(panel.getByText(fr.pins.approxLegend)).toBeVisible();
    const sign = panel.locator(".pin-legend .number");
    await expect(sign).toHaveText(fr.pins.approxSign);
    expect(await sign.evaluate((e) => getComputedStyle(e).fontFamily)).toContain("JetBrains Mono");

    await panel.getByRole("button", { name: names.none }).click();
    const sheet = panel.locator(".pin-sheet");
    await expect(sheet.getByText(fr.pins.noDepth)).toBeVisible();
    // The type name is text, not the pin's colour: Repère's yellow on white is too pale to read.
    const typeColor = await sheet.locator(".pin-type").evaluate((e) => getComputedStyle(e).color);
    expect(typeColor).toBe("rgb(17, 17, 17)");
    await expect(sheet).not.toContainText("≈");
  } finally {
    await preparer.close();
  }
});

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

test("hides delete behind more on a phone", async ({ browser, testPins }, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Below 600 px only");
  const { page, close } = await openSheetAsDiver(browser, testInfo, testPins, "Plus");
  try {
    const sheet = panelOf(page).locator(".pin-sheet");
    const more = sheet.getByRole("button", { name: fr.pins.more });
    await expect(sheet.getByRole("button", { name: fr.pins.remove })).toBeHidden();
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "true");
    await expect(sheet.getByRole("button", { name: fr.pins.remove })).toBeVisible();

    await more.click();
    await expect(sheet.getByRole("button", { name: fr.pins.remove })).toBeHidden();
    await more.focus();
    await page.keyboard.press("Enter");
    await expect(sheet.getByRole("button", { name: fr.pins.remove })).toBeVisible();
  } finally {
    await close();
  }
});

test("shows delete beside edit from 600 px", async ({ browser, testPins }, testInfo) => {
  test.skip(sizeOf(testInfo) === "phone", "600 px and more only");
  const { page, close } = await openSheetAsDiver(browser, testInfo, testPins, "Beside");
  try {
    const sheet = panelOf(page).locator(".pin-sheet");
    await expect(sheet.getByRole("button", { name: fr.pins.remove })).toBeVisible();
    const more = sheet.locator(".pin-more");
    await expect(more).toHaveCount(1);
    await expect(more).toBeHidden();
    await expect(sheet.getByRole("button", { name: fr.share.button })).toBeVisible();
  } finally {
    await close();
  }
});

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
