import { expect, test } from "@playwright/test";
import { expectInside } from "./layout";
import { fr } from "../src/i18n/fr";
import { newDiver, openAsDiver, readDiver, sizeOf, TEST_PASSWORD } from "./divers";
import { emailCountTo } from "./mailpit";
import { expectProfileFitsAtEverySize, expectSignedInAs } from "./menu";
import { enterCode, fillSignIn, fillSignUp, signIn } from "./session";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("signs a diver in with the address and the password", async ({ page }, testInfo) => {
  await signIn(page, await readDiver(sizeOf(testInfo), "a"));
  await expectProfileFitsAtEverySize(page);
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

test("sends a code to an address not yet confirmed and welcomes the diver once it is typed", async ({
  page,
}, testInfo) => {
  const diver = newDiver(`conf-${testInfo.project.name}`);
  await fillSignUp(page, diver);
  await fillSignIn(page, diver);
  await expect(page.getByRole("alert")).toHaveText(fr.auth.notConfirmed);
  const resend = page.getByRole("button", { name: fr.auth.resend });
  await expect(resend).toBeEnabled({ timeout: 20_000 });
  const sent = await emailCountTo(diver.email);
  await resend.click();
  await expect(page.getByRole("heading", { name: fr.code.title })).toBeFocused();
  await expect.poll(() => emailCountTo(diver.email)).toBe(sent + 1);

  await enterCode(page, diver.email);
  await expect(
    page.getByRole("heading", { name: fr.welcome.title(diver.displayName) }),
  ).toBeVisible();
  await page.getByRole("button", { name: fr.welcome.explore }).click();
  await expectSignedInAs(page, diver.displayName);
});

test("keeps the sign-in button inside the header and the screen", async ({ page }) => {
  for (const width of [null, 360]) {
    if (width) await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const signInLink = page.getByRole("link", { name: fr.auth.signIn });
    await expectInside(page, signInLink, page.getByRole("banner"));
  }
});

test("keeps the sign-in form 16 px from the edges of a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/sign-in");
  const box = await page.getByRole("main").locator("form").boundingBox();
  if (!box) throw new Error("The sign-in form is not displayed");
  expect(box.x).toBeGreaterThanOrEqual(16);
  expect(box.x + box.width).toBeLessThanOrEqual(344);
});

test("explains an expired link", async ({ page }) => {
  await page.goto(
    "/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
  );
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole("main")).toContainText(fr.auth.linkExpired);
  await expect(page.getByRole("heading", { name: fr.auth.title })).toBeFocused();
  // The message belongs to the page the link opened: back on sign-in later, it is gone.
  await page.getByRole("link", { name: fr.auth.createAccount }).click();
  await page.getByRole("main").getByRole("link", { name: fr.signUp.signIn }).click();
  await expect(page.getByRole("heading", { name: fr.auth.title })).toBeFocused();
  await expect(page.getByRole("main")).not.toContainText(fr.auth.linkExpired);
});

test("leads a signed-in diver to the map from a crafted way back off the site", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    // « /%09/site » is read by the browser as « //site », another site: the map takes its place.
    await diver.page.goto("/sign-in?return=%2F%09%2Fexample.com");
    await expect(diver.page).toHaveURL(/\/map$/);
    await expect(diver.page.locator(".maplibregl-canvas")).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("leads back to the page « Se connecter » was pressed on", async ({ page }, testInfo) => {
  const diver = await readDiver(sizeOf(testInfo), "a");
  await page.goto("/map/pins");
  await page.getByRole("banner").getByRole("link", { name: fr.auth.signIn }).click();
  await expect(page).toHaveURL(/\/sign-in\?return=%2Fmap%2Fpins$/);
  // The way back goes along to the other account pages.
  await page.getByRole("link", { name: fr.auth.createAccount }).click();
  await page.getByRole("main").getByRole("link", { name: fr.signUp.signIn }).click();
  await expect(page).toHaveURL(/\/sign-in\?return=%2Fmap%2Fpins$/);
  await page.getByLabel(fr.auth.email).fill(diver.email);
  await page.getByLabel(fr.auth.password, { exact: true }).fill(diver.password);
  const send = page.getByRole("main").getByRole("button", { name: fr.auth.submit });
  await expect(send).toBeEnabled({ timeout: 20_000 });
  await send.click();
  await expect(page).toHaveURL(/\/map\/pins$/);
  await expectSignedInAs(page, diver.displayName);
  // Back passes the account pages by: signed in, they lead on to the same page.
  await page.goBack();
  await expect(page).toHaveURL(/\/map\/pins$/);
});

test("warns once and keeps the button off when the robot check cannot load", async ({ page }) => {
  await page.route(/challenges\.cloudflare\.com/, (route) => route.abort());
  await page.goto("/sign-in");
  const main = page.getByRole("main");
  await expect(main.getByRole("alert")).toHaveText(fr.auth.captchaFailed);
  await expect(main.getByRole("button", { name: fr.auth.submit })).toBeDisabled();
  // Each visit mounts a new widget that tries again: its message replaces the last one.
  await page.getByRole("link", { name: fr.auth.createAccount }).click();
  await main.getByRole("link", { name: fr.signUp.signIn }).click();
  await expect(main.getByRole("alert")).toHaveText(fr.auth.captchaFailed);
});
