import { fr } from "../src/i18n/fr";
import { lv95ToWgs84, type Lv95 } from "../src/lib/coords";
import { expect, test } from "./fixtures";
import { openAsDiver, sizeOf } from "./divers";
import { removePinAs } from "./pins-api";
import { expectNoDiversPinAt, mapBox, screenPosition, STACK_CLOSE_UP } from "./pointer";
import { SPOTS, STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

// Bare water south of the marker spots: no pin of any test is there.
const BARE_N = 1_200_500;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("shows each pin where it was placed", async ({ browser, page, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Marqueur ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "d");
  await testPins.create(diver.token, {
    name,
    type: "wreck",
    at: SPOTS.marker[size],
  });
  try {
    await page.goto("/");
    const marker = page.locator(".map-area").getByRole("button", { name: `${name}, Épave` });
    await expect(marker).toBeVisible();
    const box = await marker.boundingBox();
    if (!box) throw new Error("The marker is not displayed");
    const expected = screenPosition(SPOTS.marker[size], await mapBox(page));
    expect(Math.abs(box.x + box.width / 2 - expected.x)).toBeLessThanOrEqual(3);
    expect(Math.abs(box.y + box.height - expected.y)).toBeLessThanOrEqual(3);
  } finally {
    await diver.close();
  }
});

test("hides deleted pins", async ({ browser, page, request, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const kept = `Gardée ${size} ${stamp}`;
  const gone = `Supprimée ${size} ${stamp}`;
  const diver = await openAsDiver(browser, testInfo, "d");
  try {
    await testPins.create(diver.token, { name: kept, type: "wreck", at: STACK });
    const goneId = await testPins.create(diver.token, { name: gone, type: "wreck", at: STACK });
    await removePinAs(request, diver.token, goneId);
    await page.goto(STACK_CLOSE_UP);
    const map = page.locator(".map-area");
    await expect(map.getByRole("button", { name: `${kept}, Épave` })).toBeVisible();
    await expect(map.getByRole("button", { name: gone })).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("draws the chosen pin above a pin placed on it", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const nameA = `Paire A ${size} ${stamp}`;
  const nameB = `Paire B ${size} ${stamp}`;
  const diver = await openAsDiver(browser, testInfo, "d");
  for (const name of [nameA, nameB]) {
    await testPins.create(diver.token, { name, type: "wreck", at: SPOTS.label[size] });
  }
  try {
    // At the closest zoom, where two pins on one spot do not group.
    await page.goto(linkTo(SPOTS.label[size], 20));
    const markerOf = (name: string) =>
      page.locator(".map-area").getByRole("button", { name: `${name}, Épave` });
    const markerA = markerOf(nameA);
    const markerB = markerOf(nameB);
    await expect(markerB).toBeVisible();
    // The database returns pins in no set order. The one first in the page is covered by the other.
    const firstIsA = await markerA.evaluate(
      (element, other) =>
        Boolean(element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING),
      await markerB.elementHandle(),
    );
    const chosen = firstIsA ? markerA : markerB;
    const chosenName = firstIsA ? nameA : nameB;
    // A click on the map would hit the pin above it, so the pin is chosen on the pins page.
    await page.goto("/map/pins");
    await page
      .getByRole("link", { name: fr.pinsPage.seeOnMapNamed(chosenName), exact: true })
      .click();
    await expect(chosen).toHaveAttribute("data-selected", "true");
    // The map moves to the chosen pin: the centre is read again on each try.
    await expect
      .poll(() =>
        chosen.evaluate((marker) => {
          const box = marker.querySelector(".pin-marker-shape")?.getBoundingClientRect();
          if (!box) return false;
          const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return marker.contains(top);
        }),
      )
      .toBe(true);
  } finally {
    await diver.close();
  }
});

test("selects a pin without reading the depth there", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Choisie ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "d");
  await testPins.create(diver.token, {
    name,
    type: "wreck",
    at: SPOTS.marker[size],
  });
  try {
    await page.goto("/");
    const marker = page.locator(".map-area").getByRole("button", { name: `${name}, Épave` });
    // Control: a click on bare map does show the reading marker, so the absence checked below means something.
    const map = await mapBox(page);
    const bare = screenPosition({ e: SPOTS.marker[size].e, n: BARE_N }, map);
    await expectNoDiversPinAt(page, bare);
    await page.mouse.click(bare.x, bare.y);
    const tapMarker = page.locator(".tap-marker");
    await expect(tapMarker).toHaveCount(1);

    await marker.click();
    await expect(marker).toHaveAttribute("data-selected", "true");
    await expect(marker.locator(".pin-marker-name", { hasText: name })).toBeVisible();
    // Let a reading started by the click finish: tiles loaded, then two frames for the render.
    await page.waitForLoadState("networkidle");
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    // Hovering the marker shows no tap marker; a click reading there would have shown one again.
    await expect(tapMarker).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

// A link that opens the map centred on a point, at the given zoom.
function linkTo(at: Lv95, zoom: number): string {
  const { lat, lon } = lv95ToWgs84(at);
  return `/?lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}&zoom=${zoom}&view=bathymetry`;
}

test("draws each pin with its type icon", async ({ browser, page, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Icône ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "c");
  await testPins.create(diver.token, { name, type: "hazard", at: SPOTS.marker[size] });
  try {
    await page.goto("/");
    const marker = page.locator(".map-area").getByRole("button", { name: `${name}, Danger` });
    await expect(marker).toBeVisible();
    // The drop in the colour of the type, and the white icon on it.
    const fills = await marker
      .locator(".pin-marker-shape path")
      .evaluateAll((paths) => paths.map((path) => getComputedStyle(path).fill));
    expect(fills).toEqual(["rgb(192, 57, 43)", "rgb(255, 255, 255)"]);
  } finally {
    await diver.close();
  }
});

test("names every pin from zoom 16", async ({ browser, page, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const nameA = `Nom A ${size} ${stamp}`;
  const nameB = `Nom B ${size} ${stamp}`;
  const a = SPOTS.names[size];
  // 160 m apart: two markers at the start zoom, not one group.
  const b = { e: a.e, n: a.n + 160 };
  const diver = await openAsDiver(browser, testInfo, "c");
  await testPins.create(diver.token, { name: nameA, type: "wreck", at: a });
  await testPins.create(diver.token, { name: nameB, type: "wreck", at: b });
  try {
    await page.goto("/");
    const map = page.locator(".map-area");
    const markerA = map.getByRole("button", { name: `${nameA}, Épave` });
    await markerA.click();
    await expect(markerA.locator(".pin-marker-name", { hasText: nameA })).toBeVisible();
    const nameFont = await markerA
      .locator(".pin-marker-name")
      .evaluate((element) => getComputedStyle(element).fontFamily);
    expect(nameFont).toMatch(/^"?Inter"?,/);
    // At the start zoom only the chosen pin carries its name.
    await expect(map.locator(".pin-marker-name", { hasText: nameB })).toHaveCount(0);

    await page.goto(linkTo({ e: a.e, n: a.n + 80 }, 16.5));
    await expect(map.locator(".pin-marker-name", { hasText: nameA })).toBeVisible();
    await expect(map.locator(".pin-marker-name", { hasText: nameB })).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("cuts a long name", async ({ browser, page, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `${size} ${Date.now()} ${"nom très long ".repeat(5)}`.slice(0, 60).trim();
  const diver = await openAsDiver(browser, testInfo, "c");
  await testPins.create(diver.token, { name, type: "wreck", at: SPOTS.label[size] });
  try {
    await page.goto(linkTo(SPOTS.label[size], 17));
    const marker = page.locator(".map-area").getByRole("button", { name: `${name}, Épave` });
    await expect(marker).toBeVisible();
    const nameBox = await marker.locator(".pin-marker-name").boundingBox();
    if (!nameBox) throw new Error("The name is not displayed");
    expect(nameBox.width).toBeLessThanOrEqual(160);
    // The name sits beside the drop: a click on the drop still chooses the pin.
    await expect(marker).toHaveAttribute("data-selected", "false");
    await marker.locator(".pin-marker-shape").click();
    await expect(marker).toHaveAttribute("data-selected", "true");
  } finally {
    await diver.close();
  }
});

test("keeps the chosen pin on top of a name that crosses it", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const west = `Couchant ${size} ${stamp}`;
  const east = `Levant ${size} ${stamp}`;
  const at = SPOTS.crowd[size];
  const diver = await openAsDiver(browser, testInfo, "c");
  await testPins.create(diver.token, { name: west, type: "wreck", at });
  await testPins.create(diver.token, { name: east, type: "wreck", at: { e: at.e + 10, n: at.n } });
  try {
    await page.goto(linkTo(at, 18));
    const markerOf = (name: string) =>
      page.locator(".map-area").getByRole("button", { name: `${name}, Épave` });
    await expect(markerOf(west)).toBeVisible();
    await markerOf(east).focus();
    await page.keyboard.press("Enter");
    await expect(markerOf(east)).toHaveAttribute("data-selected", "true");
    // The map may slide to make room for the card: the drop is located and hit in one step, before it can move.
    const hitSelected = await markerOf(east)
      .locator(".pin-marker-shape")
      .evaluate((drop) => {
        const { x, y, width, height } = drop.getBoundingClientRect();
        const hit = document.elementFromPoint(x + width / 2, y + height / 2);
        return hit?.closest(".pin-marker")?.getAttribute("data-selected");
      });
    expect(hitSelected).toBe("true");
  } finally {
    await diver.close();
  }
});
