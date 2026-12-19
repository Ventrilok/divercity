import { expect, test } from "@playwright/test";
import { fr } from "../src/i18n/fr";

test("tells what DiverCity is, how to take part and where the data comes from", async ({
  page,
}) => {
  await page.goto("/about");
  await expect(page).toHaveTitle(`${fr.screens.titles.about} · DiverCity`);
  await expect(page.getByRole("heading", { level: 2, name: fr.about.title })).toBeFocused();
  for (const step of Object.values(fr.about.how.steps)) {
    await expect(page.getByRole("heading", { level: 4, name: step.title })).toBeVisible();
  }
  for (const section of fr.about.sections) {
    await expect(page.getByRole("heading", { level: 3, name: section.title })).toBeVisible();
  }
  // The picture is the swisstopo map: its source shows on it.
  await expect(page.locator(".about-hero").getByText(fr.attribution)).toBeVisible();
  await expect(page.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    /^https:\/\/github\.com\/[^/]+\/divercity$/,
  );
  // The scenarios build the site outside a release: no version to show.
  await expect(page.locator(".about-version")).toHaveCount(0);
  await page.getByRole("link", { name: "Proposez-le" }).click();
  await expect(page).toHaveURL(/\/contact$/);
});

test("opens at its title when the address names a part it cannot read", async ({ page }) => {
  await page.goto("/about#100%");
  await expect(page.getByRole("heading", { level: 2, name: fr.about.title })).toBeFocused();
});

test("opens at « Comment ça marche » from its address", async ({ page }) => {
  await page.goto("/about#how-it-works");
  const how = page.getByRole("heading", { name: fr.about.how.title });
  await expect(how).toBeFocused();
  await expect(how).toBeInViewport();
});

test("moves to « Comment ça marche » from the menu, À propos being open", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/about");
  const how = page.getByRole("heading", { name: fr.about.how.title });
  // The second time, the address already names the part.
  for (let press = 0; press < 2; press += 1) {
    await page.getByRole("main").evaluate((main) => main.scrollTo(0, main.scrollHeight));
    await expect(how).not.toBeInViewport();
    await page.getByRole("link", { name: fr.menu.howToContribute }).click();
    await expect(how).toBeFocused();
    await expect(how).toBeInViewport();
  }
});

test("comes back to the title from « Comment ça marche » by the menu", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/about#how-it-works");
  await page.locator(".side-menu").getByRole("link", { name: fr.screens.titles.about }).click();
  const title = page.getByRole("heading", { level: 2, name: fr.about.title });
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
  await expect(page).toHaveURL(/\/about$/);
});

test("shows the map in the colours of the theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/about");
  const hero = page.locator(".about-hero");
  await expect(hero).toHaveCSS("background-image", /a-propos-sombre\.webp/);
  await page.emulateMedia({ colorScheme: "light" });
  await expect(hero).toHaveCSS("background-image", /a-propos-clair\.webp/);
});
