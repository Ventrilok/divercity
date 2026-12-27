import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { expectClearAtEverySize } from "./layout";
import { openPinSheet, panelBeside } from "./panel";
import { chooseAdd } from "./placement";
import { longPressAt, mapBox, screenPositionInView, tapInView, viewAt, viewLink } from "./pointer";
import { MEASURE, MEASURE_PINS, STACK } from "./spots";
import { expectReadyAsDiver } from "./session";
import { expectSupabaseRunning } from "./supabase";

const AT = viewAt(MEASURE.centre, 17);

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

async function openMeasure(page: Page) {
  await page.goto(viewLink(AT));
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: fr.measure.start }).click();
  return page.getByRole("region", { name: fr.measure.label });
}

test("measures the distance and the bearing between two taps", async ({ page }) => {
  const bar = await openMeasure(page);
  await expect(bar).toContainText(fr.measure.from);
  await tapInView(page, MEASURE.a, AT);
  await expect(bar).toContainText(fr.measure.to);
  await tapInView(page, MEASURE.b, AT);

  const labels = [fr.measure.surface, fr.measure.bottom, fr.measure.headingOut];
  await expect(bar.locator(".measure-figures .measure-label")).toHaveText([
    ...labels,
    fr.measure.headingBack,
  ]);
  for (const number of await bar.locator(".measure-figures .number").all()) {
    await expect(number).toHaveCSS("font-family", /JetBrains Mono/);
  }
  await expect(bar).not.toContainText("Touchez");
  const text = await bar.innerText();
  const distance = Number(/(\d+) m en surface/.exec(text)?.[1]);
  expect(distance).toBeGreaterThanOrEqual(99);
  expect(distance).toBeLessThanOrEqual(101);
  // The declination model moves 0.13° a year: these values hold within 1° until about 2030.
  const bearing = /Cap magnétique (\d+)°, retour (\d+)°/.exec(text);
  expect(Math.abs(Number(bearing?.[1]) - 33)).toBeLessThanOrEqual(1);
  expect(Math.abs(Number(bearing?.[2]) - 213)).toBeLessThanOrEqual(1);
});

