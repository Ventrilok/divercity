import { expect, test, type Locator, type Page } from "@playwright/test";
import { signInLinkFor } from "./mailpit";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// The control goes below the view switcher under this width (see auth.css).
const BESIDE_SWITCHER_FROM = 728;

async function expectClearOfSwitcher(page: Page, control: Locator): Promise<void> {
  const viewport = page.viewportSize();
  const box = await control.boundingBox();
  const switcher = await page.locator(".view-switcher").boundingBox();
  if (!viewport || !box || !switcher) throw new Error("Missing box or viewport");
  const at = `at ${viewport.width} px`;
  expect(box.x, at).toBeGreaterThanOrEqual(0);
  expect(box.y, at).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, at).toBeLessThanOrEqual(viewport.width);
  expect(box.height, at).toBeGreaterThanOrEqual(44);
  const apartX = box.x >= switcher.x + switcher.width || switcher.x >= box.x + box.width;
  const apartY = box.y >= switcher.y + switcher.height || switcher.y >= box.y + box.height;
  expect(apartX || apartY, `overlap ${at}`).toBe(true);
}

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
  const projectWidth = page.viewportSize()?.width ?? BESIDE_SWITCHER_FROM;
  for (const width of [projectWidth, BESIDE_SWITCHER_FROM, BESIDE_SWITCHER_FROM - 1, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await expectClearOfSwitcher(page, account);
  }
});

test("keeps the account button inside the screen, clear of the view switcher", async ({ page }) => {
  for (const width of [null, 360]) {
    if (width) await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expectClearOfSwitcher(page, page.getByRole("button", { name: "Se connecter" }));
  }
});
