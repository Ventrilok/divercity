import { expect, test } from "@playwright/test";
import { fr } from "../src/i18n/fr";

test("shows a picture of the map beside the account forms from 900 px", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const address of ["/connexion", "/inscription", "/mot-de-passe-oublie"]) {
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
