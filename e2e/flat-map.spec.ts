import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { addressCentre, distanceM } from "./placement";
import { mapBox, readWgs84AsLv95, tapInView, viewAt, viewLink } from "./pointer";
import { DEPTH_POINTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

// Beyond the lakes, where no test saves a pin.
const START = DEPTH_POINTS.north;
const ZOOM = 17;

const compassOf = (page: Page) =>
  page.getByRole("button", { name: fr.mapLibre["NavigationControl.ResetBearing"] });
const needleOf = (page: Page) => compassOf(page).locator(".maplibregl-ctrl-icon");
const NORTH_UP = /rotate\(-?0deg\)/;

test.beforeEach(async ({ page, request }) => {
  await expectSupabaseRunning(request);
  await page.goto(viewLink(viewAt(START, ZOOM)));
  await page.waitForLoadState("networkidle");
});

// The page does not tell the tilt: a point 60 m north of the centre is where a map seen from above, north up and at the
// first zoom, draws it. Tilted by 30° or more, the map shows a place over 10 m away there.
async function expectSeenFromAbove(page: Page) {
  const centre = addressCentre(page);
  const point = { e: centre.e, n: centre.n + 60 };
  await tapInView(page, point, viewAt(centre, ZOOM));
  const position = page.locator(".depth-readout-position");
  await expect
    .poll(async () => distanceM(readWgs84AsLv95(await position.innerText()), point))
    .toBeLessThan(3);
}

// Up the screen, the way that would tilt a flat map.
const TURNS: Record<string, (page: Page) => Promise<void>> = {
  "Ctrl and the mouse": async (page) => {
    const box = await mapBox(page);
    const from = { x: box.x + box.width / 2 + 150, y: box.y + box.height / 2 + 100 };
    await page.keyboard.down("Control");
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - 60, from.y - 120, { steps: 12 });
    await page.waitForTimeout(250);
    await page.mouse.up();
    await page.keyboard.up("Control");
  },
  "the keyboard": async (page) => {
    await page.locator(".maplibregl-canvas").focus();
    // Each press would tilt by 10°, in 300 ms.
    for (let press = 1; press <= 3; press += 1) {
      await page.keyboard.press("Shift+ArrowUp");
      await page.waitForTimeout(400);
    }
    await page.keyboard.press("Shift+ArrowRight");
  },
};

for (const [means, turn] of Object.entries(TURNS)) {
  test(`turns with ${means} without tilting, and the compass brings north back`, async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop only");
    await turn(page);
    await expect(needleOf(page)).not.toHaveAttribute("style", NORTH_UP);
    await compassOf(page).click();
    await expect(needleOf(page)).toHaveAttribute("style", NORTH_UP);
    expect(distanceM(addressCentre(page), START)).toBeLessThan(2);
    await expectSeenFromAbove(page);
  });
}

test("moves without tilting when two fingers slide up together", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.hasTouch, "Touch screens only");
  const box = await mapBox(page);
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 + 60 };
  const fingers = (dy: number) =>
    [-50, 50].map((dx, id) => ({ id, x: middle.x + dx, y: middle.y + dy }));
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: fingers(0) });
  for (let dy = -10; dy >= -120; dy -= 10) {
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: fingers(dy) });
    await page.waitForTimeout(16);
  }
  // Held still before they lift, so that the map does not glide on.
  await page.waitForTimeout(250);
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => START.n - addressCentre(page).n).toBeGreaterThan(30);
  await expectSeenFromAbove(page);
});
