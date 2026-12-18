import { expect, test, type Locator } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { readDiver, sizeOf } from "./divers";
import { signIn } from "./session";
import { expectSupabaseRunning } from "./supabase";

// What a diver sees while typing a new password twice: no reproach before leaving a field, then live.
async function expectLiveChecks(password: Locator, again: Locator) {
  await password.pressSequentially("1234567");
  await expect(password).toHaveAccessibleDescription(fr.signUp.passwordHint);
  await expect(password).toHaveAttribute("aria-invalid", "false");

  await again.pressSequentially("12345");
  await expect(password).toHaveAccessibleDescription(fr.signUp.weakPassword);
  await expect(password).toHaveAttribute("aria-invalid", "true");
  await expect(again).toHaveAccessibleDescription("");

  await password.fill("12345678");
  await expect(password).toHaveAccessibleDescription(fr.signUp.passwordHint);
  await expect(password).toHaveAttribute("aria-invalid", "false");
  await expect(again).toHaveAccessibleDescription(fr.signUp.passwordMismatch);
  await expect(again).toHaveAttribute("aria-invalid", "true");

  await again.fill("12345678");
  await expect(again).toHaveAccessibleDescription(fr.signUp.passwordsMatch);
  await expect(again).toHaveAttribute("aria-invalid", "false");

  await password.fill("123456789");
  await expect(again).toHaveAccessibleDescription(fr.signUp.passwordMismatch);
}

test("checks the new password as it is typed at sign-up", async ({ page }) => {
  await page.goto("/sign-up");
  await expectLiveChecks(
    page.getByLabel(fr.signUp.password, { exact: true }),
    page.getByLabel(fr.signUp.passwordAgain),
  );
});

test("checks the new password as it is typed on the profile", async ({
  page,
  request,
}, testInfo) => {
  await expectSupabaseRunning(request);
  await signIn(page, await readDiver(sizeOf(testInfo), "a"));
  await page.goto("/profile");
  await page.getByRole("button", { name: new RegExp(`^${fr.auth.password}`) }).click();
  await expectLiveChecks(
    page.getByLabel(fr.account.newPassword, { exact: true }),
    page.getByLabel(fr.account.newPasswordAgain),
  );
});

test("does not flag a password being typed when the diver presses the eye", async ({
  page,
  request,
}, testInfo) => {
  await expectSupabaseRunning(request);
  await signIn(page, await readDiver(sizeOf(testInfo), "a"));
  await page.goto("/profile");
  await page.getByRole("button", { name: new RegExp(`^${fr.auth.password}`) }).click();
  const password = page.getByLabel(fr.account.newPassword, { exact: true });
  await password.pressSequentially("1234");
  await page.getByRole("button", { name: fr.account.showPassword }).nth(1).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toBeFocused();
  await expect(password).toHaveAttribute("aria-invalid", "false");
});
