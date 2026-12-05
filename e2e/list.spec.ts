import { expect, test } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { openPanel } from "./panel";
import { createPinAs, removePinAs } from "./pins-api";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("lists a pin of the site in the panel", async ({ browser, page, request }, testInfo) => {
  const name = `Liste ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  const id = await createPinAs(request, diver.token, { name, type: "wreck", at: STACK });
  try {
    await page.goto("/");
    await openPanel(page);
    const item = page.locator(".pins-panel").getByRole("button", { name });
    await expect(item).toBeVisible();
    await expect(item).toContainText(fr.pinTypes.wreck);
  } finally {
    await removePinAs(request, diver.token, id);
    await diver.close();
  }
});

test("offers to retry when the pins cannot be loaded", async ({
  browser,
  page,
  request,
}, testInfo) => {
  const name = `Reprise ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  const id = await createPinAs(request, diver.token, { name, type: "wreck", at: STACK });
  const pinsRequests = /\/rest\/v1\/pins\?/;
  try {
    await page.route(pinsRequests, (route) => route.abort());
    await page.goto("/");
    await openPanel(page);
    const panel = page.locator(".pins-panel");
    const retry = panel.getByRole("button", { name: fr.pins.retry });
    // The Supabase client retries a failed read a few times with growing pauses before it gives up.
    await expect(panel.getByText(fr.pins.loadFailed)).toBeVisible({ timeout: 20_000 });
    await expect(retry).toBeVisible();

    await page.unroute(pinsRequests);
    await retry.click();
    await expect(panel.getByRole("button", { name })).toBeVisible();
    await expect(panel.getByText(fr.pins.loadFailed)).toHaveCount(0);
  } finally {
    await removePinAs(request, diver.token, id);
    await diver.close();
  }
});
