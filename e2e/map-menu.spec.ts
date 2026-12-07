import type { Browser, Page, TestInfo } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import {
  cardPosition,
  confirmPlacement,
  distanceM,
  formPosition,
  placementCard,
  startPlacement,
} from "./placement";
import { dragMap, holdFinger, mapBox, pressAt, readLv95, screenPosition, tapAt } from "./pointer";
import { LONG_PRESS_SPOTS } from "./spots";
import { expectReadyAsDiver } from "./session";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const pointMenu = (page: Page) => page.getByRole("menu", { name: fr.mapMenu.pointLabel });
const addItem = (page: Page) => pointMenu(page).getByRole("menuitem", { name: fr.pins.add });
const menuPoint = (page: Page) => page.locator(".menu-point");
const POINT_ITEMS = [fr.pins.add, fr.mapMenu.measureFrom, fr.mapMenu.sharePlace];
const placementRegion = (page: Page) => page.getByRole("region", { name: fr.placement.label });

// 300 m north of the pressed spot, about 90 px above it at the initial view: open water, clear of a menu
// that opens below the point.
const northOf = (spot: Lv95): Lv95 => ({ e: spot.e, n: spot.n + 300 });

async function openReady(browser: Browser, testInfo: TestInfo) {
  const diver = await openAsDiver(browser, testInfo, "a");
  await diver.page.goto("/");
  await expectReadyAsDiver(diver.page);
  return diver;
}

