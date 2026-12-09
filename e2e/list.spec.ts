import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openPanel } from "./panel";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("lists a pin of the site in the panel", async ({ browser, page, testPins }, testInfo) => {
  const name = `Liste ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "c");
  await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  try {
    await page.goto("/");
    await openPanel(page);
    const item = page.locator(".pins-panel").getByRole("button", { name });
    await expect(item).toBeVisible();
    await expect(item).toContainText(fr.pinTypes.wreck);
  } finally {
    await diver.close();
  }
});

test("offers to retry when the pins cannot be loaded", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const name = `Reprise ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "c");
  await testPins.create(diver.token, { name, type: "wreck", at: STACK });
  const pinsRequests = /\/rest\/v1\/pins\?/;
  try {
    await page.route(pinsRequests, (route) => route.abort());
    await page.goto("/");
    // The failure shows at the foot of the map, in place of the depth.
    const map = page.locator(".map-area");
    const retry = map.getByRole("button", { name: fr.pins.retry });
    // The Supabase client retries a failed read a few times with growing pauses before it gives up.
    await expect(map.getByRole("alert")).toContainText(fr.pins.loadFailed, { timeout: 20_000 });
    await expect(retry).toBeVisible();

    await page.unroute(pinsRequests);
    await retry.click();
    await expect(map.getByRole("button", { name: new RegExp(`^${name}`) })).toBeVisible();
    await expect(map.getByText(fr.pins.loadFailed)).toHaveCount(0);
    await expect(map.getByRole("region", { name: fr.readout.label })).toBeVisible();
  } finally {
    await diver.close();
  }
});
