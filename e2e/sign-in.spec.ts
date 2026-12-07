import { expect, test } from "@playwright/test";
import { expectInBanner, expectInBannerAtEverySize } from "./layout";
import { fr } from "../src/i18n/fr";
import { newDiver, readDiver, sizeOf, TEST_PASSWORD } from "./divers";
import { emailLinkFor } from "./mailpit";
import { fillSignIn, fillSignUp, signIn } from "./session";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("signs a diver in with the address and the password", async ({ page }, testInfo) => {
  await signIn(page, await readDiver(sizeOf(testInfo), "a"));
  await expectInBannerAtEverySize(page, page.locator(".account-button"));
});

test("gives the same message for an unknown address and a wrong password", async ({
  page,
}, testInfo) => {
  const diver = await readDiver(sizeOf(testInfo), "a");
  // An address that signed up but never opened its link must not stand out either.
  const unconfirmed = newDiver(`unc-${testInfo.project.name}`);
  await fillSignUp(page, unconfirmed);
  const stranger = {
    ...diver,
    email: `nobody-${Date.now()}@example.test`,
    password: TEST_PASSWORD,
  };
  const wrong = "wrong-password-123";
  for (const attempt of [
    { ...diver, password: wrong },
    stranger,
    { ...unconfirmed, password: wrong },
  ]) {
    await fillSignIn(page, attempt);
    await expect(page.getByRole("alert")).toHaveText(fr.auth.wrongCredentials);
    await expect(page.locator(".account-button")).toHaveText(fr.auth.signIn);
  }
});

test("sends a new confirmation link to an address not yet confirmed", async ({
  page,
}, testInfo) => {
  const diver = newDiver(`conf-${testInfo.project.name}`);
  await fillSignUp(page, diver);
  await fillSignIn(page, diver);
  await expect(page.getByRole("alert")).toHaveText(fr.auth.notConfirmed);
  const resend = page.getByRole("button", { name: fr.auth.resend });
  await expect(resend).toBeEnabled({ timeout: 20_000 });
  await resend.click();
  await expect(page.locator("dialog [role=status]")).toHaveText(fr.auth.resent(diver.email));

  await page.goto(await emailLinkFor(diver.email));
  await expect(page.locator(".account-button")).toHaveText(diver.displayName);
});

test("keeps the sign-in button inside the header and the screen", async ({ page }) => {
  for (const width of [null, 360]) {
    if (width) await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expectInBanner(page, page.getByRole("button", { name: "Se connecter" }));
  }
});

test("keeps the sign-in window 16 px from the edges of a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Se connecter" }).click();
  const box = await page.getByRole("dialog", { name: "Connexion" }).boundingBox();
  if (!box) throw new Error("The sign-in window is not displayed");
  expect(box.x).toBeGreaterThanOrEqual(16);
  expect(box.x + box.width).toBeLessThanOrEqual(344);
});

test("explains an expired link", async ({ page }) => {
  await page.goto(
    "/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
  );
  const dialog = page.getByRole("dialog", { name: "Connexion" });
  await expect(dialog).toContainText(fr.auth.linkExpired);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  expect(page.url()).not.toContain("#error");
});
