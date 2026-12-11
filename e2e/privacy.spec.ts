import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { CONTACT_ADDRESS } from "../src/info/contact-address";

async function expectPage(page: Page, title: string, sections: readonly { title: string }[]) {
  await expect(page).toHaveTitle(`${title} · DiverCity`);
  await expect(page.getByRole("heading", { level: 2, name: title })).toBeFocused();
  for (const section of sections) {
    await expect(page.getByRole("heading", { level: 3, name: section.title })).toBeVisible();
  }
}

test("tells what DiverCity knows of a diver and whom to write to", async ({ page }) => {
  await page.goto("/confidentialite");
  await expectPage(page, fr.screens.titles.privacy, fr.privacy.sections);
  await expect(page.getByRole("link", { name: CONTACT_ADDRESS }).first()).toHaveAttribute(
    "href",
    `mailto:${CONTACT_ADDRESS}`,
  );
  await expect(
    page.getByRole("link", { name: "Préposé fédéral à la protection des données" }),
  ).toHaveAttribute("href", /^https:\/\/www\.edoeb\.admin\.ch\//);
});
