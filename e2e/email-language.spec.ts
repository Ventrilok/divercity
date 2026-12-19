import { expect, test } from "@playwright/test";
import { de } from "../src/i18n/de";
import { newDiver } from "./divers";
import { emailSubjectFor } from "./mailpit";
import { openLanguages } from "./menu";
import { pressSignUp } from "./session";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("sends the code and the new password e-mails in the language of the site", async ({
  page,
}, testInfo) => {
  const diver = newDiver(`lang-${testInfo.project.name}`);
  await page.goto("/sign-up");
  await openLanguages(page);
  await page.getByRole("button", { name: "Deutsch" }).click();
  // A phone's menu stays open over the form.
  await page.keyboard.press("Escape");
  await page.getByLabel(de.signUp.displayName).fill(diver.displayName);
  await page.getByLabel(de.signUp.email).fill(diver.email);
  await page.getByLabel(de.signUp.password, { exact: true }).fill(diver.password);
  await page.getByLabel(de.signUp.passwordAgain).fill(diver.password);
  const create = page.getByRole("button", { name: de.signUp.submit });
  await expect(create).toBeEnabled({ timeout: 20_000 });
  await pressSignUp(create);
  await expect(page.getByText(de.code.sent(diver.email))).toBeVisible();
  expect(await emailSubjectFor(diver.email)).toBe("Ihr Code für DiverCity");

  await page.goto("/forgot-password");
  await page.getByLabel(de.forgot.email).fill(diver.email);
  const ask = page.getByRole("button", { name: de.forgot.submit });
  await expect(ask).toBeEnabled({ timeout: 20_000 });
  await ask.click();
  await expect(page.locator("main [role=status]")).toHaveText(de.forgot.sent(diver.email));
  await expect.poll(() => emailSubjectFor(diver.email)).toBe("Neues Passwort für DiverCity");
});
