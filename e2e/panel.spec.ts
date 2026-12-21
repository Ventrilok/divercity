import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { panelBeside } from "./panel";
import { startPlacement } from "./placement";
import { mapBox } from "./pointer";
import { expectReadyAsDiver } from "./session";

// On a phone the header is 60 px high and the tabs take 68 px at the foot, with 8 px between the surfaces.
// From 768 px it is 76 px high on the grey page, which keeps 20 px around the
// surfaces and 16 px between them.
const HEADER_PHONE = 60;
const TABS_PHONE = 68;
const GAP_PHONE = 8;
const SHELL_FROM = 768;
const HEADER_SHELL = 76;
const MARGIN = 20;
const GAP = 16;

function viewportOf(page: Page): { width: number; height: number } {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("The viewport size is not set");
  return viewport;
}

// The swisstopo source and the map buttons stay on the map, beside the panel.
async function expectMapControlsShown(page: Page): Promise<void> {
  const area = await mapBox(page);
  for (const locator of [
    page.getByText(fr.attribution),
    page.getByRole("button", { name: fr.mapLibre["GeolocateControl.FindMyLocation"] }),
  ]) {
    await expect(locator).toBeVisible();
    const box = await locator.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(area.x);
    expect(box?.y).toBeGreaterThanOrEqual(area.y);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(area.x + area.width);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(area.y + area.height);
  }
}

test("gives the whole width to the map while no panel is needed", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect(page.locator(".pins-panel")).toHaveCount(0);
  const viewport = viewportOf(page);
  const map = await mapBox(page);
  expect(map.x + map.width).toBe(
    viewport.width - (viewport.width >= SHELL_FROM ? MARGIN : GAP_PHONE),
  );
});

test("places the panel of a form for the screen size", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await expectReadyAsDiver(page);
    await startPlacement(page);
    const viewport = viewportOf(page);
    const panel = page.locator(".pins-panel");
    const toggle = page.locator(".pins-toggle");
    await expect(panel.getByRole("heading", { name: fr.editor.newTitle })).toBeVisible();
    await expectMapControlsShown(page);

    if (panelBeside(sizeOf(testInfo))) {
      expect(await panel.boundingBox()).toMatchObject({
        x: viewport.width - MARGIN - 360,
        y: HEADER_SHELL,
        width: 360,
        height: viewport.height - HEADER_SHELL - MARGIN,
      });
      await expect(toggle).toBeHidden();
      const map = await mapBox(page);
      expect(map.x + map.width).toBe(viewport.width - MARGIN - 360 - GAP);
    } else {
      const shell = viewport.width >= SHELL_FROM;
      const bottom = viewport.height - (shell ? MARGIN : TABS_PHONE + GAP_PHONE);
      const gap = shell ? GAP : GAP_PHONE;
      await expect(toggle).toHaveText(fr.editor.newTitle);
      const open = await panel.boundingBox();
      const body = bottom - (shell ? HEADER_SHELL : HEADER_PHONE);
      expect(Math.abs((open?.height ?? 0) - Math.round(0.6 * body))).toBeLessThanOrEqual(1);
      const map = await mapBox(page);
      expect(Math.abs(map.y + map.height + gap - (open?.y ?? 0))).toBeLessThanOrEqual(1);
      await toggle.click();
      await expect
        .poll(async () => await panel.boundingBox())
        .toMatchObject({ y: bottom - 56, height: 56 });
    }
  } finally {
    await diver.close();
  }
});
