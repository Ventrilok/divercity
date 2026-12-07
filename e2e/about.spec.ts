import { expect, test } from "@playwright/test";
import { fr } from "../src/i18n/fr";

test("tells what DiverCity is and how to take part", async ({ page }) => {
  await page.goto("/a-propos");
  await expect(page).toHaveTitle(`${fr.screens.titles.about} · DiverCity`);
  await expect(page.getByRole("heading", { level: 2, name: fr.about.title })).toBeFocused();
  for (const step of Object.values(fr.about.how.steps)) {
    await expect(page.getByRole("heading", { level: 4, name: step.title })).toBeVisible();
  }
  // The picture is the swisstopo map: its source shows on it.
  await expect(page.locator(".about-hero").getByText(fr.attribution)).toBeVisible();
});

test("opens at « Comment ça marche » from its address", async ({ page }) => {
  await page.goto("/a-propos#comment-ca-marche");
  const how = page.getByRole("heading", { name: fr.about.how.title });
  await expect(how).toBeFocused();
  await expect(how).toBeInViewport();
});

test("shows the map in the colours of the theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/a-propos");
  const hero = page.locator(".about-hero");
  await expect(hero).toHaveCSS("background-image", /a-propos-sombre\.webp/);
  await page.emulateMedia({ colorScheme: "light" });
  await expect(hero).toHaveCSS("background-image", /a-propos-clair\.webp/);
});
