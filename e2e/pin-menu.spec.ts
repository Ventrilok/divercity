import type { Browser, Locator, Page, TestInfo } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { chosenPinOf, sheetOf, showWholeSheet } from "./panel";
import { stillCentre } from "./placement";
import { holdFinger, mapBox, screenPositionInView, viewAt, viewLink } from "./pointer";
import type { TestPin } from "./pins-api";
import { expectReadyAsDiver } from "./session";
import { catchShare } from "./share";
import { PIN_MENU_SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

type Made = {
  testSites: { create: (token: string, site: { name: string; at: Lv95 }) => Promise<string> };
  testPins: { create: (token: string, pin: TestPin) => Promise<string> };
};

const ZOOM = 17;
const PIN_ITEMS = [fr.pins.edit, fr.pins.remove, fr.mapMenu.measureFrom, fr.mapMenu.share];
const pinMenu = (page: Page, name: string) =>
  page.getByRole("menu", { name: fr.mapMenu.pinLabel(name) });
const markerOf = (page: Page, name: string) =>
  page
    .locator(".map-area")
    .getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}`, exact: true });
const north = (spot: Lv95, metres: number): Lv95 => ({ e: spot.e, n: spot.n + metres });

// A diver's pin at the spot, on its own site 600 m away, and the map opened on it at zoom 17, where no other test's
// pin or site shows. `prepare` runs before the page opens.
async function openOnPin(
  browser: Browser,
  testInfo: TestInfo,
  { testSites, testPins }: Made,
  prepare?: (page: Page) => Promise<void>,
) {
  const size = sizeOf(testInfo);
  const spot = PIN_MENU_SPOTS[size];
  const name = `Menu ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "d");
  const siteId = await testSites.create(diver.token, {
    name,
    at: north(spot, size === "desktop" ? -600 : 600),
  });
  const id = await testPins.create(diver.token, { name, type: "wreck", at: spot, siteId });
  await prepare?.(diver.page);
  await diver.page.goto(viewLink(viewAt(spot, ZOOM)));
  await expectReadyAsDiver(diver.page);
  await expect(markerOf(diver.page, name)).toBeVisible();
  return { diver, page: diver.page, name, spot, id, siteId };
}

