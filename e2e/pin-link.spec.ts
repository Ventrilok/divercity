import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { CLOSE_SHEET, SHARE_BUTTON, showWholeSheet } from "./panel";
import { SPOTS, STATUS_B } from "./spots";
import { expectSupabaseRunning } from "./supabase";

const NO_SUCH_PIN = "00000000-0000-4000-8000-000000000000";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("opens the pin a link names, for a visitor", async ({ browser, page, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Lien ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "e");
  try {
    const id = await testPins.create(diver.token, { name, type: "wreck", at: SPOTS.link[size] });
    await page.goto(`/?pin=${id}`);
    await expect(page.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(
      page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` }),
    ).toBeInViewport();
  } finally {
    await diver.close();
  }
});

test("says when a linked pin no longer exists", async ({ page }) => {
  await page.goto(`/?pin=${NO_SUCH_PIN}`);
  await expect(page.getByRole("alert").filter({ hasText: fr.links.missing })).toBeVisible();
});

test("shares the link of a pin", async ({ browser, context, page, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Partage ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "e");
  try {
    const id = await testPins.create(diver.token, { name, type: "wreck", at: SPOTS.link[size] });
    const link = `${String(testInfo.project.use.baseURL)}/map?pin=${id}`;
    if (size === "desktop") {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.addInitScript(() => {
        Reflect.deleteProperty(Navigator.prototype, "share");
      });
    } else {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "share", {
          configurable: true,
          value: (data: unknown) => {
            Reflect.set(window, "shared", data);
            return Promise.resolve();
          },
        });
      });
    }
    await page.goto(`/?pin=${id}`);
    await showWholeSheet(page, name);
    const button = page.getByRole("button", { name: SHARE_BUTTON });
    await expect(button).toBeVisible();
    expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await button.click();
    if (size === "desktop") {
      await expect(page.locator(".pin-sheet").getByText(fr.share.copied)).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
    } else {
      await expect
        .poll(() => page.evaluate(() => Reflect.get(window, "shared")))
        .toEqual({
          title: name,
          url: link,
        });
    }
  } finally {
    await diver.close();
  }
});

test("names the open pin in the address", async ({ browser, page, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Adresse ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "e");
  try {
    const id = await testPins.create(diver.token, { name, type: "wreck", at: SPOTS.link[size] });
    await page.goto(`/?pin=${id}`);
    await expect(page.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`\\?lat=.+&pin=${id}$`));
    await page.getByRole("button", CLOSE_SHEET).click();
    await expect(page).not.toHaveURL(/pin=/);
  } finally {
    await diver.close();
  }
});

test("does not bring a pin's share status back after another pin", async ({
  browser,
  context,
  page,
  testPins,
}, testInfo) => {
  test.skip(sizeOf(testInfo) !== "desktop", "The copy confirmation is the desktop path");
  const stamp = Date.now();
  const [nameA, nameB] = [`Statut A ${stamp}`, `Statut B ${stamp}`];
  const diver = await openAsDiver(browser, testInfo, "e");
  try {
    const idA = await testPins.create(diver.token, {
      name: nameA,
      type: "wreck",
      at: SPOTS.link.desktop,
    });
    await testPins.create(diver.token, { name: nameB, type: "wreck", at: STATUS_B });
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.addInitScript(() => {
      Reflect.deleteProperty(Navigator.prototype, "share");
    });
    await page.goto(`/?pin=${idA}`);
    await showWholeSheet(page, nameA);
    await page.getByRole("button", { name: SHARE_BUTTON }).click();
    await expect(page.locator(".pin-sheet").getByText(fr.share.copied)).toBeVisible();

    const marker = (name: string) =>
      page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
    // With the keyboard: the panel may have opened over it. The map then slides to show it.
    await marker(nameB).press("Enter");
    await expect(page.getByRole("heading", { level: 3, name: nameB })).toBeVisible();
    await marker(nameA).click();
    await expect(page.getByRole("heading", { level: 3, name: nameA })).toBeVisible();
    await expect(page.locator(".pin-sheet").getByText(fr.share.copied)).toBeHidden();
  } finally {
    await diver.close();
  }
});
