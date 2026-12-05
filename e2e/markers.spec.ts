import { expect, test } from "@playwright/test";
import { openAsDiver, sizeOf } from "./divers";
import { createPinAs, removePinAs } from "./pins-api";
import { mapBox, screenPosition } from "./pointer";
import { SPOTS, STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("shows each pin where it was placed", async ({ browser, page, request }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Marqueur ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  const id = await createPinAs(request, diver.token, {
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
    await removePinAs(request, diver.token, id);
    await diver.close();
  }
});

test("hides deleted pins", async ({ browser, page, request }, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = Date.now();
  const kept = `Gardée ${size} ${stamp}`;
  const gone = `Supprimée ${size} ${stamp}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  const ids: string[] = [];
  try {
    for (const name of [kept, gone]) {
      ids.push(await createPinAs(request, diver.token, { name, type: "wreck", at: STACK }));
    }
    const [, goneId] = ids;
    if (goneId) await removePinAs(request, diver.token, goneId);
    await page.goto("/");
    const map = page.locator(".map-area");
    await expect(map.getByRole("button", { name: `${kept}, Épave` })).toBeVisible();
    await expect(map.getByRole("button", { name: gone })).toHaveCount(0);
  } finally {
    for (const id of ids) await removePinAs(request, diver.token, id);
    await diver.close();
  }
});

test("selects a pin without reading the depth there", async ({
  browser,
  page,
  request,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Choisie ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  const id = await createPinAs(request, diver.token, {
    name,
    type: "wreck",
    at: SPOTS.marker[size],
  });
  try {
    await page.goto("/");
    const marker = page.locator(".map-area").getByRole("button", { name: `${name}, Épave` });
    await marker.click();
    await expect(marker).toHaveAttribute("data-selected", "true");
    await expect(marker.getByText(name)).toBeVisible();
    await expect(page.locator(".tap-marker")).toHaveCount(0);
  } finally {
    await removePinAs(request, diver.token, id);
    await diver.close();
  }
});
