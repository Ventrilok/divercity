import { expect, type Locator, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { tokenOf, type Diver } from "./divers";
import { emailCodeFor } from "./mailpit";

// Opens the sign-in page, fills the address and the password, waits for the captcha and submits.
export async function fillSignIn(page: Page, diver: Diver): Promise<void> {
  await page.goto("/sign-in");
  await page.getByLabel(fr.auth.email).fill(diver.email);
  await page.getByLabel(fr.auth.password, { exact: true }).fill(diver.password);
  const send = page.getByRole("main").getByRole("button", { name: fr.auth.submit });
  await expect(send).toBeEnabled({ timeout: 20_000 });
  await send.click();
}

export async function signIn(page: Page, diver: Diver): Promise<void> {
  await fillSignIn(page, diver);
  await expect(page.locator(".account-button")).toHaveText(diver.displayName);
}

// On a phone the form scrolls first. Pressed within the same frame, the press would go to the captcha's frame, which
// was there before: two frames let the browser draw the page where it now is.
export async function pressSignUp(send: Locator): Promise<void> {
  await send.scrollIntoViewIfNeeded();
  await send.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await send.click();
}

type SignUpOptions = { passwordAgain?: string; path?: string };

// Opens the sign-up page, fills it, waits for the captcha and presses « Créer le compte ».
export async function submitSignUp(
  page: Page,
  diver: Diver,
  { passwordAgain = diver.password, path = "/sign-up" }: SignUpOptions = {},
): Promise<void> {
  await page.goto(path);
  await page.getByLabel(fr.signUp.displayName).fill(diver.displayName);
  await page.getByLabel(fr.signUp.email).fill(diver.email);
  await page.getByLabel(fr.signUp.password, { exact: true }).fill(diver.password);
  await page.getByLabel(fr.signUp.passwordAgain).fill(passwordAgain);
  const send = page.getByRole("button", { name: fr.signUp.submit });
  await expect(send).toBeEnabled({ timeout: 20_000 });
  await pressSignUp(send);
}

export async function fillSignUp(page: Page, diver: Diver): Promise<void> {
  await submitSignUp(page, diver);
  await expect(page.getByText(fr.code.sent(diver.email))).toBeVisible();
}

// Types the code e-mailed to the address and presses « Valider ».
export async function enterCode(page: Page, email: string): Promise<void> {
  await page.getByLabel(fr.code.label).fill(await emailCodeFor(email));
  await page.getByRole("button", { name: fr.code.submit }).click();
}

// Signs up, types the e-mailed code, and leaves the welcome: the diver ends up signed in under the pseudonym.
export async function signUp(page: Page, diver: Diver): Promise<void> {
  await fillSignUp(page, diver);
  await enterCode(page, diver.email);
  await page.getByRole("button", { name: fr.welcome.explore }).click();
  await expect(page.locator(".account-button")).toHaveText(diver.displayName);
}

// A page opened as a prepared diver is ready to be pressed once the account shows and the map has stopped loading.
export async function expectReadyAsDiver(page: Page): Promise<void> {
  await expect(page.locator(".account-button")).toHaveText(/^[a-e]-(phone|tablet|desktop)-\d+$/);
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
