import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { waitForMotion } from "./layout";
import { chosenPinOf, CLOSE_SHEET, focusedName } from "./panel";
import { chooseAdd, stillCentre } from "./placement";
import { removePinAs } from "./pins-api";
import { expectReadyAsDiver } from "./session";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const fieldOf = (page: Page) => page.getByRole("combobox", { name: fr.search.label });
const resultsOf = (page: Page) => page.locator(".search").getByRole("option");
const messageOf = (page: Page, text: string) =>
  page.getByRole("banner").getByRole("status").filter({ hasText: text });
const sheetTitle = (page: Page, name: string) =>
  chosenPinOf(page).getByRole("heading", { level: 3, name });

test("tells two pins of the same name apart, with the mouse and the keyboard", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const stamp = `${sizeOf(testInfo)} ${Date.now()}`;
  const pin = { name: `Épave jumelle ${stamp}`, type: "wreck", at: STACK } as const;
  const diver = await openAsDiver(browser, testInfo, "e");
  await diver.close();
  await testPins.create(diver.token, { ...pin, depthM: 12.3, depthSource: "measured" });
  await testPins.create(diver.token, { ...pin, depthM: 20, depthSource: "measured" });
  await page.goto("/map");
  const field = fieldOf(page);
  await field.fill(`epave jumelle ${stamp}`);
  const results = resultsOf(page);
  await expect(results).toHaveCount(2);
  await expect(results.filter({ hasText: /Essais .* · 12,3 m$/ })).toHaveCount(1);
  await expect(results.filter({ hasText: /Essais .* · 20,0 m$/ })).toHaveCount(1);

  // Up from the field goes to the last result, then round to the first.
  await field.press("ArrowUp");
  await expect(results.last()).toHaveAttribute("aria-selected", "true");
  await field.press("ArrowDown");
  await expect(results.first()).toHaveAttribute("aria-selected", "true");
  const firstDepth = /[\d,]+ m$/.exec(await results.first().innerText())?.[0] ?? "";
  await field.press("Enter");
  await expect(sheetTitle(page, pin.name)).toBeVisible();
  await expect(chosenPinOf(page)).toContainText(firstDepth);
  await expect(results).toHaveCount(0);
  // The short card takes the keyboard a frame after it opens: typing before that would close the list.
  await expect(focusedName(page)).toHaveText(pin.name);

  await expect(fieldOf(page)).toHaveValue("");
  await field.fill(`epave jumelle ${stamp}`);
  await results.filter({ hasNotText: firstDepth }).click();
  await expect(chosenPinOf(page)).not.toContainText(firstDepth);
});

test("says when nothing matches, and closes on Escape, a press outside and ✕", async ({ page }) => {
  await page.goto("/map");
  const field = fieldOf(page);
  const clear = page.getByRole("button", { name: fr.search.clear });
  const none = messageOf(page, fr.search.none);
  await expect(clear).toBeHidden();
  await field.fill("zzzz");
  await expect(none).toBeVisible();
  await field.press("Escape");
  await expect(none).toBeHidden();
  await expect(field).toHaveValue("zzzz");
  await field.press("z");
  await expect(none).toBeVisible();
  await page.locator(".maplibregl-canvas").click({ position: { x: 30, y: 250 } });
  await expect(none).toBeHidden();
  await clear.click();
  await expect(field).toHaveValue("");
  await expect(field).toBeFocused();
  await expect(clear).toBeHidden();
});

