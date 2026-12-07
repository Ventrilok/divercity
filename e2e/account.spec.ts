import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { expectInBannerAtEverySize } from "./layout";
import { newDiver, readDiver, sizeOf } from "./divers";
import { signIn, signUp } from "./session";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

async function openAccount(page: Page) {
  await page.locator(".account-button").click();
  await expect(page).toHaveURL(/\/profil$/);
  await expect(page.getByRole("heading", { name: fr.account.title })).toBeFocused();
  return page.getByRole("main");
}

async function rename(page: Page, name: string) {
  const profile = await openAccount(page);
  await profile.getByLabel("Pseudonyme").fill(name);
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
  // The header shows the new pseudonym at once.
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
  const field = profile.getByLabel("Pseudonyme");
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

test("opens the profile from its address, the pseudonym in its field", async ({
  page,
}, testInfo) => {
  const diver = await readDiver(sizeOf(testInfo), "a");
  await signIn(page, diver);
  await page.goto("/profil");
  await expect(page.getByRole("heading", { name: fr.account.title })).toBeFocused();
  await expect(page.getByLabel("Pseudonyme")).toHaveValue(diver.displayName);
});

test("signs the diver out", async ({ page }, testInfo) => {
  await signIn(page, await readDiver(sizeOf(testInfo), "a"));
  const profile = await openAccount(page);
  await profile.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible();
  await expect(page).toHaveURL(/\/boudry-plage$/);
  await page.reload();
  await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible();
});
