import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { expectInBannerAtEverySize } from "./layout";
import { newDiver, readDiver, sizeOf, type Diver } from "./divers";
import { signIn, signUp } from "./session";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

async function openAccount(page: Page) {
  await page.locator(".account-button").click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByRole("heading", { name: fr.account.title })).toBeFocused();
  return page.getByRole("main");
}

// A row of the profile opens in place on what changes it.
async function openProfileRow(page: Page, label: string) {
  await page.getByRole("main").getByRole("button", { name: label, expanded: false }).click();
}

async function rename(page: Page, name: string) {
  const profile = await openAccount(page);
  await openProfileRow(page, fr.account.displayName);
  await profile.getByLabel(fr.account.editDisplayName).fill(name);
  await profile.getByRole("button", { name: "Enregistrer" }).click();
  return profile;
}

test("changes the pseudonym and keeps it after a reload", async ({ page }, testInfo) => {
  const stamp = Date.now();
  await signUp(page, newDiver(`rename-${testInfo.project.name}`));
  // The longest allowed pseudonym, in wide letters, to measure the worst case.
  // The project's initial keeps parallel projects from picking the same pseudonym.
  const name = `${"W".repeat(16)}${testInfo.project.name.slice(0, 1)}${stamp}`;
  const profile = await rename(page, `  ${name}  `);
  await expect(profile.getByText("Pseudonyme enregistré.")).toBeVisible();
  // The row closes on the new pseudonym, and the header shows it at once.
  const row = profile.getByRole("button", { name: fr.account.displayName, expanded: false });
  await expect(row).toContainText(name);
  await expect(page.locator(".account-button")).toHaveText(name);

  await page.reload();
  const account = page.locator(".account-button");
  await expect(account).toHaveText(name);
  await expect(account).toHaveAttribute("title", name);
  await expectInBannerAtEverySize(page, account);
});

test("refuses a pseudonym already taken, whatever the case", async ({ page }, testInfo) => {
  const taken = (await readDiver(sizeOf(testInfo), "b")).displayName;
  await signUp(page, newDiver(`first-${testInfo.project.name}`));
  const profile = await rename(page, taken.toUpperCase());
  const field = profile.getByLabel(fr.account.editDisplayName);
  await expect(profile.getByText("Ce pseudonyme est déjà pris.")).toBeVisible();
  // The message describes the field, which is marked invalid while it shows.
  await expect(field).toHaveAccessibleDescription(/Ce pseudonyme est déjà pris\./);
  await expect(field).toHaveAttribute("aria-invalid", "true");
  const messageBox = await profile.getByText("Ce pseudonyme est déjà pris.").boundingBox();
  const saveBox = await profile.getByRole("button", { name: "Enregistrer" }).boundingBox();
  if (!messageBox || !saveBox) throw new Error("The message or the save button is not displayed");
  expect(messageBox.y + messageBox.height).toBeLessThanOrEqual(saveBox.y);
  await field.fill("x");
  await profile.getByRole("button", { name: "Enregistrer" }).click();
  await expect(profile.getByText(fr.account.invalid)).toBeVisible();
  await expect(field).toHaveAccessibleDescription(/Entre 2 et 30 caractères, sans espace/);
});

test("names the account button while the pseudonym is unknown", async ({ page }, testInfo) => {
  const diver = await readDiver(sizeOf(testInfo), "a");
  await signIn(page, diver);
  const account = page.locator(".account-button");
  const isProfileRead = (url: URL) => url.pathname.endsWith("/rest/v1/profiles");

  // While the pseudonym loads.
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(isProfileRead, async (route) => {
    await held;
    await route.continue();
  });
  await page.reload();
  await expect(account).toHaveText("Mon compte");
  release();
  await expect(account).toHaveText(diver.displayName);

  // When it cannot be read.
  await page.unroute(isProfileRead);
  await page.route(isProfileRead, (route) => route.abort());
  await page.reload();
  await expect(account).toHaveText("Mon compte");
});

test("never shows « Se connecter » to a signed-in diver while the page loads", async ({
  page,
}, testInfo) => {
  const diver = await readDiver(sizeOf(testInfo), "a");
  await signIn(page, diver);
  await page.addInitScript(() => {
    new MutationObserver(() => {
      const seen = [...document.querySelectorAll("button")].some(
        (button) => button.textContent === "Se connecter",
      );
      if (seen) document.documentElement.setAttribute("data-saw-sign-in", "true");
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });
  await page.reload();
  await expect(page.locator(".account-button")).toHaveText(diver.displayName);
  await expect(page.locator("html")).not.toHaveAttribute("data-saw-sign-in", "true");
});

test("opens the profile from its address, the pseudonym in its row and its field", async ({
  page,
}, testInfo) => {
  const diver = await readDiver(sizeOf(testInfo), "a");
  await signIn(page, diver);
  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: fr.account.title })).toBeFocused();
  // The header says whose account it is.
  const header = page.getByRole("main").locator(".profile-identity");
  await expect(header.getByText(diver.displayName, { exact: true })).toBeVisible();
  await expect(header.getByText(diver.email)).toBeVisible();
  const row = page.getByRole("button", { name: fr.account.displayName, expanded: false });
  await expect(row).toContainText(diver.displayName);
  await openProfileRow(page, fr.account.displayName);
  await expect(page.getByLabel(fr.account.editDisplayName)).toHaveValue(diver.displayName);
});

