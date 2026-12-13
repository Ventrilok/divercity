import { expect, test } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { diverStateFile, newDiver, readDiverSession, sizeOf } from "./divers";
import { pseudonymOf } from "./pins-api";
import { enterCode, fillSignUp, signUp, submitSignUp } from "./session";
import { expectSupabaseRunning, supabaseEnv } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("creates an account with its pseudonym, active once the e-mailed code is typed", async ({
  page,
}, testInfo) => {
  const diver = newDiver(`up-${testInfo.project.name}`);
  await submitSignUp(page, diver, { path: "/inscription?retour=%2Fboudry-plage" });
  await expect(page.getByRole("heading", { name: fr.code.title })).toBeFocused();
  await expect(page.locator(".account-button")).toHaveText(fr.auth.signIn);

  await enterCode(page, diver.email);
  await expect(
    page.getByRole("heading", { name: fr.welcome.title(diver.displayName) }),
  ).toBeFocused();
  await expect(page.locator(".account-button")).toHaveText(diver.displayName);
  await page.getByRole("button", { name: fr.welcome.explore }).click();
  await expect(page).toHaveURL(/\/boudry-plage/);
});

test("refuses a wrong code and goes back to the filled form to change the address", async ({
  page,
}, testInfo) => {
  const diver = newDiver(`code-${testInfo.project.name}`);
  await fillSignUp(page, diver);
  await page.getByLabel(fr.code.label).fill("000000");
  await page.getByRole("button", { name: fr.code.submit }).click();
  await expect(page.getByRole("alert")).toHaveText(fr.code.wrong);
  await expect(page.getByLabel(fr.code.label)).toHaveAttribute("aria-invalid", "true");

  await page.getByRole("button", { name: fr.signUp.changeEmail }).click();
  await expect(page.getByRole("heading", { name: fr.signUp.title })).toBeFocused();
  await expect(page.getByLabel(fr.signUp.displayName)).toHaveValue(diver.displayName);
});

test("refuses a pseudonym already taken, whatever its capitals, before sending anything", async ({
  page,
  request,
}, testInfo) => {
  const session = await readDiverSession(diverStateFile(sizeOf(testInfo), "b"));
  if (!session) throw new Error("No session for diver b: run the setup project");
  const taken = await pseudonymOf(request, session.token);
  const signUpRequests: string[] = [];
  page.on("request", (sent) => {
    if (sent.url().includes("/auth/v1/signup")) signUpRequests.push(sent.url());
  });

  const diver = { ...newDiver(`taken-${testInfo.project.name}`), displayName: taken.toUpperCase() };
  await submitSignUp(page, diver);
  await expect(page.getByText(fr.account.taken)).toBeVisible();
  const field = page.getByLabel(fr.signUp.displayName);
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription(new RegExp(fr.account.taken));
  // The message sits right under the pseudonym field, above the e-mail field.
  const message = await page.getByText(fr.account.taken).boundingBox();
  const email = await page.getByLabel(fr.signUp.email).boundingBox();
  if (!message || !email) throw new Error("The message or the e-mail field is not displayed");
  expect(message.y).toBeLessThan(email.y);
  expect(signUpRequests).toHaveLength(0);
});

test("refuses an address that already has an account and offers sign-in or a new password", async ({
  page,
  browser,
  request,
}, testInfo) => {
  const first = newDiver(`dup-${testInfo.project.name}`);
  await signUp(page, first);

  const context = await browser.newContext(testInfo.project.use);
  const other = await context.newPage();
  const second = { ...first, displayName: newDiver(`dup2-${testInfo.project.name}`).displayName };
  await submitSignUp(other, second);
  const message = other.getByRole("alert");
  await expect(message).toContainText(fr.signUp.exists);
  // The message sits under the address field, which takes focus.
  const email = other.getByLabel(fr.signUp.email);
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription(new RegExp(fr.signUp.exists));
  await expect(message.getByRole("link", { name: fr.signUp.signIn })).toHaveAttribute(
    "href",
    /^\/connexion/,
  );
  await expect(message.getByRole("link", { name: fr.auth.forgot })).toHaveAttribute(
    "href",
    /^\/mot-de-passe-oublie/,
  );
  await context.close();

  const { url, publishableKey } = supabaseEnv();
  const response = await request.get(
    `${url}/rest/v1/profiles?display_name=eq.${encodeURIComponent(second.displayName)}&select=id`,
    { headers: { apikey: publishableKey } },
  );
  expect(await response.json()).toEqual([]);
});

test("refuses two different passwords before sending anything", async ({ page }, testInfo) => {
  const signUpRequests: string[] = [];
  page.on("request", (sent) => {
    if (sent.url().includes("/auth/v1/signup")) signUpRequests.push(sent.url());
  });

  await submitSignUp(page, newDiver(`mismatch-${testInfo.project.name}`), {
    passwordAgain: "another-password",
  });
  const field = page.getByLabel(fr.signUp.passwordAgain);
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription(fr.signUp.passwordMismatch);
  expect(signUpRequests).toHaveLength(0);
});

test("moves focus to the title of the page it switches to", async ({ page }) => {
  await page.goto("/connexion");
  await page.getByRole("link", { name: fr.auth.createAccount }).click();
  await expect(page).toHaveURL(/\/inscription$/);
  await expect(page.getByRole("heading", { name: fr.signUp.title })).toBeFocused();
  await page.getByRole("main").getByRole("link", { name: fr.signUp.signIn }).click();
  await expect(page).toHaveURL(/\/connexion$/);
  await expect(page.getByRole("heading", { name: fr.auth.title })).toBeFocused();
});
