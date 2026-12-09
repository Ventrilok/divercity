import { expect, test } from "@playwright/test";
import { fr } from "../src/i18n/fr";

test("shows the ways to write, each for its case", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.getByRole("heading", { level: 2, name: "Contact" })).toBeFocused();
  const { pin, code, email } = fr.contact;
  for (const way of [pin, code, email]) {
    await expect(page.getByRole("heading", { level: 3, name: way.title })).toBeVisible();
  }
  await expect(page.getByRole("link", { name: /github\.com\/[^/]+\/divercity$/ })).toHaveAttribute(
    "href",
    /^https:\/\/github\.com\/[^/]+\/divercity\/issues$/,
  );
  await expect(page.getByText(email.address)).toBeVisible();
  await page.getByRole("link", { name: pin.link }).click();
  await expect(page).toHaveURL(/\/boudry-plage(\?|$)/);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
});
