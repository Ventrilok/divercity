import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { newDiver, readDiver, sizeOf } from "./divers";
import { emailCountTo, emailLinkFor } from "./mailpit";
import { fillSignIn, signIn, signUp } from "./session";
import { expectSupabaseRunning } from "./supabase";

const NEW_PASSWORD = "nouveau-mot-de-passe-2026";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

async function askReset(page: Page, email: string): Promise<void> {
  await page.goto("/");
  await page.getByRole("button", { name: fr.auth.signIn }).click();
  await page.getByRole("button", { name: fr.auth.forgot }).click();
  await page.getByLabel(fr.forgot.email).fill(email);
  const send = page.getByRole("button", { name: fr.forgot.submit });
  await expect(send).toBeEnabled({ timeout: 20_000 });
  await send.click();
  await expect(page.locator("dialog [role=status]")).toHaveText(fr.forgot.sent(email));
}

test("sets a new password from the e-mail link", async ({ page, browser }, testInfo) => {
  const diver = newDiver(`rst-${testInfo.project.name}`);
  await signUp(page, diver);

  const second = await browser.newContext(testInfo.project.use);
  const reset = await second.newPage();
  await askReset(reset, diver.email);
  await reset.goto(await emailLinkFor(diver.email));
  const dialog = reset.getByRole("dialog", { name: fr.newPassword.title });
  await dialog.getByLabel(fr.newPassword.password).fill(NEW_PASSWORD);
  await dialog.getByRole("button", { name: fr.newPassword.save }).click();
  await expect(dialog.getByRole("status")).toHaveText(fr.newPassword.saved);
  await expect(dialog.getByRole("button", { name: fr.newPassword.save })).toBeDisabled();
  await second.close();

  const third = await browser.newContext(testInfo.project.use);
  const again = await third.newPage();
  await signIn(again, { ...diver, password: NEW_PASSWORD });
  await third.close();
  const fourth = await browser.newContext(testInfo.project.use);
  const old = await fourth.newPage();
  await fillSignIn(old, diver);
  await expect(old.getByRole("alert")).toHaveText(fr.auth.wrongCredentials);
  await fourth.close();
});

test("answers the same whether the address has an account or not", async ({ page }, testInfo) => {
  const known = (await readDiver(sizeOf(testInfo), "a")).email;
  const unknown = `nobody-${Date.now()}@example.test`;
  await askReset(page, known);
  await askReset(page, unknown);
  expect(await emailCountTo(unknown)).toBe(0);
});

test("reopens the sign-in window on « Connexion », whatever screen it was closed on", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: fr.auth.signIn }).click();
  await page.getByRole("button", { name: fr.auth.forgot }).click();
  await expect(page.getByRole("heading", { name: fr.forgot.title })).toBeVisible();
  await page.getByRole("button", { name: fr.auth.close }).click();

  await page.getByRole("button", { name: fr.auth.signIn }).click();
  await expect(page.getByRole("heading", { name: fr.auth.title })).toBeVisible();
  await expect(page.getByLabel(fr.auth.email)).toBeFocused();
});
