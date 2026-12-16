import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { STACK_CLOSE_UP } from "./pointer";
import { STACK, TEST_SITE } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("offers to retry when the pins and sites cannot be loaded", async ({
  browser,
  page,
  testSites,
  testPins,
}, testInfo) => {
  const name = `Reprise ${sizeOf(testInfo)} ${Date.now()}`;
  const site = `Site repris ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "c");
  const siteId = await testSites.create(diver.token, { name: site, at: TEST_SITE });
  await testPins.create(diver.token, { name, type: "wreck", at: STACK, siteId });
  const pinsRequests = /\/rest\/v1\/pins\?/;
  const sitesRequests = /\/rest\/v1\/sites\?/;
  try {
    await page.route(pinsRequests, (route) => route.abort());
    await page.route(sitesRequests, (route) => route.abort());
    await page.goto(STACK_CLOSE_UP);
    // The failure shows at the foot of the map, in place of the depth.
    const map = page.locator(".map-area");
    const retry = map.getByRole("button", { name: fr.pins.retry });
    // The Supabase client retries a failed read a few times with growing pauses before it gives up.
    await expect(map.getByRole("alert")).toContainText(fr.pins.loadFailed, { timeout: 20_000 });
    await expect(retry).toBeVisible();

    await expect(map.getByRole("button", { name: site, exact: true })).toHaveCount(0);
    await page.unroute(pinsRequests);
    await page.unroute(sitesRequests);
    await retry.click();
    await expect(map.getByRole("button", { name: new RegExp(`^${name}`) })).toBeVisible();
    // The sites are read again too: without them every new pin would start on a new site.
    await expect(map.getByRole("button", { name: site, exact: true })).toBeVisible();
    await expect(map.getByText(fr.pins.loadFailed)).toHaveCount(0);
    await expect(map.getByRole("region", { name: fr.readout.label })).toBeVisible();
  } finally {
    await diver.close();
  }
});