test("opens one row at a time and drops what was typed in the one it closes", async ({
  page,
}, testInfo) => {
  const diver = await readDiver(sizeOf(testInfo), "a");
  await signIn(page, diver);
  const profile = await openAccount(page);
  const field = profile.getByLabel(fr.account.editDisplayName);
  await openProfileRow(page, fr.account.displayName);
  await field.fill("not-saved");
  await openProfileRow(page, fr.auth.password);
  await expect(field).toBeHidden();
  await expect(profile.getByLabel(fr.account.currentPassword)).toBeVisible();
  await expect(profile.getByRole("button", { expanded: true })).toHaveCount(1);

  await openProfileRow(page, fr.account.displayName);
  await expect(field).toHaveValue(diver.displayName);
  await expect(profile.getByLabel(fr.account.currentPassword)).toBeHidden();
  // « Annuler » closes the row and gives the focus back to it.
  await field.fill("not-saved");
  await profile.getByRole("button", { name: fr.editor.cancel }).click();
  const row = profile.getByRole("button", { name: fr.account.displayName, expanded: false });
  await expect(row).toBeFocused();
  await expect(row).toContainText(diver.displayName);
});

test("shows the typed password with the eye button, and hides it again", async ({
  page,
}, testInfo) => {
  await signIn(page, await readDiver(sizeOf(testInfo), "a"));
  const profile = await openAccount(page);
  await openProfileRow(page, fr.auth.password);
  const field = profile.getByLabel(fr.account.currentPassword);
  await field.fill("secret-words");
  await expect(field).toHaveAttribute("type", "password");
  const eye = profile.getByRole("button", { name: fr.account.showPassword }).first();
  await eye.click();
  await expect(eye).toHaveAttribute("aria-pressed", "true");
  await expect(field).toHaveAttribute("type", "text");
  await expect(field).toHaveValue("secret-words");
  await eye.click();
  await expect(eye).toHaveAttribute("aria-pressed", "false");
  await expect(field).toHaveAttribute("type", "password");
});

test("signs the diver out", async ({ page }, testInfo) => {
  await signIn(page, await readDiver(sizeOf(testInfo), "a"));
  const profile = await openAccount(page);
  await profile.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible();
  await expect(page).toHaveURL(/\/map$/);
  await page.reload();
  await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible();
});

async function changePassword(page: Page, current: string, next: string, again = next) {
  const profile = await openAccount(page);
  await openProfileRow(page, fr.auth.password);
  await profile.getByLabel(fr.account.currentPassword).fill(current);
  await profile.getByLabel(fr.account.newPassword, { exact: true }).fill(next);
  await profile.getByLabel(fr.account.newPasswordAgain).fill(again);
  await profile.getByRole("button", { name: fr.account.changePassword }).click();
  return profile;
}

// Counts the password changes sent to the server, to prove a refusal made none.
function countPasswordCalls(page: Page) {
  const calls = { count: 0 };
  page.on("request", (request) => {
    const isUserUpdate = request.url().endsWith("/auth/v1/user") && request.method() === "PUT";
    if (isUserUpdate && (request.postData() ?? "").includes('"password"')) calls.count += 1;
  });
  return calls;
}

test("changes the password with the current one", async ({ page }, testInfo) => {
  const diver = newDiver(`password-${testInfo.project.name}`);
  await signUp(page, diver);
  const changed: Diver = { ...diver, password: `${diver.password}-new` };
  const profile = await changePassword(page, diver.password, changed.password);
  await expect(profile.getByText(fr.account.passwordSaved)).toBeVisible();
  await expect(profile.getByLabel(fr.account.currentPassword)).toHaveValue("");

  await profile.getByRole("button", { name: fr.account.signOut }).click();
  await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible();
  await signIn(page, changed);
});

test("refuses a wrong current password", async ({ page }, testInfo) => {
  await signIn(page, await readDiver(sizeOf(testInfo), "a"));
  const profile = await changePassword(page, "not-the-password", "another-password-1");
  await expect(profile.getByRole("alert")).toHaveText(fr.account.wrongPassword);
  await expect(profile.getByLabel(fr.account.currentPassword)).toHaveAttribute(
    "aria-invalid",
    "true",
  );
});

test("refuses two new passwords that differ, before asking the server", async ({
  page,
}, testInfo) => {
  const diver = await readDiver(sizeOf(testInfo), "a");
  await signIn(page, diver);
  const calls = countPasswordCalls(page);
  const profile = await changePassword(page, diver.password, "another-password-1", "another-2");
  await expect(profile.getByText(fr.signUp.passwordMismatch)).toBeVisible();
  await expect(profile.getByRole("alert")).toBeHidden();
  expect(calls.count).toBe(0);
});

test("refuses a new password shorter than 8 characters", async ({ page }, testInfo) => {
  const diver = await readDiver(sizeOf(testInfo), "a");
  await signIn(page, diver);
  const calls = countPasswordCalls(page);
  const profile = await changePassword(page, diver.password, "1234567");
  const field = profile.getByLabel(fr.account.newPassword, { exact: true });
  expect(await field.evaluate((input: HTMLInputElement) => input.validity.tooShort)).toBe(true);
  await expect(profile.getByText(fr.account.passwordSaved)).toBeHidden();
  expect(calls.count).toBe(0);
});
