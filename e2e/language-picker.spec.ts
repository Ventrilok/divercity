import { expect, test } from "@playwright/test";
import { sizeOf } from "./divers";
import { languagesOf, showLanguageButton } from "./menu";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request, page }) => {
  await expectSupabaseRunning(request);
  await page.goto("/");
});

test("opens the languages as a sheet at the bottom of a phone", async ({ page }, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  const button = await showLanguageButton(page);
  await button.click();
  const sheet = page.locator(".language-menu:popover-open");
  await expect(sheet.getByRole("heading", { name: "Langue" })).toBeVisible();
  const box = await sheet.boundingBox();
  const viewport = page.viewportSize();
  if (!box || !viewport) throw new Error("The sheet has no box");
  expect(box.x).toBe(0);
  expect(box.width).toBe(viewport.width);
  expect(Math.round(box.y + box.height)).toBe(viewport.height);

  await sheet.getByRole("button", { name: "Fermer la liste des langues" }).click();
  await expect(sheet).toBeHidden();
  await expect(button).toBeFocused();
});

test("opens the languages above the button from 768 px", async ({ page }, testInfo) => {
  test.skip(sizeOf(testInfo) === "phone", "From 768 px");
  const button = await showLanguageButton(page);
  await button.click();
  const french = languagesOf(page).getByRole("button", { name: "Français" });
  await expect(french).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Fermer la liste des langues" })).toBeHidden();
  const menu = await languagesOf(page).locator("..").boundingBox();
  const anchor = await button.boundingBox();
  if (!menu || !anchor) throw new Error("The menu has no box");
  expect(menu.y + menu.height).toBeLessThanOrEqual(anchor.y);
  expect(menu.x).toBe(anchor.x);
  expect(menu.width).toBe(280);
  // The check mark of the current language, drawn in CSS.
  const check = await french.evaluate((e) => getComputedStyle(e, "::after").borderBottomWidth);
  expect(check).toBe("2px");
});
