import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openPanel } from "./panel";
import { revisionsOf, userIdOf } from "./pins-api";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("keeps the previous version when a second diver edits a pin", async ({
  browser,
  request,
  testPins,
}, testInfo) => {
  const name = `Réception ${sizeOf(testInfo)} ${Date.now()}`;
  const first = await openAsDiver(browser, testInfo, "a");
  const id = await testPins.create(first.token, {
    name,
    type: "wreck",
    at: STACK,
    note: "Version A",
  });
  const second = await openAsDiver(browser, testInfo, "b");
  const { page } = second;
  try {
    await page.goto("/");
    await openPanel(page);
    const panel = page.locator(".pins-panel");
    await panel.getByRole("button", { name }).click();
    await panel.getByRole("button", { name: fr.pins.edit }).click();
    await page.getByLabel(fr.editor.note).fill("Version B");
    await page.getByRole("button", { name: fr.editor.save }).click();
    // The note of the sheet, not the form: React keeps the text of a textarea in step with what is typed.
    await expect(panel.locator(".pin-note")).toHaveText("Version B");

    expect(await revisionsOf(request, second.token, id)).toEqual([
      { action: "create", note: "Version A", changedBy: userIdOf(first.token) },
      { action: "update", note: "Version B", changedBy: userIdOf(second.token) },
    ]);
  } finally {
    await first.close();
    await second.close();
  }
});
