import { expect, test } from "@playwright/test";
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
