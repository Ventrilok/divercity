import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";

async function expectPage(page: Page, title: string, sections: readonly { title: string }[]) {
  await expect(page).toHaveTitle(`${title} · DiverCity`);
  await expect(page.getByRole("heading", { level: 2, name: title })).toBeFocused();
  for (const section of sections) {
    await expect(page.getByRole("heading", { level: 3, name: section.title })).toBeVisible();
  }
}

test("tells the rules of the map and the licence of the pins", async ({ page }) => {
  await page.goto("/conditions-utilisation");
  await expectPage(page, fr.screens.titles.terms, fr.terms.sections);
  await expect(page.getByRole("link", { name: "Creative Commons BY-SA 4.0" })).toHaveAttribute(
    "href",
    /^https:\/\/creativecommons\.org\/licenses\/by-sa\/4\.0\//,
  );
  await expect(page.getByText(fr.attribution)).toBeVisible();
  await page.getByRole("link", { name: "Écrivez-nous" }).click();
  await expect(page).toHaveURL(/\/contact$/);
});

test("leads from À propos to the privacy policy and the terms of use", async ({ page }) => {
  await page.goto("/a-propos");
  await page.getByRole("link", { name: "politique de confidentialité" }).click();
  await expectPage(page, fr.screens.titles.privacy, fr.privacy.sections);
  await page.goBack();
  await page.getByRole("link", { name: "conditions d’utilisation" }).click();
  await expectPage(page, fr.screens.titles.terms, fr.terms.sections);
});

test("names both pages before an account is created, in a new tab", async ({ page }) => {
  await page.goto("/inscription");
  const terms = page.getByRole("link", { name: fr.signUp.legal.terms });
  const privacy = page.getByRole("link", { name: fr.signUp.legal.privacy });
  await expect(terms).toHaveAttribute("href", "/conditions-utilisation");
  await expect(privacy).toHaveAttribute("href", "/confidentialite");
  for (const link of [terms, privacy]) await expect(link).toHaveAttribute("target", "_blank");
});