// Opens the menu and waits for its focus, taken once it listens for what closes it.
async function openMenu(page: Page, spot: Lv95): Promise<void> {
  await pressAt(page, spot);
  await expect(pointMenu(page).getByRole("menuitem").first()).toBeFocused();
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

test("opens the menu with a long press or a right click", async ({ browser }, testInfo) => {
  const diver = await openReady(browser, testInfo);
  const { page } = diver;
  try {
    // The emulated finger sends the page no contextmenu of its own: the browser's menu is checked with the mouse.
    const mouse = !testInfo.project.use.hasTouch;
    const prevented = mouse ? nextContextMenuPrevented(page) : Promise.resolve(true);
    // Under a finger the point is marked as soon as the press is understood, before it lifts.
    await pressAt(page, LONG_PRESS_SPOTS[sizeOf(testInfo)], () =>
      expect(menuPoint(page)).toBeVisible(),
    );

    await expect(pointMenu(page).getByRole("menuitem")).toHaveText(POINT_ITEMS);
    await expect(pointMenu(page).getByRole("menuitem").first()).toBeFocused();
    await expect(menuPoint(page)).toBeVisible();
    // Opening the menu reads nothing: the end of the press is not a tap.
    await expect(page.locator(".tap-marker")).toHaveCount(0);
    await expect(placementRegion(page)).toHaveCount(0);
    expect(await prevented).toBe(true);
  } finally {
    await diver.close();
  }
});

test("adds a pin from the menu", async ({ browser }, testInfo) => {
  const spot = LONG_PRESS_SPOTS[sizeOf(testInfo)];
  const diver = await openReady(browser, testInfo);
  const { page } = diver;
  try {
    await pressAt(page, spot);
    await addItem(page).click();

    await placementCard(page);
    await expect(pointMenu(page)).toHaveCount(0);
    await expect(menuPoint(page)).toHaveCount(0);
    // The map is still easing to the pressed point until the card shows it.
    await expect
      .poll(async () => distanceM(await cardPosition(page), spot))
      .toBeLessThanOrEqual(10);
    await confirmPlacement(page);
    expect(distanceM(await formPosition(page), spot)).toBeLessThanOrEqual(10);
  } finally {
    await diver.close();
  }
});

test("closes the menu", async ({ browser }, testInfo) => {
  const spot = LONG_PRESS_SPOTS[sizeOf(testInfo)];
  const diver = await openReady(browser, testInfo);
  const { page } = diver;
  try {
    const mouse = !testInfo.project.use.hasTouch;
    if (mouse) {
      await openMenu(page, spot);
      await page.keyboard.press("Escape");
      await expect(pointMenu(page)).toHaveCount(0);
      await expect(page.locator(".maplibregl-canvas")).toBeFocused();
    }

    // The tap that closes the menu still reads the depth where it lands.
    await openMenu(page, spot);
    await tapAt(page, northOf(spot));
    await expect(pointMenu(page)).toHaveCount(0);
    await expect(menuPoint(page)).toHaveCount(0);
    await expect(page.locator(".tap-marker")).toBeVisible();

    await openMenu(page, spot);
    await dragMap(page, 60, 0);
    await expect(pointMenu(page)).toHaveCount(0);

    if (mouse) {
      // A wheel moves the map without pressing anything.
      await openMenu(page, northOf(spot));
      await page.mouse.wheel(0, -200);
      await expect(pointMenu(page)).toHaveCount(0);
    }
  } finally {
    await diver.close();
  }
});

test("moves the menu to a second right click", async ({ browser }, testInfo) => {
  if (testInfo.project.use.hasTouch) {
    test.skip(true, "The right button needs a mouse");
    return;
  }
  const spot = LONG_PRESS_SPOTS[sizeOf(testInfo)];
  const diver = await openReady(browser, testInfo);
  const { page } = diver;
  try {
    await openMenu(page, spot);
    await pressAt(page, northOf(spot));

    // Two menus at once would make the lookup fail until the timeout.
    const second = screenPosition(northOf(spot), await mapBox(page));
    await expect
      .poll(async () => {
        const box = await pointMenu(page).boundingBox();
        return box ? Math.hypot(box.x - second.x, box.y - second.y) : Infinity;
      })
      .toBeLessThanOrEqual(2);
    await expect(page.getByRole("menu")).toHaveCount(1);
  } finally {
    await diver.close();
  }
});

// A right click with a mouse, a long press on a touch screen, at a position on the page.
async function pressPixel(page: Page, at: { x: number; y: number }, touch: boolean): Promise<void> {
  if (touch) await holdFinger(page, at);
  else await page.mouse.click(at.x, at.y, { button: "right" });
}

test("keeps the swisstopo credit in view", async ({ browser }, testInfo) => {
  const diver = await openReady(browser, testInfo);
  const { page } = diver;
  try {
    // The menu's height, then a press where the menu would fit below it but cover the credit.
    await openMenu(page, LONG_PRESS_SPOTS[sizeOf(testInfo)]);
    const height = (await pointMenu(page).boundingBox())?.height ?? 0;
    await page.keyboard.press("Escape");
    const credit = await page.locator(".maplibregl-ctrl-attrib").boundingBox();
    if (!credit) throw new Error("The credit is not displayed");
    const at = { x: credit.x + 10, y: credit.y - height + 5 };
    await pressPixel(page, at, Boolean(testInfo.project.use.hasTouch));

    await expect(pointMenu(page)).toBeVisible();
    const box = await pointMenu(page).boundingBox();
    expect((box?.y ?? Infinity) + (box?.height ?? 0)).toBeLessThanOrEqual(credit.y);
  } finally {
    await diver.close();
  }
});

test("moves through the menu with the keyboard", async ({ browser }, testInfo) => {
  if (testInfo.project.use.hasTouch) {
    test.skip(true, "The keyboard comes with a mouse here");
    return;
  }
  const diver = await openReady(browser, testInfo);
  const { page } = diver;
  try {
    await pressAt(page, LONG_PRESS_SPOTS[sizeOf(testInfo)]);
    const items = pointMenu(page).getByRole("menuitem");
    await expect(items.first()).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(items.nth(1)).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(items.first()).toBeFocused();
    // Up from the first item and down from the last wrap round.
    await page.keyboard.press("ArrowUp");
    await expect(items.last()).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(addItem(page)).toBeFocused();

    await page.keyboard.press("Enter");
    await placementCard(page);
  } finally {
    await diver.close();
  }
});

test("stays inside the map near the edge", async ({ browser }, testInfo) => {
  if (sizeOf(testInfo) !== "phone") {
    test.skip(true, "The phone has the least room");
    return;
  }
  const diver = await openReady(browser, testInfo);
  const { page } = diver;
  try {
    // 40 px up from the bottom keeps the finger off the swisstopo credit that runs along it.
    const map = await mapBox(page);
    await holdFinger(page, { x: map.x + map.width - 20, y: map.y + map.height - 40 });
    await expect(pointMenu(page)).toBeVisible();

    const box = await pointMenu(page).boundingBox();
    if (!box) throw new Error("The menu is not displayed");
    expect(box.x).toBeGreaterThanOrEqual(map.x);
    expect(box.y).toBeGreaterThanOrEqual(map.y);
    expect(box.x + box.width).toBeLessThanOrEqual(map.x + map.width);
    expect(box.y + box.height).toBeLessThanOrEqual(map.y + map.height);
  } finally {
    await diver.close();
  }
});

test("measures from the pressed point", async ({ browser }, testInfo) => {
  const spot = LONG_PRESS_SPOTS[sizeOf(testInfo)];
  const diver = await openReady(browser, testInfo);
  const { page } = diver;
  try {
    await openMenu(page, spot);
    await pointMenu(page).getByRole("menuitem", { name: fr.mapMenu.measureFrom }).click();

    const bar = page.getByRole("region", { name: fr.measure.label });
    await expect(bar).toContainText(fr.measure.to);
    await tapAt(page, northOf(spot));
    await expect(bar).toContainText(fr.measure.again);
    const flatM = Number(/(\d+) m à plat/.exec(await bar.innerText())?.[1]);
    expect(Math.abs(flatM - 300)).toBeLessThanOrEqual(10);
  } finally {
    await diver.close();
  }
});

// The phones and the tablet have a share sheet: it records what it is handed. The desktop copies.
async function catchShare(page: Page, copies: boolean): Promise<void> {
  if (copies) {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.addInitScript(() => Reflect.deleteProperty(Navigator.prototype, "share"));
    return;
  }
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: (data: unknown) => Promise.resolve(Reflect.set(window, "shared", data)),
    });
  });
}

