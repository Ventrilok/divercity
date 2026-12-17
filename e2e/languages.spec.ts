import { expect, test } from "@playwright/test";
import { deFrenchPrevails } from "../src/i18n/de-legal";
import { en } from "../src/i18n/en";
import { enFrenchPrevails } from "../src/i18n/en-legal";
import { fr } from "../src/i18n/fr";

test("switches the whole interface to English at once, and keeps it after a reload", async ({
  page,
}) => {
  await page.goto("/terms");
  await page.getByRole("button", { name: fr.language.label }).click();
  await page.getByRole("button", { name: "English" }).click();
  await expect(
    page.getByRole("heading", { level: 2, name: en.screens.titles.terms }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 2, name: en.screens.titles.terms }),
  ).toBeVisible();
});

test("says on an English legal page that the French one prevails, and leads to it", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("divercity.language", "en"));
  await page.goto("/privacy");
  await expect(page.getByText(enFrenchPrevails.text)).toBeVisible();
  await page.getByRole("button", { name: enFrenchPrevails.link }).click();
  await expect(
    page.getByRole("heading", { level: 2, name: fr.screens.titles.privacy }),
  ).toBeVisible();
  await expect(page.getByText(enFrenchPrevails.text)).toBeHidden();
});

test("says it on a German legal page too", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("divercity.language", "de"));
  await page.goto("/terms");
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect(page.getByText(deFrenchPrevails.text)).toBeVisible();
  await page.getByRole("button", { name: deFrenchPrevails.link }).click();
  await expect(
    page.getByRole("heading", { level: 2, name: fr.screens.titles.terms }),
  ).toBeVisible();
});
