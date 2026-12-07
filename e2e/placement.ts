import { expect, type Locator, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openPanel } from "./panel";
import { readLv95 } from "./pointer";

const card = (page: Page) => page.getByRole("region", { name: fr.placement.label });

export function distanceM(a: Lv95, b: Lv95): number {
  return Math.hypot(a.e - b.e, a.n - b.n);
}

// Opens the panel, presses "Ajouter une épingle" and waits for the placement card.
export async function startPlacement(page: Page): Promise<Locator> {
  await openPanel(page);
  await page.getByRole("button", { name: fr.pins.add }).click();
  return placementCard(page);
}

// Waits for the placement card and for the map to have taken the size the folded panel leaves it.
export async function placementCard(page: Page): Promise<Locator> {
  const placement = card(page);
  await expect(placement).toBeVisible();
  // The panel folds and the map grows: taps are placed on the map only once it has taken its new size.
  const area = page.locator(".map-area");
  const canvas = page.locator(".maplibregl-canvas");
  await expect
    .poll(async () => {
      const [areaBox, canvasBox] = await Promise.all([area.boundingBox(), canvas.boundingBox()]);
      return areaBox?.width === canvasBox?.width && areaBox?.height === canvasBox?.height;
    })
    .toBe(true);
  return placement;
}

// The position shown in the form of a new pin.
export async function formPosition(page: Page): Promise<Lv95> {
  const label = page.locator(".pin-editor").getByText(fr.editor.position);
  return readLv95((await label.locator("..").textContent()) ?? "");
}

// Presses "Valider ici" and waits for the placement to end on the form.
export async function confirmPlacement(page: Page): Promise<void> {
  await card(page).getByRole("button", { name: fr.placement.confirm }).click();
  await expect(card(page)).toHaveCount(0);
  await expect(page.locator(".pin-editor")).toBeVisible();
}

// The position the card shows under the pin, once the map and the depth reads have stopped changing it.
export async function cardPosition(page: Page): Promise<Lv95> {
  let last = "";
  await expect
    .poll(async () => {
      const text = (await card(page).textContent()) ?? "";
      const settled = text === last && /\d'\d{3}, /.test(text);
      last = text;
      return settled;
    })
    .toBe(true);
  return readLv95(last);
}
