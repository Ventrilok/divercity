import { expect, test } from "./fixtures";
import { openAsDiver, sizeOf } from "./divers";
import { removePinAs } from "./pins-api";
import { openPanel } from "./panel";
import { mapBox, screenPosition } from "./pointer";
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
  const diver = await openAsDiver(browser, testInfo, "b");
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
    expect(Math.abs(box.y + box.height / 2 - expected.y)).toBeLessThanOrEqual(3);
  } finally {
    await diver.close();
  }
});

test("hides deleted pins", async ({ browser, page, request, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const kept = `Gardée ${size} ${stamp}`;
  const gone = `Supprimée ${size} ${stamp}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    await testPins.create(diver.token, { name: kept, type: "wreck", at: STACK });
    const goneId = await testPins.create(diver.token, { name: gone, type: "wreck", at: STACK });
    await removePinAs(request, diver.token, goneId);
    await page.goto("/");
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
  const diver = await openAsDiver(browser, testInfo, "b");
  for (const name of [nameA, nameB]) {
    await testPins.create(diver.token, { name, type: "wreck", at: SPOTS.label[size] });
  }
  try {
    await page.goto("/");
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
    // A click on the map would hit the pin above it, so the pin is chosen through the list.
    await openPanel(page);
    await page.locator(".pins-panel").getByRole("button", { name: chosenName }).click();
    await expect(chosen).toHaveAttribute("data-selected", "true");
    // The map moves to the chosen pin: the centre is read again on each try.
    await expect
      .poll(() =>
        chosen.evaluate((marker) => {
          const box = marker.querySelector(".pin-marker-dot")?.getBoundingClientRect();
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
  const diver = await openAsDiver(browser, testInfo, "b");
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
    await page.mouse.click(bare.x, bare.y);
    const tapMarker = page.locator(".tap-marker");
    await expect(tapMarker).toHaveCount(1);

    await marker.click();
    await expect(marker).toHaveAttribute("data-selected", "true");
    await expect(marker.getByText(name)).toBeVisible();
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
