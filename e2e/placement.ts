import { expect, type Locator, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openPanel } from "./panel";
import { readLv95 } from "./pointer";

// Opens the panel, presses "Ajouter une épingle" and waits for the placement bar.
export async function startPlacement(page: Page): Promise<Locator> {
  await openPanel(page);
  await page.getByRole("button", { name: fr.pins.add }).click();
  return placementBar(page);
}

// Waits for the placement bar and for the map to have taken the size the folded panel leaves it.
export async function placementBar(page: Page): Promise<Locator> {
  const bar = page.getByRole("region", { name: fr.placement.label });
  await expect(bar).toBeVisible();
  // The panel folds and the map grows: taps are placed on the map only once it has taken its new size.
  const area = page.locator(".map-area");
  const canvas = page.locator(".maplibregl-canvas");
  await expect
    .poll(async () => {
      const [areaBox, canvasBox] = await Promise.all([area.boundingBox(), canvas.boundingBox()]);
      return areaBox?.width === canvasBox?.width && areaBox?.height === canvasBox?.height;
    })
    .toBe(true);
  return bar;
}

// The position shown in the form of a new pin.
export async function formPosition(page: Page): Promise<Lv95> {
  const label = page.locator(".pin-editor").getByText(fr.editor.position);
  return readLv95((await label.locator("..").textContent()) ?? "");
}
