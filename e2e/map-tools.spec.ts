import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver } from "./divers";
import { expect, test } from "./fixtures";
import { expectClearOfMapCorners } from "./layout";
import { chosenPinOf, sheetOf, showWholeSheet } from "./panel";
import { STACK_CLOSE_UP, tapInView, viewAt, viewLink, type Box } from "./pointer";
import { startPlacement } from "./placement";
import { MEASURE, STACK } from "./spots";
import { expectReadyAsDiver } from "./session";
import { expectSupabaseRunning } from "./supabase";

const AT = viewAt(MEASURE.centre, 17);
const zoomIn = (page: Page) => page.getByRole("button", { name: "Zoom avant" });

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("hides the zoom buttons on a phone", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "Phone only");
  await page.goto(viewLink(AT));
  await expect(zoomIn(page)).toBeHidden();
  await expect(
    page.getByRole("button", { name: fr.mapLibre["GeolocateControl.FindMyLocation"] }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: fr.measure.start })).toBeVisible();
});

test("keeps the zoom buttons from 600 px", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "phone", "Tablet and desktop only");
  await page.goto(viewLink(AT));
  await expect(zoomIn(page)).toBeVisible();
});

test("shows a scale", async ({ page }) => {
  await page.goto(viewLink(AT));
  const scale = page.locator(".maplibregl-ctrl-scale");
  await expect(scale).toBeVisible();
  await expect(scale).toHaveText(/\sk?m$/);
});

test("turns « Mesurer » into a toggle", async ({ page }) => {
  await page.goto(viewLink(AT));
  const button = page.getByRole("button", { name: fr.measure.start });
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  if (!test.info().project.use.hasTouch) {
    await button.hover();
    expect(await button.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(
      "rgb(255, 122, 26)",
    );
  }
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("region", { name: fr.measure.label })).toBeHidden();
});

const SELECTORS = [
  ".maplibregl-ctrl-top-right .maplibregl-ctrl-group",
  ".maplibregl-ctrl-scale",
  ".maplibregl-ctrl-attrib",
  ".view-switcher",
  ".depth-readout",
  ".measure-bar",
];

async function expectNoOverlap(page: Page, state: string) {
  const boxes: { name: string; box: Box }[] = [];
  for (const selector of SELECTORS) {
    for (const element of await page.locator(selector).all()) {
      const box = await element.boundingBox();
      if (box) boxes.push({ name: selector, box });
    }
  }
  expect(boxes.map((found) => found.name)).toContain(".maplibregl-ctrl-attrib");
  for (const [i, one] of boxes.entries()) {
    for (const other of boxes.slice(i + 1)) {
      const a = one.box;
      const b = other.box;
      const apart =
        a.x >= b.x + b.width ||
        b.x >= a.x + a.width ||
        a.y >= b.y + b.height ||
        b.y >= a.y + a.height;
      expect(apart, `${state}: ${one.name} overlaps ${other.name}`).toBe(true);
    }
  }
}

test("keeps the map tools apart", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(AT));
    await expectReadyAsDiver(page);
    await page.waitForLoadState("networkidle");
    await expectNoOverlap(page, "idle");

    await tapInView(page, MEASURE.a, AT);
    await expect(page.locator(".depth-readout .depth-readout-value")).toBeVisible();
    await expectNoOverlap(page, "reading");

    await page.getByRole("button", { name: fr.measure.start }).click();
    await tapInView(page, MEASURE.a, AT);
    await tapInView(page, MEASURE.b, AT);
    await expect(page.locator(".measure-bar")).toContainText(fr.measure.surface);
    await expectNoOverlap(page, "measuring");

    await page.getByRole("button", { name: fr.measure.start }).click();
    await startPlacement(page);
    // With a form open, a phone's map is short: the credit stays visible, clear of the tools, and the pin fixed at
    // the map's centre stays clear of its buttons and credit.
    await expect(page.getByText(fr.attribution)).toBeVisible();
    await expectNoOverlap(page, "placing");
    await expectClearOfMapCorners(page, page.locator(".placement-pin"));
  } finally {
    await diver.close();
  }
});

