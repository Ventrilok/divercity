import { expect, test, type Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";

const styleOf = (
  page: Page,
  selector: string,
  property: "borderTopLeftRadius" | "backgroundColor",
) => page.locator(selector).evaluate((element, name) => getComputedStyle(element)[name], property);

test("links to Contact and À propos from 768 px, marking the page shown", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 });
  await page.goto("/boudry-plage");
  const nav = page.getByRole("navigation", { name: fr.nav.label });
  await nav.getByRole("link", { name: "Contact" }).click();
  await expect(page.getByRole("heading", { name: "Contact" })).toBeFocused();
  await expect(nav.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "À propos" })).not.toHaveAttribute("aria-current");
  await page.setViewportSize({ width: 767, height: 800 });
  await expect(nav).toBeHidden();
});

test("lays the map on the grey page as a rounded surface from 768 px", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 });
  await page.goto("/boudry-plage");
  expect(await styleOf(page, ".map-area", "borderTopLeftRadius")).toBe("20px");
  expect(await styleOf(page, ".app", "backgroundColor")).toBe("rgb(236, 238, 240)");
  await page.setViewportSize({ width: 767, height: 800 });
  expect(await styleOf(page, ".map-area", "borderTopLeftRadius")).toBe("0px");
});
