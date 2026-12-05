import { expect, type Page } from "@playwright/test";
import { signInLinkFor } from "./mailpit";

export async function signIn(page: Page, email: string): Promise<void> {
  await page.goto("/");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.getByLabel("Adresse e-mail").fill(email);
  const send = page.getByRole("button", { name: "Recevoir le lien" });
  await expect(send).toBeEnabled({ timeout: 20_000 });
  await send.click();
  await page.goto(await signInLinkFor(email));
  await expect(page.locator(".account-button")).toHaveText(/^Plongeur [0-9a-f]{8}$/);
}
