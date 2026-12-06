import { expect, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { tokenOf, type Diver } from "./divers";
import { emailLinkFor } from "./mailpit";

// Opens the sign-in window, fills the address and the password, waits for the captcha and submits.
export async function fillSignIn(page: Page, diver: Diver): Promise<void> {
  await page.goto("/");
  await page.getByRole("button", { name: fr.auth.signIn }).click();
  await page.getByLabel(fr.auth.email).fill(diver.email);
  await page.getByLabel(fr.auth.password, { exact: true }).fill(diver.password);
  const send = page.getByRole("dialog").getByRole("button", { name: fr.auth.submit });
  await expect(send).toBeEnabled({ timeout: 20_000 });
  await send.click();
}

export async function signIn(page: Page, diver: Diver): Promise<void> {
  await fillSignIn(page, diver);
  await expect(page.locator(".account-button")).toHaveText(diver.displayName);
}

// Opens the sign-up screen, fills it, waits for the captcha and presses « Créer le compte ».
export async function submitSignUp(page: Page, diver: Diver): Promise<void> {
  await page.goto("/");
  await page.getByRole("button", { name: fr.auth.signIn }).click();
  await page.getByRole("button", { name: fr.auth.createAccount }).click();
  await page.getByLabel(fr.signUp.displayName).fill(diver.displayName);
  await page.getByLabel(fr.signUp.email).fill(diver.email);
  await page.getByLabel(fr.signUp.password).fill(diver.password);
  const send = page.getByRole("button", { name: fr.signUp.submit });
  await expect(send).toBeEnabled({ timeout: 20_000 });
  await send.click();
}

export async function fillSignUp(page: Page, diver: Diver): Promise<void> {
  await submitSignUp(page, diver);
  await expect(page.getByText(fr.signUp.sent(diver.email))).toBeVisible();
}

// Signs up, then opens the confirmation link: the diver ends up signed in under the chosen pseudonym.
export async function signUp(page: Page, diver: Diver): Promise<void> {
  await fillSignUp(page, diver);
  await page.goto(await emailLinkFor(diver.email));
  await expect(page.locator(".account-button")).toHaveText(diver.displayName);
}

// A page opened as a prepared diver is ready to be pressed once the account shows and the map has stopped loading.
export async function expectReadyAsDiver(page: Page): Promise<void> {
  await expect(page.locator(".account-button")).toHaveText(/^[abc]-(phone|tablet|desktop)-\d+$/);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await page.waitForLoadState("networkidle");
}

// The access token the page's supabase-js client keeps in localStorage.
export async function sessionTokenOf(page: Page): Promise<string> {
  const stored = await page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => name.endsWith("-auth-token"));
    return key ? localStorage.getItem(key) : null;
  });
  const token = stored ? tokenOf(stored) : null;
  if (!token) throw new Error("The page holds no session token");
  return token;
}
