import { expect, test } from "@playwright/test";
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
  await expect(page.locator(".account-button")).toHaveText(/^Plongeur [0-9a-f]{8}$/);
});

test("keeps the account button inside the screen, clear of the view switcher", async ({ page }) => {
  for (const width of [null, 360]) {
    if (width) await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const viewport = page.viewportSize();
    const button = await page.getByRole("button", { name: "Se connecter" }).boundingBox();
    const switcher = await page.locator(".view-switcher").boundingBox();
    if (!viewport || !button || !switcher) throw new Error("Missing box or viewport");
    expect(button.x).toBeGreaterThanOrEqual(0);
    expect(button.y).toBeGreaterThanOrEqual(0);
    expect(button.x + button.width).toBeLessThanOrEqual(viewport.width);
    expect(button.height).toBeGreaterThanOrEqual(44);
    const apartX = button.x >= switcher.x + switcher.width || switcher.x >= button.x + button.width;
    const apartY =
      button.y >= switcher.y + switcher.height || switcher.y >= button.y + button.height;
    expect(apartX || apartY, `overlap at ${viewport.width} px`).toBe(true);
  }
});