// Where the map opened by a link is centred: a tap on its middle shows the position.
async function centreOf(page: Page, link: string, touch: boolean): Promise<Lv95> {
  await page.goto(link);
  await page.waitForLoadState("networkidle");
  const map = await mapBox(page);
  const [x, y] = [map.x + map.width / 2, map.y + map.height / 2];
  await (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const readout = page.getByRole("region", { name: fr.readout.label });
  await expect(readout).toContainText("LV95");
  return readLv95((await readout.innerText()).replace(/\s+/g, " "));
}

test("shares the pressed place", async ({ browser }, testInfo) => {
  const spot = LONG_PRESS_SPOTS[sizeOf(testInfo)];
  const mouse = !testInfo.project.use.hasTouch;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await catchShare(page, mouse);
    await page.goto("/");
    await expectReadyAsDiver(page);
    await openMenu(page, spot);
    await pointMenu(page).getByRole("menuitem", { name: fr.mapMenu.sharePlace }).click();

    const copied = page.getByRole("status").filter({ hasText: fr.share.copied });
    if (mouse) await expect(copied).toBeVisible();
    else {
      await expect
        .poll(() => page.evaluate(() => Reflect.get(window, "shared")))
        .toEqual({ title: fr.mapMenu.shareTitle, url: expect.stringContaining("&zoom=14.0") });
    }
    const link = await page.evaluate(async () => {
      const shared = Reflect.get(window, "shared");
      return shared ? String(shared.url) : navigator.clipboard.readText();
    });
    expect(link).toMatch(/\/\?lat=[\d.]+&lon=[\d.]+&zoom=14\.0&view=bathymetry$/);
    // The next tap on the map clears the status.
    if (mouse) {
      await tapAt(page, northOf(spot));
      await expect(copied).toHaveCount(0);
    }

    const opened = await page.context().newPage();
    expect(distanceM(await centreOf(opened, link, !mouse), spot)).toBeLessThanOrEqual(10);
  } finally {
    await diver.close();
  }
});