// The centre of the marker's drop once the map is still: two reads of its place, 100 ms apart, agree.
async function stillDropOf(marker: Locator): Promise<{ x: number; y: number }> {
  const drop = marker.locator(".pin-marker-shape");
  let box = await drop.boundingBox();
  await expect
    .poll(
      async () => {
        const before = box;
        box = await drop.boundingBox();
        return before?.x === box?.x && before?.y === box?.y;
      },
      { intervals: [100] },
    )
    .toBe(true);
  if (!box) throw new Error("The marker is not displayed");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

// A right click with a mouse, a long press on a touch screen, on the drop of the marker once the map is still.
async function pressPin(page: Page, marker: Locator): Promise<void> {
  const at = await stillDropOf(marker);
  if (test.info().project.use.hasTouch) await holdFinger(page, at);
  else await page.mouse.click(at.x, at.y, { button: "right" });
}

// Opens the pin's menu and waits for its focus, taken once it listens for what closes it.
async function openPinMenu(page: Page, name: string): Promise<Locator> {
  await pressPin(page, markerOf(page, name));
  const menu = pinMenu(page, name);
  await expect(menu.getByRole("menuitem").first()).toBeFocused();
  return menu;
}

// Folded where it can be, the panel leaves the whole map to the finger; a form stays behind it. The map takes
// the room back a moment later: the press waits for its canvas to fill the map area again.
async function foldPanel(page: Page): Promise<void> {
  const toggle = page.locator(".pins-toggle");
  if ((await toggle.isVisible()) && (await toggle.getAttribute("aria-expanded")) === "true") {
    await toggle.click();
  }
  const canvas = page.locator(".maplibregl-canvas");
  const area = await mapBox(page);
  await expect
    .poll(async () => (await canvas.boundingBox())?.width ?? 0)
    .toBeCloseTo(area.width, 0);
  await expect
    .poll(async () => (await canvas.boundingBox())?.height ?? 0)
    .toBeCloseTo(area.height, 0);
}

// Whether the next right click on the page keeps the browser's own menu away.
function nextContextMenuPrevented(page: Page): Promise<boolean> {
  return page.evaluate(
    () =>
      new Promise<boolean>((resolve) => {
        const seen = (event: Event) => resolve(event.defaultPrevented);
        window.addEventListener("contextmenu", seen, { once: true });
      }),
  );
}

test("opens only the pin menu on a pin", async ({ browser, testSites, testPins }, testInfo) => {
  const { diver, page, name } = await openOnPin(browser, testInfo, { testSites, testPins });
  try {
    // The emulated finger sends the page no contextmenu of its own: the browser's menu is checked with the mouse.
    const mouse = !testInfo.project.use.hasTouch;
    const prevented = mouse ? nextContextMenuPrevented(page) : Promise.resolve(true);
    await openPinMenu(page, name);

    await expect(pinMenu(page, name).getByRole("menuitem")).toHaveText(PIN_ITEMS);
    await expect(page.getByRole("menu")).toHaveCount(1);
    await expect(page.locator(".menu-point")).toHaveCount(0);
    // Opening the menu changes nothing else: the end of a long press is not a tap on the pin.
    await expect(page.locator(".pin-sheet")).toHaveCount(0);
    expect(await prevented).toBe(true);
  } finally {
    await diver.close();
  }
});

test("keeps a short tap on a pin", async ({ browser, testSites, testPins }, testInfo) => {
  const { diver, page, name } = await openOnPin(browser, testInfo, { testSites, testPins });
  try {
    // A finger's tap goes through the touch events that start a long press; a click would not.
    const marker = markerOf(page, name);
    await (testInfo.project.use.hasTouch ? marker.tap() : marker.click());

    await expect(chosenPinOf(page).getByRole("heading", { name })).toBeVisible();
    await expect(page.getByRole("menu")).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("edits from the menu", async ({ browser, testSites, testPins }, testInfo) => {
  const { diver, page, name } = await openOnPin(browser, testInfo, { testSites, testPins });
  try {
    const menu = await openPinMenu(page, name);
    await menu.getByRole("menuitem", { name: fr.pins.edit }).click();

    await expect(page.getByRole("heading", { name: fr.editor.editTitle })).toBeVisible();
    await expect(page.getByLabel(fr.editor.name, { exact: true })).toHaveValue(name);
    await expect(menu).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("asks before deleting from the menu", async ({ browser, testSites, testPins }, testInfo) => {
  const { diver, page, name } = await openOnPin(browser, testInfo, { testSites, testPins });
  try {
    const menu = await openPinMenu(page, name);
    await menu.getByRole("menuitem", { name: fr.pins.remove }).click();

    const sheet = page.locator(".pin-sheet");
    await expect(sheet.getByRole("heading", { name })).toBeVisible();
    await expect(sheet.getByText(fr.deletion.confirm)).toBeVisible();
    await sheet.getByRole("button", { name: fr.deletion.keep }).click();
    await expect(sheet.getByText(fr.deletion.confirm)).toHaveCount(0);
    await expect(markerOf(page, name)).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("measures from a pin", async ({ browser, testSites, testPins }, testInfo) => {
  const { diver, page, name, spot } = await openOnPin(browser, testInfo, { testSites, testPins });
  try {
    const menu = await openPinMenu(page, name);
    await menu.getByRole("menuitem", { name: fr.mapMenu.measureFrom }).click();
    const bar = page.getByRole("region", { name: fr.measure.label });
    await expect(bar).toContainText(fr.measure.to);

    // 60 m north of the pin's tip, where it stands, and not of the drop the press was on.
    const { x, y } = screenPositionInView(north(spot, 60), await mapBox(page), viewAt(spot, ZOOM));
    await (testInfo.project.use.hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
    await expect(bar).toContainText(fr.measure.again);
    const flatM = Number(/(\d+) m à plat/.exec(await bar.innerText())?.[1]);
    expect(Math.abs(flatM - 60)).toBeLessThanOrEqual(2);
  } finally {
    await diver.close();
  }
});

test("measures from the pin sheet", async ({ browser, page, testSites, testPins }, testInfo) => {
  const { diver, name, id } = await openOnPin(browser, testInfo, { testSites, testPins });
  try {
    await page.goto(`/?pin=${id}`);
    await showWholeSheet(page, name);
    const measure = sheetOf(page).locator(".pin-actions button").first();
    await expect(measure).toHaveText(fr.mapMenu.measureFrom);
    await measure.click();
    const bar = page.getByRole("region", { name: fr.measure.label });
    await expect(bar).toContainText(fr.measure.to);
    await expect(measure).toBeHidden();

    // The pin of the address is flown to, and a tap on the way there may only stop the flight. The address tells of its
    // end, not where: from 768 px the pin stands above the middle when its sheet was there first.
    await expect(page).toHaveURL(/lat=/);
    await stillCentre(page);
    // Beside the pin, where nothing covers the map any more.
    const { x, y } = await stillDropOf(markerOf(page, name));
    await (testInfo.project.use.hasTouch
      ? page.touchscreen.tap(x + 150, y)
      : page.mouse.click(x + 150, y));
    await expect(bar).toContainText(fr.measure.again);
    await expect(bar).toContainText(/\d+ m à plat/);
  } finally {
    await diver.close();
  }
});

test("keeps an open form", async ({ browser, testSites, testPins }, testInfo) => {
  const opened = await openOnPin(browser, testInfo, { testSites, testPins }, (page) =>
    catchShare(page, false),
  );
  const { diver, page, name, spot, siteId } = opened;
  try {
    const other = `Autre ${name}`;
    await testPins.create(diver.token, { name: other, type: "wreck", at: north(spot, 40), siteId });
    await page.reload();
    await expectReadyAsDiver(page);
    await markerOf(page, other).click();
    await chosenPinOf(page).getByRole("button", { name: fr.pins.edit }).click();
    await expect(page.getByLabel(fr.editor.name, { exact: true })).toHaveValue(other);
    for (const item of [fr.pins.edit, fr.mapMenu.share]) {
      await foldPanel(page);
      const menu = await openPinMenu(page, name);
      await menu.getByRole("menuitem", { name: item }).click();

      await expect(page.getByText(fr.pins.finishEditing)).toBeVisible();
      await expect(page.getByLabel(fr.editor.name, { exact: true })).toHaveValue(other);
    }
    // Nothing went to the share sheet either.
    expect(await page.evaluate(() => Reflect.get(window, "shared"))).toBeUndefined();
  } finally {
    await diver.close();
  }
});

test("shares a pin from the menu", async ({ browser, testSites, testPins }, testInfo) => {
  const mouse = !testInfo.project.use.hasTouch;
  const opened = await openOnPin(browser, testInfo, { testSites, testPins }, (page) =>
    catchShare(page, mouse),
  );
  const { diver, page, name, id } = opened;
  try {
    const menu = await openPinMenu(page, name);
    await menu.getByRole("menuitem", { name: fr.mapMenu.share }).click();

    const sheet = chosenPinOf(page);
    await expect(sheet.getByRole("heading", { name })).toBeVisible();
    const link = `${String(testInfo.project.use.baseURL)}/map?pin=${id}`;
    if (mouse) {
      await expect(sheet.getByText(fr.share.copied)).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
    } else {
      await expect
        .poll(() => page.evaluate(() => Reflect.get(window, "shared")))
        .toEqual({ title: name, url: link });
    }
  } finally {
    await diver.close();
  }
});

test("announces the copy of a pin's link from its sheet", async ({
  browser,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  test.skip(Boolean(testInfo.project.use.hasTouch), "The copy confirmation is the desktop path");
  const opened = await openOnPin(browser, testInfo, { testSites, testPins }, (page) =>
    catchShare(page, true),
  );
  const { diver, page, name } = opened;
  try {
    await markerOf(page, name).click();
    // The live region is there, empty, before the copy: one that appears with its text is not read out.
    const status = page.locator(".app-body > [role='status']");
    await expect(status).toHaveText("");
    await page.locator(".pin-sheet").getByRole("button", { name: fr.share.button }).click();
    await expect(status).toHaveText(fr.share.copied);
  } finally {
    await diver.close();
  }
});

test("announces a pin shared from its menu", async ({ browser, testSites, testPins }, testInfo) => {
  const opened = await openOnPin(browser, testInfo, { testSites, testPins }, (page) =>
    catchShare(page, true),
  );
  const { diver, page, name } = opened;
  try {
    // No sheet is open yet, and the panel's live region is already there, empty. It stays above the sheet the
    // menu opens, so the answer that follows is read out: a region that appears with its text is not.
    await expect(page.locator(".pin-sheet")).toHaveCount(0);
    const status = page.locator(".app-body > [role='status']");
    await expect(status).toHaveText("");
    const menu = await openPinMenu(page, name);
    await menu.getByRole("menuitem", { name: fr.mapMenu.share }).click();

    await expect(status).toHaveText(fr.share.copied);
    await expect(chosenPinOf(page).getByText(fr.share.copied)).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("shows a visitor only measure and share", async ({
  browser,
  page,
  testSites,
  testPins,
}, testInfo) => {
  const { diver, name, spot } = await openOnPin(browser, testInfo, { testSites, testPins });
  try {
    await page.goto(viewLink(viewAt(spot, ZOOM)));
    await expect(markerOf(page, name)).toBeVisible();
    await page.waitForLoadState("networkidle");
    await pressPin(page, markerOf(page, name));

    await expect(pinMenu(page, name).getByRole("menuitem")).toHaveText([
      fr.mapMenu.measureFrom,
      fr.mapMenu.share,
    ]);
  } finally {
    await diver.close();
  }
});
