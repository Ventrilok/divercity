import { expect, test } from "@playwright/test";
import { openAsDiver } from "./divers";
import { signIn } from "./session";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("shows the site and the language", async ({ page }) => {
  await page.goto("/");
  const banner = page.getByRole("banner");
  await expect(banner.getByText("Boudry plage")).toBeVisible();
  await expect(banner.getByText("Lac de Neuchâtel")).toBeVisible();
  await expect(banner.getByRole("button", { name: "Langue : FR" })).toBeVisible();
});

test("opens and closes the language menu", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Langue : FR" });
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  const french = page.getByRole("button", { name: "Français" });
  await expect(french).toBeVisible();
  await expect(french).toHaveAttribute("aria-pressed", "true");
  const check = await french.evaluate((element) => getComputedStyle(element, "::before").content);
  expect(check).toBe('""');
  expect(await french.evaluate((e) => getComputedStyle(e, "::before").borderBottomWidth)).toBe(
    "2px",
  );
  await page.keyboard.press("Escape");
  await expect(french).toBeHidden();
  await expect(button).toBeFocused();
});

test("closes the language menu when French is chosen", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Langue : FR" }).click();
  await page.getByRole("button", { name: "Français" }).click();
  await expect(page.getByRole("button", { name: "Français" })).toBeHidden();
});

test("fits a 360 px phone", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "Phone only");
  // A diver of its own: the shared divers keep their pseudonym.
  const stamp = Date.now();
  await signIn(page, `header-${stamp}@example.test`);
  await page.locator(".account-button").click();
  const dialog = page.getByRole("dialog", { name: "Mon compte" });
  const name = `${"W".repeat(17)}${stamp}`;
  await dialog.getByLabel("Pseudonyme").fill(name);
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog.getByText("Pseudonyme enregistré.")).toBeVisible();
  await dialog.getByRole("button", { name: "Fermer" }).click();

  await page.setViewportSize({ width: 360, height: 800 });
  await expect(page.locator(".account-button")).toHaveText(name);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const button of await page.getByRole("banner").getByRole("button").all()) {
    const box = await button.boundingBox();
    if (!box) throw new Error("A header button has no box");
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
  }
});

test("signs in from the header", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("dialog", { name: "Connexion" })).toBeVisible();
});

test("cuts a long pseudonym with an ellipsis from 600 px", async ({ page }) => {
  // A diver of its own: the shared divers keep their pseudonym.
  const stamp = Date.now();
  await signIn(page, `ellipsis-${stamp}@example.test`);
  await page.locator(".account-button").click();
  const dialog = page.getByRole("dialog", { name: "Mon compte" });
  const name = `${"W".repeat(17)}${stamp}`;
  await dialog.getByLabel("Pseudonyme").fill(name);
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog.getByText("Pseudonyme enregistré.")).toBeVisible();
  await dialog.getByRole("button", { name: "Fermer" }).click();

  for (const width of [600, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    const shown = page.locator(".account-name");
    await expect(shown).toHaveText(name);
    const cut = await shown.evaluate((element) => ({
      overflows: element.scrollWidth > element.clientWidth,
      textOverflow: getComputedStyle(element).textOverflow,
      overflow: getComputedStyle(element).overflowX,
    }));
    expect(cut, `at ${width} px`).toEqual({
      overflows: true,
      textOverflow: "ellipsis",
      overflow: "hidden",
    });
    await expect(page.getByRole("button", { name })).toBeVisible();
  }
});

test("draws the account as a pale disc inside a 44 px target", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    await diver.page.goto("/");
    const button = diver.page.locator(".account-button");
    await expect(button).toHaveAttribute("data-initials", /.+/);
    const box = await button.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    const disc = await button.evaluate((element) => {
      const style = getComputedStyle(element, "::before");
      return { width: style.width, height: style.height, background: style.backgroundColor };
    });
    expect(disc).toEqual({ width: "32px", height: "32px", background: "rgb(255, 228, 207)" });
  } finally {
    await diver.close();
  }
});
