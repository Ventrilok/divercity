import { fr } from "../src/i18n/fr";
import { formatDay } from "../src/lib/format";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openPanel } from "./panel";
import { pseudonymOf } from "./pins-api";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("edits a pin and shows the new version", async ({ browser, request, testPins }, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Édition ${size} ${Date.now()}`;
  const renamed = `Édition revue ${size} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "b");
  await testPins.create(preparer.token, { name, type: "wreck", at: STACK });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto("/");
    await openPanel(page);
    const panel = page.locator(".pins-panel");
    await panel.getByRole("button", { name }).click();
    await panel.getByRole("button", { name: fr.pins.edit }).click();

    await expect(panel.getByRole("heading", { level: 3, name: fr.editor.editTitle })).toBeFocused();
    await expect(page.getByLabel(fr.editor.name, { exact: true })).toHaveValue(name);
    await page.getByLabel(fr.editor.name, { exact: true }).fill(renamed);
    await page.getByLabel(fr.editor.note, { exact: true }).fill("Revue");
    await page.getByRole("button", { name: fr.editor.save }).click();

    await expect(panel.getByRole("heading", { level: 3, name: renamed })).toBeFocused();
    await expect(panel.getByText("Revue", { exact: true })).toBeVisible();
    const author = await pseudonymOf(request, diver.token);
    await expect(
      panel.getByText(fr.pins.modified(formatDay(new Date().toISOString()), author)),
    ).toBeVisible();
  } finally {
    await diver.close();
    await preparer.close();
  }
});
