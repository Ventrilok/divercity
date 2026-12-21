import { fr } from "../src/i18n/fr";
import { diverStateFile, newDiver, readDiver, readDiverSession, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { expectSignedInAs, openProfile } from "./menu";
import { showWholeSheet } from "./panel";
import { createPinAs } from "./pins-api";
import { fillSignIn, sessionTokenOf, signIn, signUp } from "./session";
import { STACK, TEST_SITE } from "./spots";
import { expectSupabaseRunning, supabaseEnv } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("keeps the account when « Garder mon compte » is pressed", async ({ page }, testInfo) => {
  const diver = await readDiver(sizeOf(testInfo), "a");
  await signIn(page, diver);
  await openProfile(page);
  const profile = page.getByRole("main");
  await profile.getByRole("button", { name: fr.account.deleteAccount }).click();
  await expect(profile.getByText(fr.account.deleteTitle)).toBeVisible();
  const keep = profile.getByRole("button", { name: fr.account.deleteKeep });
  await expect(keep).toBeFocused();
  // The way back on the left, the deletion on the right, on a small phone too.
  const remove = profile.getByRole("button", { name: fr.account.deleteConfirm });
  for (const size of [page.viewportSize(), { width: 320, height: 568 }]) {
    if (size) await page.setViewportSize(size);
    const [left, right] = [await keep.boundingBox(), await remove.boundingBox()];
    if (!left || !right) throw new Error("The answers are not displayed");
    expect(left.x + left.width).toBeLessThanOrEqual(right.x);
    expect(left.y).toBeCloseTo(right.y, 0);
  }

  await keep.click();
  await expect(profile.getByText(fr.account.deleteTitle)).toBeHidden();
  await expect(profile.getByRole("button", { name: fr.account.deleteAccount })).toBeFocused();
  await expectSignedInAs(page, diver.displayName);
});

test("deletes the account and keeps its pins under a divers- name", async ({
  page,
  request,
  testSites,
  testPins,
}, testInfo) => {
  const project = testInfo.project.name;
  const diver = newDiver(`bye-${project}`);
  await signUp(page, diver);
  const token = await sessionTokenOf(page);
  const name = `e2e bye ${project} ${Date.now()}`;
  const cleaner = await readDiverSession(diverStateFile(sizeOf(testInfo), "b"));
  if (!cleaner) throw new Error("No session for diver b: run the setup project");
  const siteId = await testSites.create(cleaner.token, {
    name: `Adieu ${sizeOf(testInfo)} ${Date.now()}`,
    at: TEST_SITE,
  });
  const id = await createPinAs(request, token, { name, type: "landmark", at: STACK, siteId });
  testPins.track(cleaner.token, id);

  await openProfile(page);
  const profile = page.getByRole("main");
  await profile.getByRole("button", { name: fr.account.deleteAccount }).click();
  await profile.getByRole("button", { name: fr.account.deleteConfirm }).click();
  await expect(page.getByRole("link", { name: fr.auth.signIn })).toBeVisible();
  await expect(page).toHaveURL(/\/map$/);

  await page.goto(`/?pin=${id}`);
  await showWholeSheet(page, name);
  await expect(page.getByText(/par divers-\d+$/)).toBeVisible();

  // The token outlives its account, but acts for nobody.
  const { url, publishableKey } = supabaseEnv();
  const refused = await request.post(`${url}/rest/v1/pins`, {
    headers: { apikey: publishableKey, Authorization: `Bearer ${token}` },
    data: { site_id: siteId, name: "e2e leftover token", type: "landmark" },
  });
  expect(refused.status()).toBe(403);

  await fillSignIn(page, diver);
  await expect(page.getByRole("alert")).toHaveText(fr.auth.wrongCredentials);
});

test("keeps the window and says so when the deletion fails", async ({ page }, testInfo) => {
  const diver = await readDiver(sizeOf(testInfo), "a");
  await signIn(page, diver);
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/rest/v1/rpc/delete_my_account", async (route) => {
    await held;
    await route.fulfill({ status: 500, contentType: "application/json", body: "{}" });
  });
  await openProfile(page);
  const profile = page.getByRole("main");
  await profile.getByRole("button", { name: fr.account.deleteAccount }).click();
  await profile.getByRole("button", { name: fr.account.deleteConfirm }).click();
  // While it runs, the safe answer is off too: the deletion cannot be both asked and given up.
  await expect(profile.getByRole("button", { name: fr.account.deleteKeep })).toBeDisabled();

  release();
  const message = profile.getByText(fr.account.deleteFailed);
  await expect(message).toBeVisible();
  const keep = await profile.getByRole("button", { name: fr.account.deleteKeep }).boundingBox();
  const shown = await message.boundingBox();
  if (!keep || !shown) throw new Error("The message or the button is not displayed");
  expect(shown.y).toBeGreaterThanOrEqual(keep.y + keep.height);
  await expectSignedInAs(page, diver.displayName);
});
