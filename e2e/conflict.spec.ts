import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openPanel } from "./panel";
import { removePinAs, updatePinAs } from "./pins-api";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// Opens the form of the pin from the list and types a note over it.
async function editNote(page: Page, name: string, note: string): Promise<void> {
  await page.goto("/");
  await openPanel(page);
  const panel = page.locator(".pins-panel");
  await panel.getByRole("button", { name }).click();
  await panel.getByRole("button", { name: fr.pins.edit }).click();
  await page.getByLabel(fr.editor.note).fill(note);
}

test("warns about a change made meanwhile and keeps the input", async ({
  browser,
  request,
  testPins,
}, testInfo) => {
  const name = `Conflit ${sizeOf(testInfo)} ${Date.now()}`;
  const other = await openAsDiver(browser, testInfo, "c");
  const id = await testPins.create(other.token, { name, type: "wreck", at: STACK, note: "Départ" });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await editNote(page, name, "Version A");
    await updatePinAs(request, other.token, id, { note: "Version B" });

    await page.getByRole("button", { name: fr.editor.save }).click();
    const notice = page.getByRole("alert").filter({ hasText: "Quelqu'un a modifié" });
    await expect(notice).toContainText(`(${fr.editor.fieldNames.note})`);
    await expect(notice).toBeInViewport();
    await expect(page.getByLabel(fr.editor.note)).toHaveValue("Version A");

    await page.getByRole("button", { name: fr.editor.save }).click();
    const panel = page.locator(".pins-panel");
    await expect(panel.getByRole("heading", { level: 3, name })).toBeVisible();
    await expect(panel.getByText("Version A", { exact: true })).toBeVisible();
  } finally {
    await diver.close();
    await other.close();
  }
});

test("keeps the input of a pin deleted meanwhile", async ({
  browser,
  request,
  testPins,
}, testInfo) => {
  const name = `Supprimée ${sizeOf(testInfo)} ${Date.now()}`;
  const other = await openAsDiver(browser, testInfo, "c");
  const id = await testPins.create(other.token, { name, type: "wreck", at: STACK, note: "Départ" });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await editNote(page, name, "Version A");
    await removePinAs(request, other.token, id);

    await page.getByRole("button", { name: fr.editor.save }).click();
    await expect(page.getByText(fr.editor.deletedMeanwhile)).toBeVisible();
    await expect(page.getByText(fr.editor.deletedMeanwhile)).toBeInViewport();
    await expect(page.getByLabel(fr.editor.note)).toHaveValue("Version A");
    await expect(page.getByRole("button", { name: fr.editor.save })).toBeDisabled();

    await page.getByRole("button", { name: fr.editor.cancel }).click();
    await expect(page.getByRole("button", { name: fr.pins.add })).toBeFocused();
  } finally {
    await diver.close();
    await other.close();
  }
});