test("opens a pin from another page, shows its hidden type, and forgets a deleted one", async ({
  browser,
  page,
  request,
  testPins,
}, testInfo) => {
  const name = `Cherchée ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "e");
  await diver.close();
  const id = await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  const marker = page
    .locator(".map-area")
    .getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
  for (const path of ["/map/pins", "/contact"]) {
    await page.goto(path);
    await fieldOf(page).fill(name);
    await resultsOf(page).click();
    await expect(sheetTitle(page, name)).toBeVisible();
    await expect(marker).toBeInViewport();
    await expect(page).toHaveURL(/zoom=18\.0/);
  }
  await page.getByRole("button", CLOSE_SHEET).click();
  await page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) }).click();
  await page.getByRole("button", { name: fr.filters.uncheckAll }).click();
  await expect(marker).toHaveCount(0);
  await fieldOf(page).fill(name);
  await resultsOf(page).click();
  await expect(marker).toBeInViewport();
  await page.getByRole("button", CLOSE_SHEET).click();
  await expect(marker).toHaveCount(0);

  // A measure outlives the Escape that closes the list, and ends with the choice.
  await page.getByRole("button", { name: fr.measure.start }).click();
  const bar = page.getByRole("region", { name: fr.measure.label });
  await fieldOf(page).fill(name);
  await fieldOf(page).press("Escape");
  await expect(resultsOf(page)).toHaveCount(0);
  await expect(bar).toBeVisible();
  await fieldOf(page).press("Backspace");
  await fieldOf(page).press("Enter");
  await expect(sheetTitle(page, name)).toBeVisible();
  await expect(bar).toBeHidden();

  await removePinAs(request, diver.token, id);
  await page.reload();
  await fieldOf(page).fill(name);
  await expect(messageOf(page, fr.search.none)).toBeVisible();
});

test("moves nothing while a pin's or a site's form is open", async ({
  browser,
  testPins,
}, testInfo) => {
  const name = `Plus tard ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testPins.create(diver.token, { name, type: "wreck", at: STACK });
    for (const [choice, form] of [
      [fr.add.pin, ".pin-editor"],
      [fr.add.site, ".site-form"],
    ] as const) {
      await page.goto("/map");
      await expectReadyAsDiver(page);
      await chooseAdd(page, choice);
      await expect(page.locator(form)).toBeVisible();
      const centre = await stillCentre(page);
      await fieldOf(page).fill(name);
      await resultsOf(page).click();
      await expect(messageOf(page, fr.pins.finishEditing)).toBeVisible();
      await expect(page.locator(form)).toBeVisible();
      await expect(sheetTitle(page, name)).toHaveCount(0);
      expect(await stillCentre(page)).toEqual(centre);

      // The text stays: once the form is closed, a press on the field finds the pin again.
      await page.locator(form).getByRole("button", { name: fr.editor.cancel, exact: true }).click();
      await expect(messageOf(page, fr.pins.finishEditing)).toBeHidden();
      await fieldOf(page).click();
      await resultsOf(page).click();
      await expect(sheetTitle(page, name)).toBeVisible();
    }
  } finally {
    await diver.close();
  }
});

test("says that the pins load, then that they cannot be read", async ({ page }) => {
  let fail = () => {};
  const held = new Promise<void>((resolve) => (fail = resolve));
  await page.route(/\/rest\/v1\/pins\?/, async (route) => {
    await held;
    await route.abort();
  });
  await page.goto("/map");
  await fieldOf(page).fill("epa");
  await expect(messageOf(page, fr.search.loading)).toBeVisible();
  fail();
  await expect(messageOf(page, fr.pins.loadFailed)).toBeVisible({ timeout: 20_000 });
});

test("lines up with the map beside the wide menu, and fits 768 px", async ({ page }, testInfo) => {
  test.skip(sizeOf(testInfo) === "phone", "From 768 px only");
  await page.goto("/map");
  const boxOf = async (selector: string) => {
    const box = await page.locator(selector).boundingBox();
    if (!box) throw new Error(`${selector} is not displayed`);
    return box;
  };
  await page.setViewportSize({ width: 1280, height: 800 });
  await waitForMotion(page.locator(".side-menu"));
  await expect.poll(async () => (await boxOf(".search")).x).toBe((await boxOf(".map-area")).x);
  const map = await boxOf(".map-area");
  const signIn = await boxOf(".account-button");
  const search = await boxOf(".search");
  expect(search.x + search.width).toBeCloseTo(signIn.x - 12, 0);
  expect(signIn.x + signIn.width).toBeCloseTo(map.x + map.width, 0);

  await page.setViewportSize({ width: 768, height: 800 });
  for (const toggle of [fr.menu.expand, fr.menu.collapse]) {
    await waitForMotion(page.locator(".side-menu"));
    expect((await boxOf(".search")).width).toBeGreaterThanOrEqual(160);
    const { x, width } = await boxOf(".account-button");
    expect(x + width).toBeLessThanOrEqual(748);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(768);
    await page.getByRole("button", { name: toggle }).click();
  }
});

test("spans a phone's screen above its keyboard, and closes on Escape or a result", async ({
  page,
  testPins,
  browser,
}, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  const name = `Large ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "e");
  await diver.close();
  await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  await page.goto("/contact");
  const field = fieldOf(page);
  await field.fill(name);
  await expect(resultsOf(page)).toHaveCount(1);
  const list = page.locator("ul.search-drop");
  const box = await list.boundingBox();
  expect(box?.x).toBe(8);
  expect(box?.width).toBe(390 - 16);
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport, "height", { value: 300 });
    window.visualViewport?.dispatchEvent(new Event("resize"));
  });
  await expect(list).toHaveCSS("max-height", "234px");

  await field.press("Escape");
  await expect(list).toBeHidden();
  await expect(field).toBeFocused();

  // The second time the pin is already open: the field lets the keyboard go all the same.
  for (let time = 0; time < 2; time += 1) {
    // Escape left the text in place: filled with the same one, the field would tell of no change.
    await field.clear();
    await field.fill(name);
    await resultsOf(page).click();
    await expect(sheetTitle(page, name)).toBeVisible();
    await expect(field).toHaveValue("");
    await expect(field).not.toBeFocused();
  }
});
