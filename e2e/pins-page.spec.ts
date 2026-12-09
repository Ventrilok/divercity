import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const rowsWith = (page: Page, stamp: string) =>
  page.locator(".pins-table tbody tr").filter({ hasText: stamp });

test("lists the site's pins in a table, filtered by type", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const stamp = `Page ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    await testPins.create(diver.token, {
      name: `Épave ${stamp}`,
      type: "wreck",
      at: STACK,
      depthM: 18.5,
      depthSource: "measured",
    });
    await page.goto("/boudry-plage/epingles");
    await expect(page.getByRole("heading", { name: fr.screens.titles.pins })).toBeFocused();
    await expect(page.getByText(`${fr.site.name} · `)).toBeVisible();
    const row = rowsWith(page, stamp);
    await expect(row).toContainText(fr.pinTypes.wreck);
    await expect(row).toContainText("18,5 m");
    await expect(row).toContainText(fr.pinsPage.source.measured);
    await expect(row).toContainText(fr.pinsPage.by(`b-${sizeOf(testInfo)}`));

    await page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) }).click();
    await page.getByRole("checkbox", { name: fr.pinTypes.wreck }).uncheck();
    await expect(row).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("sorts the pins by last change, name or depth", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const stamp = `Tri ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "b");
  try {
    const at = STACK;
    await testPins.create(diver.token, {
      name: `B ${stamp}`,
      type: "wreck",
      at,
      depthM: 6,
      depthSource: "measured",
    });
    await testPins.create(diver.token, {
      name: `A ${stamp}`,
      type: "wreck",
      at,
      depthM: 30,
      depthSource: "measured",
    });
    await page.goto("/boudry-plage/epingles");
    const names = rowsWith(page, stamp).locator("strong");
    await expect(names).toHaveText([`A ${stamp}`, `B ${stamp}`]);
    const sort = page.getByLabel(fr.pinsPage.sort);
    await sort.selectOption({ label: fr.pinsPage.orders.depth });
    await expect(names).toHaveText([`B ${stamp}`, `A ${stamp}`]);
    await sort.selectOption({ label: fr.pinsPage.orders.name });
    await expect(names).toHaveText([`A ${stamp}`, `B ${stamp}`]);
  } finally {
    await diver.close();
  }
});
