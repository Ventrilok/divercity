import { expect, type Locator, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { wgs84ToLv95, type Lv95 } from "../src/lib/coords";
import { waitForMotion } from "./layout";
import { readWgs84AsLv95 } from "./pointer";

const form = (page: Page) => page.locator(".pin-editor");

export function distanceM(a: Lv95, b: Lv95): number {
  return Math.hypot(a.e - b.e, a.n - b.n);
}

// « + Ajouter » in the map's tools.
export const addButtonOf = (page: Page) =>
  page.getByRole("button", { name: fr.add.button, exact: true });

// « + Ajouter », then « Une épingle » or « Un site » in its menu.
export async function chooseAdd(page: Page, choice: string): Promise<void> {
  await addButtonOf(page).click();
  await page.getByRole("menuitem", { name: choice, exact: true }).click();
}

// « + Ajouter » then « Une épingle »: the form of a new pin opens at once, its point under the mark.
export async function startPlacement(page: Page): Promise<Locator> {
  await chooseAdd(page, fr.add.pin);
  return placementForm(page);
}

// Waits for a form whose point follows the map, and for the map to have taken the size the panel leaves it.
export async function placementForm(page: Page): Promise<Locator> {
  await expect(form(page).getByText(fr.editor.follow)).toBeVisible();
  // The panel opens and the map shrinks: taps are placed on the map only once it has taken its new size, the
  // panel's slide over.
  await waitForMotion(page.locator(".pins-panel"));
  const area = page.locator(".map-area");
  const canvas = page.locator(".maplibregl-canvas");
  await expect
    .poll(async () => {
      const [areaBox, canvasBox] = await Promise.all([area.boundingBox(), canvas.boundingBox()]);
      if (!areaBox || !canvasBox) return false;
      // The canvas takes whole pixels of an area that may end on a fraction of one.
      const near = (a: number, b: number) => Math.abs(a - b) < 1;
      return near(areaBox.width, canvasBox.width) && near(areaBox.height, canvasBox.height);
    })
    .toBe(true);
  return form(page);
}

// The position shown in the form of a pin, in WGS 84 decimal: a field while the
// point follows the map, text otherwise.
export async function formPosition(page: Page): Promise<Lv95> {
  const value = form(page).locator(".position-value");
  return readWgs84AsLv95(
    await value.evaluate((shown) =>
      shown instanceof HTMLInputElement ? shown.value : (shown.textContent ?? ""),
    ),
  );
}

// The depth the form shows, or what it says in its place; not what a screen reader is told of it.
export const formDepth = (page: Page) =>
  form(page).locator(".card-depth > :is(.number, .card-depth-none)");

// The field that takes the depth's place where the map has none.
export const depthField = (page: Page) => form(page).getByLabel(fr.editor.depthOptional);

// The position the form shows, once the map and the depth reads have stopped changing it.
export async function settledPosition(page: Page): Promise<Lv95> {
  let last = "";
  await expect
    .poll(async () => {
      const text = `${await formPosition(page).then((at) => `${at.e} ${at.n}`)} ${await form(page).locator(".card-depth").innerText()}`;
      const settled = text === last;
      last = text;
      return settled;
    })
    .toBe(true);
  return formPosition(page);
}

// The centre of the map as the address gives it, rounded to 5 decimals (about a metre).
export function addressCentre(page: Page): Lv95 {
  const params = new URL(page.url()).searchParams;
  return wgs84ToLv95({ lat: Number(params.get("lat")), lon: Number(params.get("lon")) });
}

// Waits for the map to have slid to a pin. The pin's form shows before the map has loaded and slid there, and a touch
// before that lands elsewhere or stops the slide. The address, written when a move ends, says where the map is.
export async function mapReaches(page: Page, pin: Lv95, withinM = 5): Promise<void> {
  await expect.poll(() => distanceM(addressCentre(page), pin)).toBeLessThan(withinM);
}

// The centre of the map once it is still: the address gives the same one twice, 500 ms apart. The address changes
// only when a move ends, and a slide of the arrow keys lasts 300 ms; the first probe runs at once, so it only reads.
export async function stillCentre(page: Page): Promise<Lv95> {
  let centre: Lv95 | null = null;
  await expect
    .poll(
      () => {
        const before = centre;
        centre = addressCentre(page);
        return before !== null && centre.e === before.e && centre.n === before.n;
      },
      { intervals: [500] },
    )
    .toBe(true);
  return addressCentre(page);
}

// Slides a still map with an arrow key and gives its centre after the last press. The address changes once per slide,
// when it ends: each press waits for its own, as a slow page may draw nothing for longer than any fixed pause.
export async function slideMap(
  page: Page,
  key: "ArrowLeft" | "ArrowUp",
  presses: number,
): Promise<Lv95> {
  for (let press = 1; press <= presses; press += 1) {
    const before = addressCentre(page);
    await page.keyboard.press(key);
    await expect.poll(() => distanceM(addressCentre(page), before)).toBeGreaterThan(0);
  }
  return addressCentre(page);
}

// Presses `key` until `target` has the keyboard, at most 12 times, and gives the number of presses.
export async function tabUntilFocused(
  page: Page,
  target: Locator,
  key: "Tab" | "Shift+Tab",
): Promise<number> {
  for (let presses = 1; presses <= 12; presses += 1) {
    await page.keyboard.press(key);
    if (await target.evaluate((element) => element === document.activeElement)) return presses;
  }
  throw new Error(`${key} did not reach the element`);
}

export const siteField = (page: Page) =>
  page.getByRole("combobox", { name: fr.editor.site, exact: true });

/**
 * Gives the new pin the test's own site: the nearest may be another test's, removed before this pin is saved. Call it
 * once the map no longer moves: chosen while it is already the nearest, the site still follows the map.
 */
export async function chooseOwnSite(page: Page, name: string): Promise<void> {
  await siteField(page).selectOption({ label: name });
}
