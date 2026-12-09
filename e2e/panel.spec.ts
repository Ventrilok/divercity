import { expect, test } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openPanel } from "./panel";
import { mapBox } from "./pointer";

const DESKTOP_FROM = 1024;
const TABLET_FROM = 600;
// The header spans the window above the map and the panel: 56 px below 600 px, 64 px from there. From 768 px it
// is 76 px high on the grey page, which keeps 20 px around the surfaces and 16 px between them.
const HEADER_PHONE = 56;
const HEADER_WIDE = 64;
const SHELL_FROM = 768;
const HEADER_SHELL = 76;
const MARGIN = 20;
const GAP = 16;

function panelHeight(viewport: { width: number; height: number }): number {
  return viewport.width >= SHELL_FROM
    ? viewport.height - HEADER_SHELL - MARGIN
    : viewport.height - HEADER_WIDE;
}

test("places the pins panel for the screen size", async ({ page }) => {
  await page.goto("/");
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("The viewport size is not set");
  const panel = page.locator(".pins-panel");
  const toggle = page.locator(".pins-toggle");
  const title = panel.getByRole("heading", { name: /^\d+ épingles?$/ });

  if (viewport.width >= DESKTOP_FROM) {
    const box = await panel.boundingBox();
    expect(box).toMatchObject({
      x: viewport.width - MARGIN - 360,
      y: HEADER_SHELL,
      width: 360,
      height: panelHeight(viewport),
    });
    await expect(toggle).toBeHidden();
    await expect(title).toBeVisible();
    const map = await mapBox(page);
    expect(map.x + map.width).toBe(viewport.width - MARGIN - 360 - GAP);
  } else if (viewport.width >= TABLET_FROM) {
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    const toggleBox = await toggle.boundingBox();
    expect(toggleBox?.width).toBeGreaterThanOrEqual(44);
    expect(toggleBox?.height).toBeGreaterThanOrEqual(44);
    expect((await panel.boundingBox())?.width).toBe(48);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(title).toBeVisible();
    expect(await panel.boundingBox()).toMatchObject({ width: 360, height: panelHeight(viewport) });
    await toggle.click();
    await expect.poll(async () => (await panel.boundingBox())?.width).toBe(48);
  } else {
    expect(await panel.boundingBox()).toMatchObject({ y: viewport.height - 56, height: 56 });
    await toggle.click();
    await expect(title).toBeVisible();
    const open = await panel.boundingBox();
    const body = viewport.height - HEADER_PHONE;
    expect(Math.abs((open?.height ?? 0) - Math.round(0.6 * body))).toBeLessThanOrEqual(1);
    const map = await mapBox(page);
    expect(Math.abs(map.y + map.height - (open?.y ?? 0))).toBeLessThanOrEqual(1);
  }
});

test("keeps the swisstopo source and the map buttons visible beside the open panel", async ({
  page,
}) => {
  await page.goto("/");
  await openPanel(page);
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
});
