import { expect, type Locator, type Page } from "@playwright/test";

// The account control goes below the view switcher under this width (see auth.css).
export const BESIDE_SWITCHER_FROM = 728;

export async function expectClearOfSwitcher(page: Page, control: Locator): Promise<void> {
  const viewport = page.viewportSize();
  const box = await control.boundingBox();
  const switcher = await page.locator(".view-switcher").boundingBox();
  if (!viewport || !box || !switcher) throw new Error("Missing box or viewport");
  const at = `at ${viewport.width} px`;
  expect(box.x, at).toBeGreaterThanOrEqual(0);
  expect(box.y, at).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, at).toBeLessThanOrEqual(viewport.width);
  expect(box.height, at).toBeGreaterThanOrEqual(44);
  const apartX = box.x >= switcher.x + switcher.width || switcher.x >= box.x + box.width;
  const apartY = box.y >= switcher.y + switcher.height || switcher.y >= box.y + box.height;
  expect(apartX || apartY, `overlap ${at}`).toBe(true);
}

export async function expectClearAtEverySize(page: Page, control: Locator): Promise<void> {
  const projectWidth = page.viewportSize()?.width ?? BESIDE_SWITCHER_FROM;
  for (const width of [projectWidth, BESIDE_SWITCHER_FROM, BESIDE_SWITCHER_FROM - 1, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await expectClearOfSwitcher(page, control);
  }
}
