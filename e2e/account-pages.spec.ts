import { expect, test } from "@playwright/test";
import { fr } from "../src/i18n/fr";

test("shows a picture of the map beside the account forms on a wide page", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const address of ["/sign-in", "/sign-up", "/forgot-password"]) {
    await page.goto(address);
    const picture = page.locator(".auth-page-picture");
    await expect(picture).toBeVisible();
    // The picture is the swisstopo map: its source shows on it.
    await expect(picture.getByText(fr.attribution)).toBeVisible();
    await expect(picture).toContainText(fr.authPage.pictureTitle);
  }
  await page.setViewportSize({ width: 899, height: 800 });
  await expect(page.locator(".auth-page-picture")).toBeHidden();
  await expect(page.getByRole("heading", { name: fr.forgot.title })).toBeVisible();
});

test("never drops the picture under the form beside the menu", async ({ page }) => {
  await page.goto("/sign-in");
  const form = page.locator(".auth-page-form");
  const picture = page.locator(".auth-page-picture");
  // The menu is narrow below 1200 px and wide from there: the page is at its tightest right after each change.
  for (const width of [900, 987, 988, 1199, 1200, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const toggle = width < 1200 ? fr.menu.expand : fr.menu.collapse;
    await expect(page.getByRole("button", { name: toggle })).toBeVisible();
    await expect(picture).toBeVisible({ visible: width >= 988 });
    if (width < 988) continue;
    expect((await picture.boundingBox())?.y, `at ${width} px`).toBe((await form.boundingBox())?.y);
  }
});

test("keeps the account's fields at 16 px, so an iPhone does not zoom in", async ({ page }) => {
  for (const address of ["/sign-in", "/sign-up", "/forgot-password"]) {
    await page.goto(address);
    const fields = page.locator("main input");
    await expect(fields.first()).toBeVisible();
    const sizes = await fields.evaluateAll((all) =>
      all.map((field) => parseFloat(getComputedStyle(field).fontSize)),
    );
    expect(Math.min(...sizes), address).toBeGreaterThanOrEqual(16);
  }
});
