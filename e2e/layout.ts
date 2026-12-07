import { expect, type Locator, type Page } from "@playwright/test";

// The map width where `locate.css` moves its message beside the switcher (a container query on 728 px): the checks keep probing it.
export const BESIDE_SWITCHER_FROM = 728;

// Window widths where the map area crosses that width: the panel takes 360 px on desktop, 48 px on tablet.
const DESKTOP_CROSSING = BESIDE_SWITCHER_FROM + 360;
const TABLET_CROSSING = BESIDE_SWITCHER_FROM + 48;

// Over a narrow map the switcher hides behind « Couches »: the control has only to stay on screen.
export async function expectClearOfSwitcher(page: Page, control: Locator): Promise<void> {
  const viewport = page.viewportSize();
  const box = await control.boundingBox();
  if (!viewport || !box) throw new Error("Missing box or viewport");
  const at = `at ${viewport.width} px`;
  expect(box.x, at).toBeGreaterThanOrEqual(0);
  expect(box.y, at).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, at).toBeLessThanOrEqual(viewport.width);
  expect(box.height, at).toBeGreaterThanOrEqual(44);
  const switcher = await page.locator(".view-switcher").boundingBox();
  if (!switcher) return;
  const apartX = box.x >= switcher.x + switcher.width || switcher.x >= box.x + box.width;
  const apartY = box.y >= switcher.y + switcher.height || switcher.y >= box.y + box.height;
  expect(apartX || apartY, `overlap ${at}`).toBe(true);
}

// The control overlaps none of the map credits ("Source : swisstopo") and none of the map's button groups.
export async function expectClearOfMapCorners(page: Page, control: Locator): Promise<void> {
  const box = await control.boundingBox();
  if (!box) throw new Error("Missing box");
  // Without the credit on screen the loop below would pass for nothing.
  await expect(page.locator(".maplibregl-ctrl-attrib")).toBeVisible();
  const others = page.locator(
    ".maplibregl-ctrl-attrib, .maplibregl-ctrl-group, .maplibregl-ctrl-scale, .view-switcher",
  );
  const width = page.viewportSize()?.width;
  for (const other of await others.all()) {
    const found = await other.boundingBox();
    if (!found) continue;
    // The control is one of the others when it is the switcher or a button group.
    if (found.x === box.x && found.y === box.y && found.width === box.width) continue;
    const apartX = box.x >= found.x + found.width || found.x >= box.x + box.width;
    const apartY = box.y >= found.y + found.height || found.y >= box.y + box.height;
    expect(
      apartX || apartY,
      `overlap with ${await other.getAttribute("class")} at ${width} px`,
    ).toBe(true);
  }
}

export async function expectClearAtEverySize(
  page: Page,
  control: Locator,
  alsoClearOf: (page: Page, control: Locator) => Promise<void> = async () => undefined,
): Promise<void> {
  const projectWidth = page.viewportSize()?.width ?? BESIDE_SWITCHER_FROM;
  const widths = [
    projectWidth,
    DESKTOP_CROSSING,
    DESKTOP_CROSSING - 1,
    TABLET_CROSSING,
    TABLET_CROSSING - 1,
    360,
  ];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    await expectClearOfSwitcher(page, control);
    await alsoClearOf(page, control);
  }
}

// The account control lives in the header: inside the banner and the screen, and big enough to press.
export async function expectInBanner(page: Page, control: Locator): Promise<void> {
  const viewport = page.viewportSize();
  const box = await control.boundingBox();
  const banner = await page.getByRole("banner").boundingBox();
  if (!viewport || !box || !banner) throw new Error("Missing box or viewport");
  const at = `at ${viewport.width} px`;
  expect(box.x, at).toBeGreaterThanOrEqual(banner.x);
  expect(box.y, at).toBeGreaterThanOrEqual(banner.y);
  expect(box.x + box.width, at).toBeLessThanOrEqual(banner.x + banner.width);
  expect(box.y + box.height, at).toBeLessThanOrEqual(banner.y + banner.height);
  expect(box.x + box.width, at).toBeLessThanOrEqual(viewport.width);
  expect(box.width, at).toBeGreaterThanOrEqual(44);
  expect(box.height, at).toBeGreaterThanOrEqual(44);
}

// The add button leaves the header on the render after the resize: the check retries until it has.
export async function expectInBannerAtEverySize(page: Page, control: Locator): Promise<void> {
  for (const width of [page.viewportSize()?.width ?? 1280, 1024, 1023, 600, 599, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(() => expectInBanner(page, control)).toPass({ timeout: 2000 });
  }
}