test("places nothing on a long press while measuring", async ({ browser }, testInfo) => {
  if (!testInfo.project.use.hasTouch) {
    test.skip(true, "A long press needs a touch screen");
    return;
  }
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    const bar = await openMeasure(page);
    await expectReadyAsDiver(page);
    await longPressAt(page, MEASURE.a, { at: AT });

    await page.waitForTimeout(500);
    await expect(page.locator(".pin-editor")).toHaveCount(0);
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(page.locator(".menu-point")).toHaveCount(0);
    await expect(bar).toBeVisible();

    // Not measuring any more, the same press opens the menu: the absence above is not a missed press.
    await bar.getByRole("button", { name: fr.measure.finish }).click();
    await longPressAt(page, MEASURE.a, { at: AT });
    await expect(page.getByRole("menu", { name: fr.mapMenu.pointLabel })).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("starts again on a third tap", async ({ page }) => {
  const bar = await openMeasure(page);
  await tapInView(page, MEASURE.a, AT);
  await tapInView(page, MEASURE.b, AT);
  await expect(bar.locator(".measure-figures")).toBeVisible();
  await tapInView(page, MEASURE.a, AT);
  await expect(bar).toContainText(fr.measure.to);
});

test("ends with the cross or Escape", async ({ page }) => {
  const bar = await openMeasure(page);
  const readout = page.getByRole("region", { name: fr.readout.label });
  await expect(readout).toBeHidden();
  await bar.getByRole("button", { name: fr.measure.finish }).click();
  await expect(bar).toBeHidden();
  await expect(page.getByRole("button", { name: fr.measure.start })).toBeVisible();
  await expect(readout).toBeVisible();

  await page.getByRole("button", { name: fr.measure.start }).click();
  await expect(bar).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(bar).toBeHidden();
});

test("ends when a new pin's form opens", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    const bar = await openMeasure(page);
    await chooseAdd(page, fr.add.pin);
    await expect(page.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
    await expect(bar).toBeHidden();
    await expect(page.getByRole("button", { name: fr.measure.start })).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("keeps the measure controls within reach", async ({ page }) => {
  const start = page.getByRole("button", { name: fr.measure.start });
  await page.goto(viewLink(AT));
  expect((await start.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await start.click();
  const bar = page.getByRole("region", { name: fr.measure.label });
  const finish = bar.getByRole("button", { name: fr.measure.finish });
  expect((await finish.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expectClearAtEverySize(page, bar);
});

test("marks both ends on the map", async ({ page }) => {
  await openMeasure(page);
  await tapInView(page, MEASURE.a, AT);
  await tapInView(page, MEASURE.b, AT);

  const ends = page.locator(".measure-point");
  await expect(ends).toHaveCount(2);
  const map = await mapBox(page);
  for (const [index, point] of [MEASURE.a, MEASURE.b].entries()) {
    const box = await ends.nth(index).boundingBox();
    const tapped = screenPositionInView(point, map, AT);
    expect(Math.abs((box?.x ?? 0) + (box?.width ?? 0) / 2 - tapped.x)).toBeLessThanOrEqual(4);
    expect(Math.abs((box?.y ?? 0) + (box?.height ?? 0) / 2 - tapped.y)).toBeLessThanOrEqual(4);
  }
});

test("leaves no stray end when both taps hit the same point", async ({ page }) => {
  await openMeasure(page);
  await tapInView(page, MEASURE.a, AT);
  // Two touches closer than this are read as a double tap, which zooms instead of clicking.
  await page.waitForTimeout(500);
  await tapInView(page, MEASURE.a, AT);
  await expect(page.locator(".measure-point")).toHaveCount(2);
  await tapInView(page, MEASURE.b, AT);
  await expect(page.locator(".measure-point")).toHaveCount(1);
});

test("measures along the bottom and gives the depths at both ends", async ({ page }) => {
  const bar = await openMeasure(page);
  await tapInView(page, MEASURE.a, AT);
  await tapInView(page, MEASURE.b, AT);

  await expect(bar).toContainText(/\d+ m en suivant le fond/);
  const text = await bar.innerText();
  const flat = Number(/(\d+) m en surface/.exec(text)?.[1]);
  const along = Number(/(\d+) m en suivant le fond/.exec(text)?.[1]);
  expect(along).toBeGreaterThanOrEqual(flat);
  expect(along).toBeLessThanOrEqual(flat + 30);
  const [from, to] = await bar.locator(".measure-end .number").allInnerTexts();
  expect(from).toMatch(/^\d+ m$/);
  expect(to).toMatch(/^\d+ m$/);
  expect(text).toContain(fr.measure.depths(from ?? "", to ?? ""));
});

test("measures from one pin to another with the keyboard", async ({
  browser,
  page,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  test.skip(sizeOf(testInfo) !== "desktop", "The keyboard is for computers");
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const nameP = `Mesure P ${size} ${stamp}`;
  const nameQ = `Mesure Q ${size} ${stamp}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    const { p, q } = MEASURE_PINS;
    const siteId = await testSites.create(diver.token, {
      name: `Mesure ${size} ${stamp}`,
      at: { e: (p.e + q.e) / 2, n: p.n + 300 },
    });
    await testPins.create(diver.token, { name: nameP, type: "wreck", at: p, depthM: 4, siteId });
    await testPins.create(diver.token, { name: nameQ, type: "wreck", at: q, depthM: 5, siteId });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: fr.measure.start }).click();
    const bar = page.getByRole("region", { name: fr.measure.label });
    const map = page.locator(".map-area");
    for (const name of [nameP, nameQ]) {
      const marker = map.getByRole("button", { name: new RegExp(`^${name}`) });
      await marker.focus();
      await page.keyboard.press("Enter");
    }
    await expect(bar).toContainText("300 m en surface");
    const bearing = /Cap magnétique (\d+)°/.exec(await bar.innerText());
    expect(Math.abs(Number(bearing?.[1]) - 86)).toBeLessThanOrEqual(1);
    await expect(bar).toContainText(fr.measure.alongBottomUnknown);
    await expect(bar.locator(".measure-figures")).toContainText(fr.measure.unknown);
    // No lake is mapped there: the ends show the depths saved with the pins.
    await expect(bar.locator(".measure-end .number")).toHaveText(["4 m", "5 m"]);
    await expect(bar).toContainText(fr.measure.depths("4 m", "5 m"));

    // The same from a pin's card, to a bare point of the water: only the pin has a depth.
    await map.getByRole("button", { name: new RegExp(`^${nameP}`) }).focus();
    await map.getByRole("button", { name: fr.mapMenu.measureFrom }).first().press("Enter");
    const box = await mapBox(page);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 3);
    await expect(bar.locator(".measure-end .number")).toHaveText(["4 m", fr.readout.noDepth]);
  } finally {
    await diver.close();
  }
});

test("folds the panel of a form under the map while measuring, not beside it", async ({
  browser,
  testPins,
}, testInfo) => {
  const name = `Pli mesure ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await testPins.create(diver.token, { name, type: "wreck", at: STACK });
    await openPinSheet(page, name);
    await page.locator(".pin-sheet").getByRole("button", { name: fr.pins.edit }).click();
    await expect(page.getByRole("heading", { name: fr.editor.editTitle })).toBeVisible();
    const panel = page.locator(".pins-panel");
    await expect(panel).toHaveAttribute("data-open", "true");
    await page.getByRole("button", { name: fr.measure.start }).click();
    await expect(panel).toHaveAttribute("data-open", String(panelBeside(sizeOf(testInfo))));
    await expect(page.getByRole("region", { name: fr.measure.label })).toBeVisible();
    await expect(page.locator(".pin-editor")).toBeVisible({
      visible: panelBeside(sizeOf(testInfo)),
    });
  } finally {
    await diver.close();
  }
});

test("does not zoom on a double-click while measuring", async ({ page }) => {
  test.skip(!!test.info().project.use.hasTouch, "A double-click needs a mouse");
  const zoomInAddress = () => Number(new URL(page.url()).searchParams.get("zoom"));
  const bar = await openMeasure(page);
  const centre = await mapBox(page);
  const [x, y] = [centre.x + centre.width / 2, centre.y + centre.height / 3];
  await page.mouse.dblclick(x, y);
  await page.waitForTimeout(1200);
  expect(zoomInAddress() || 17).toBe(17);

  await bar.getByRole("button", { name: fr.measure.finish }).click();
  await page.mouse.dblclick(x, y);
  await expect.poll(zoomInAddress).toBeGreaterThan(17);
});