test("keeps the depth label clear of the tools, the scale and the credit at every size", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [820, 1180],
      [1280, 800],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto(viewLink(AT));
      await expectReadyAsDiver(page);
      await expect(page.locator(".add-tool")).toBeVisible();
      await expect(page.getByText(fr.readout.hint)).toBeVisible();
      await expectNoOverlap(page, `hint at ${width} px`);
      await tapInView(page, MEASURE.a, AT);
      await expect(page.locator(".depth-readout-value")).toBeVisible();
      await expectNoOverlap(page, `reading at ${width} px`);
    }
  } finally {
    await diver.close();
  }
});

test("hides the depth label on a phone behind a short card, a sheet and a form", async ({
  browser,
  testPins,
}, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "Phone only");
  const author = await openAsDiver(browser, testInfo, "b");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  const name = `Étiquette phone ${Date.now()}`;
  try {
    const id = await testPins.create(author.token, { name, type: "wreck", at: STACK });
    const label = page.locator(".depth-readout");
    await page.goto(`${STACK_CLOSE_UP}&pin=${id}`);
    await expectReadyAsDiver(page);
    await expect(chosenPinOf(page)).toBeVisible();
    await expect(label).toBeHidden();
    await showWholeSheet(page, name);
    await expect(label).toBeHidden();
    await sheetOf(page).getByRole("button", { name: fr.pins.edit }).click();
    await expect(page.locator(".pin-editor")).toBeVisible();
    await expect(label).toBeHidden();
  } finally {
    await diver.close();
    await author.close();
  }
});

test("keeps a visible focus ring on the pressed « Mesurer » button", async ({ page }) => {
  await page.goto(viewLink(AT));
  const button = page.getByRole("button", { name: fr.measure.start });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(button).toBeFocused();
  const ring = await button.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`,
      offset: parseFloat(style.outlineOffset),
      shadow: style.boxShadow,
    };
  });
  expect(ring.outline).toBe("3px solid rgb(255, 122, 26)");
  expect(ring.offset).toBeGreaterThan(0);
  // A white gap between the orange fill and the orange ring.
  expect(ring.shadow).toContain("rgb(255, 255, 255)");
});

test("keeps the scale clear of the credit on a narrow phone", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "Phone only");
  // 14.12 is where the scale is widest with the default width.
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    for (const zoom of [14, 14.12, 17]) {
      await page.goto(viewLink({ ...viewAt(MEASURE.centre, zoom), zoom }));
      const scale = page.locator(".maplibregl-ctrl-scale");
      await expect(scale).toBeVisible();
      await page.waitForTimeout(300);
      const a = await scale.boundingBox();
      const b = await page.locator(".maplibregl-ctrl-attrib").boundingBox();
      if (!a || !b) throw new Error("Missing box");
      const apart =
        a.x + a.width <= b.x ||
        b.x + b.width <= a.x ||
        a.y + a.height <= b.y ||
        b.y + b.height <= a.y;
      expect(
        apart,
        `${width} px, zoom ${zoom}: scale ${JSON.stringify(a)} credit ${JSON.stringify(b)}`,
      ).toBe(true);
    }
  }
});

test("stacks the tools as white pills, « Couches » on top over a narrow map", async ({ page }) => {
  await page.goto(viewLink(AT));
  const layers = page.getByRole("button", { name: fr.views.layers });
  const measure = page.getByRole("button", { name: fr.measure.start });
  await expect(measure).toBeVisible();
  const map = await page.locator(".map-area").boundingBox();
  const narrow = (map?.width ?? 0) < 600;
  await expect(layers).toBeVisible({ visible: narrow });
  const groups = page.locator(".maplibregl-ctrl-top-right .maplibregl-ctrl-group:visible");
  for (const group of await groups.all()) {
    const radius = await group.evaluate((element) => getComputedStyle(element).borderTopLeftRadius);
    expect(radius).toBe("22px");
  }
  if (!narrow) return;
  const [top, below] = await Promise.all([layers.boundingBox(), measure.boundingBox()]);
  expect(top?.y ?? Infinity).toBeLessThan(below?.y ?? 0);
});
