import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver } from "./divers";
import { expect, test } from "./fixtures";
import { type Box } from "./pointer";
import { startPlacement } from "./placement";
import { tapInView, viewAt, viewLink } from "./pointer";
import { MEASURE } from "./spots";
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
  ".placement-card",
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
    await expect(page.locator(".measure-bar")).toContainText(fr.measure.again);
    await expectNoOverlap(page, "measuring");

    await page.getByRole("button", { name: fr.measure.start }).click();
    await startPlacement(page);
    await expect(page.locator(".placement-card")).toContainText(fr.readout.coordinates);
    await expectNoOverlap(page, "placing");
  } finally {
    await diver.close();
  }
});
