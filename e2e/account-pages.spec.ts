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

test("never drops the picture under the form beside the wide menu", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto("/sign-in");
  await page.getByRole("button", { name: fr.menu.expand }).click();
  await expect(page.getByRole("button", { name: fr.menu.collapse })).toBeVisible();
  const form = page.locator(".auth-page-form");
  const picture = page.locator(".auth-page-picture");
  for (const width of [900, 1024, 1104, 1159, 1160, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    if (width === 1280) await expect(picture).toBeVisible();
    if (!(await picture.isVisible())) continue;
    expect((await picture.boundingBox())?.y, `at ${width} px`).toBe((await form.boundingBox())?.y);
  }
});
