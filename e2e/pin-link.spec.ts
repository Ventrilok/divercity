import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

const NO_SUCH_PIN = "00000000-0000-4000-8000-000000000000";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("opens the pin a link names, for a visitor", async ({ browser, page, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Lien ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    const id = await testPins.create(diver.token, { name, type: "wreck", at: SPOTS.link[size] });
    await page.goto(`/?pin=${id}`);
    await expect(page.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(
      page.locator(".map-area").getByRole("button", { name: new RegExp(`^${name}`) }),
    ).toBeInViewport();
  } finally {
    await diver.close();
  }
});

test("says when a linked pin no longer exists", async ({ page }) => {
  await page.goto(`/?pin=${NO_SUCH_PIN}`);
  await expect(page.getByRole("alert").filter({ hasText: fr.links.missing })).toBeVisible();
});

test("names the open pin in the address", async ({ browser, page, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Adresse ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    const id = await testPins.create(diver.token, { name, type: "wreck", at: SPOTS.link[size] });
    await page.goto(`/?pin=${id}`);
    await expect(page.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`\\?lat=.+&pin=${id}$`));
    await page.getByRole("button", { name: fr.pins.backToList }).click();
    await expect(page).not.toHaveURL(/pin=/);
  } finally {
    await diver.close();
  }
});
