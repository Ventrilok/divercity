import { expect, test } from "@playwright/test";
import { en } from "../src/i18n/en";
import { fr } from "../src/i18n/fr";
import { newDiver } from "./divers";
import { signIn, signUp } from "./session";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// A fresh diver: a prepared one would carry German into every other spec.
test("keeps the language picked in the top bar with the account, for the diver's other devices", async ({
  page,
  browser,
}, testInfo) => {
  const diver = newDiver(`lang-${testInfo.project.name}`);
  await signUp(page, diver);
  const saved = page.waitForResponse(
    (response) =>
      response.url().endsWith("/auth/v1/user") &&
      response.request().method() === "PUT" &&
      (response.request().postData() ?? "").includes('"de"'),
  );
  await page.getByRole("button", { name: fr.language.label }).click();
  await page.getByRole("button", { name: "Deutsch" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  expect((await saved).ok()).toBe(true);

  // Another device: nothing stored yet, and a French browser.
  const other = await browser.newContext({ ...testInfo.project.use, locale: "fr-CH" });
  const otherPage = await other.newPage();
  await otherPage.goto("/");
  await expect(otherPage.locator("html")).toHaveAttribute("lang", "fr");
  await signIn(otherPage, diver);
  await expect(otherPage.locator("html")).toHaveAttribute("lang", "de");
  await other.close();
});

test("changes the language from the profile, kept after a reload", async ({ page }, testInfo) => {
  const diver = newDiver(`lang-row-${testInfo.project.name}`);
  await signUp(page, diver);
  await page.goto("/profile");
  const saved = page.waitForResponse(
    (response) =>
      response.url().endsWith("/auth/v1/user") &&
      response.request().method() === "PUT" &&
      (response.request().postData() ?? "").includes('"en"'),
  );
  const row = page.getByRole("button", { name: fr.language.heading, expanded: false });
  await expect(row).toContainText("Français");
  await row.click();
  const list = page.getByRole("list", { name: fr.language.heading });
  await expect(list.getByRole("button", { name: /^Français/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await list.getByRole("button", { name: /^English/ }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: en.account.title })).toBeVisible();
  // Picking applies the language, closes the list and says it is saved.
  await expect(page.getByRole("list", { name: en.language.heading })).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: en.account.choiceSaved })).toBeVisible();
  await expect(
    page.getByRole("button", { name: en.language.heading, expanded: false }),
  ).toContainText("English");
  expect((await saved).ok()).toBe(true);

  await page.reload();
  await page.getByRole("button", { name: en.language.heading, expanded: false }).click();
  await expect(
    page.getByRole("list", { name: en.language.heading }).getByRole("button", { name: /^English/ }),
  ).toHaveAttribute("aria-pressed", "true");
});
