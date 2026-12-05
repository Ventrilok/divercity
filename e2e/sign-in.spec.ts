import { expect, test } from "@playwright/test";
import { expectClearAtEverySize, expectClearOfSwitcher } from "./layout";
import { signInLinkFor } from "./mailpit";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("signs a diver in with the link received by email", async ({ page }, testInfo) => {
  const email = `diver-${testInfo.project.name}-${Date.now()}@example.test`;
  await page.goto("/");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.getByLabel("Adresse e-mail").fill(email);
  const send = page.getByRole("button", { name: "Recevoir le lien" });
  await expect(send).toBeEnabled({ timeout: 20_000 });
  await send.click();
  await expect(
    page.getByText(`Lien envoyé à ${email}. Ouvrez-le sur cet appareil pour vous connecter.`),
  ).toBeVisible();

  await page.goto(await signInLinkFor(email));
  const account = page.locator(".account-button");
  await expect(account).toHaveText(/^Plongeur [0-9a-f]{8}$/);
  await expectClearAtEverySize(page, account);
});

test("keeps the account button inside the screen, clear of the view switcher", async ({ page }) => {
  for (const width of [null, 360]) {
    if (width) await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expectClearOfSwitcher(page, page.getByRole("button", { name: "Se connecter" }));
  }
});

test("keeps the sign-in window 16 px from the edges of a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Se connecter" }).click();
  const box = await page.getByRole("dialog", { name: "Connexion" }).boundingBox();
  if (!box) throw new Error("The sign-in window is not displayed");
  expect(box.x).toBeGreaterThanOrEqual(16);
  expect(box.x + box.width).toBeLessThanOrEqual(344);
});

test("explains an expired link", async ({ page }) => {
  await page.goto(
    "/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
  );
  const dialog = page.getByRole("dialog", { name: "Connexion" });
  await expect(dialog).toContainText(
    "Ce lien de connexion a expiré ou a déjà servi. Demandez-en un nouveau.",
  );
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  expect(page.url()).not.toContain("#error");
});