// Opens the menu at the spot and shares the place there.
async function sharePlaceAt(page: Page, spot: Lv95): Promise<void> {
  await openMenu(page, spot);
  await pointMenu(page).getByRole("menuitem", { name: fr.mapMenu.sharePlace }).click();
}

test("gives the link of a place to copy by hand when the copy fails", async ({
  browser,
}, testInfo) => {
  const spot = LONG_PRESS_SPOTS[sizeOf(testInfo)];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.addInitScript(() => {
      Reflect.deleteProperty(Navigator.prototype, "share");
      Reflect.deleteProperty(Navigator.prototype, "clipboard");
    });
    await page.goto("/");
    await expectReadyAsDiver(page);
    await sharePlaceAt(page, spot);

    const field = page.getByLabel(fr.share.copyThis);
    await expect(field).toHaveValue(/\/\?lat=[\d.]+&lon=[\d.]+&zoom=14\.0&view=bathymetry$/);
    const selected = (input: HTMLInputElement) =>
      input.selectionStart === 0 && input.selectionEnd === input.value.length;
    await expect.poll(() => field.evaluate(selected)).toBe(true);
  } finally {
    await diver.close();
  }
});

test("announces a shared place and clears it on a move, a new menu or a measure", async ({
  browser,
}, testInfo) => {
  const spot = LONG_PRESS_SPOTS[sizeOf(testInfo)];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await catchShare(page, true);
    await page.goto("/");
    await expectReadyAsDiver(page);
    // The live region is there, empty, before anything is shared: one that appears with its text is not read out.
    const status = page.locator(".map-area").getByRole("status");
    await expect(status).toHaveText("");

    await sharePlaceAt(page, spot);
    await expect(status).toHaveText(fr.share.copied);
    await dragMap(page, 60, 0);
    await expect(status).toHaveText("");

    await sharePlaceAt(page, spot);
    await expect(status).toHaveText(fr.share.copied);
    await pressAt(page, northOf(spot));
    await expect(pointMenu(page)).toBeVisible();
    await expect(status).toHaveText("");

    // A measure takes the map over: the status goes and does not come back after it.
    await page.keyboard.press("Escape");
    await sharePlaceAt(page, spot);
    await expect(status).toHaveText(fr.share.copied);
    await page.getByRole("button", { name: fr.measure.start }).click();
    await expect(status).toHaveText("");
  } finally {
    await diver.close();
  }
});

test("shows a visitor only measure and share", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await pressAt(page, LONG_PRESS_SPOTS[sizeOf(testInfo)]);

  await expect(pointMenu(page).getByRole("menuitem")).toHaveText([
    fr.mapMenu.measureFrom,
    fr.mapMenu.sharePlace,
  ]);
  await expect(placementRegion(page)).toHaveCount(0);
});

test("opens no menu while measuring or placing", async ({ browser }, testInfo) => {
  const spot = LONG_PRESS_SPOTS[sizeOf(testInfo)];
  const diver = await openReady(browser, testInfo);
  const { page } = diver;
  try {
    await page.getByRole("button", { name: fr.measure.start }).click();
    await pressAt(page, spot);
    await page.waitForTimeout(500);
    await expect(page.getByRole("menu")).toHaveCount(0);
    await page.keyboard.press("Escape");

    await startPlacement(page);
    await pressAt(page, spot);
    await page.waitForTimeout(500);
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(placementRegion(page)).toBeVisible();
  } finally {
    await diver.close();
  }
});
