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
  const dialog = page.getByRole("dialog", { name: "Mon compte" });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function rename(page: Page, name: string) {
  const dialog = await openAccount(page);
  await dialog.getByLabel("Pseudonyme").fill(name);
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  return dialog;
}

test("changes the pseudonym and keeps it after a reload", async ({ page }, testInfo) => {
  const stamp = Date.now();
  await signUp(page, newDiver(`rename-${testInfo.project.name}`));
  // The longest allowed pseudonym, in wide letters, to measure the worst case.
  // The project's initial keeps parallel projects from picking the same pseudonym.
  const name = `${"W".repeat(16)}${testInfo.project.name.slice(0, 1)}${stamp}`;
  const dialog = await rename(page, `  ${name}  `);
  await expect(dialog.getByText("Pseudonyme enregistré.")).toBeVisible();
  await dialog.getByRole("button", { name: "Fermer" }).click();

  await page.reload();
  const account = page.locator(".account-button");
  await expect(account).toHaveText(name);
  await expect(account).toHaveAttribute("title", name);
  await expectInBannerAtEverySize(page, account);
});

test("refuses a pseudonym already taken, whatever the case", async ({ page }, testInfo) => {
  const taken = (await readDiver(sizeOf(testInfo), "b")).displayName;
  await signUp(page, newDiver(`first-${testInfo.project.name}`));
  const dialog = await rename(page, taken.toUpperCase());
  const field = dialog.getByLabel("Pseudonyme");
  await expect(dialog.getByText("Ce pseudonyme est déjà pris.")).toBeVisible();
  // The message describes the field, which is marked invalid while it shows.
  await expect(field).toHaveAccessibleDescription(/Ce pseudonyme est déjà pris\./);
  await expect(field).toHaveAttribute("aria-invalid", "true");
  const messageBox = await dialog.getByText("Ce pseudonyme est déjà pris.").boundingBox();
  const saveBox = await dialog.getByRole("button", { name: "Enregistrer" }).boundingBox();
  if (!messageBox || !saveBox) throw new Error("The message or the save button is not displayed");
  expect(messageBox.y + messageBox.height).toBeLessThanOrEqual(saveBox.y);
  await field.fill("x");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog.getByText(fr.account.invalid)).toBeVisible();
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

test("signs the diver out", async ({ page }, testInfo) => {
  await signIn(page, await readDiver(sizeOf(testInfo), "a"));
  const dialog = await openAccount(page);
  await dialog.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();
});
