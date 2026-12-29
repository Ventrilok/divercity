import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openPinSheet, sheetOf } from "./panel";
import { formDepth } from "./placement";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

async function openForm(page: Page, name: string): Promise<void> {
  await openPinSheet(page, name);
  await page.locator(".pin-sheet").getByRole("button", { name: fr.pins.edit }).click();
  await expect(page.getByLabel(fr.editor.name, { exact: true })).toHaveValue(name);
}

// Closes the tab as a diver would, and reports the dialogs the browser raised on the way. A dialog is accepted, so
// the page closes either way.
async function dialogsOnClose(page: Page): Promise<string[]> {
  const types: string[] = [];
  page.on("dialog", (dialog) => {
    types.push(dialog.type());
    void dialog.accept();
  });
  const closed = page.waitForEvent("close");
  await page.close({ runBeforeUnload: true });
  await closed;
  return types;
}

test("asks before leaving a pin's form with an edited note", async ({
  browser,
  testPins,
}, testInfo) => {
  const name = `Départ modifié ${sizeOf(testInfo)} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "d");
  await testPins.create(preparer.token, { name, type: "wreck", at: STACK });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await openForm(page, name);
    const note = page.getByLabel(fr.editor.note, { exact: true });
    await note.fill("Une longue note sur la plongée");

    const asked = page.waitForEvent("dialog");
    await page.close({ runBeforeUnload: true });
    const dialog = await asked;
    expect(dialog.type()).toBe("beforeunload");
    // « Rester sur la page »: the form and its note are still there. Once filled, the note's label also reads its
    // text, so it is found by its place in the form.
    await dialog.dismiss();
    await expect(page.locator(".pin-editor textarea")).toHaveValue(
      "Une longue note sur la plongée",
    );
  } finally {
    await diver.close();
    await preparer.close();
  }
});

test("leaves an untouched pin's form without asking", async ({ browser, testPins }, testInfo) => {
  const name = `Départ intact ${sizeOf(testInfo)} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "d");
  await testPins.create(preparer.token, { name, type: "wreck", at: STACK });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await openForm(page, name);
    // The pin has no depth: the one the map gives it is no edit of the diver's.
    await expect(formDepth(page)).toHaveText(/^\d+ m$/);
    // A click in the page, so the browser would be allowed to ask: only the untouched form keeps it from asking.
    await page.getByLabel(fr.editor.note, { exact: true }).click();

    expect(await dialogsOnClose(page)).toEqual([]);
  } finally {
    await diver.close();
    await preparer.close();
  }
});

test("leaves without asking once the form is saved", async ({ browser, testPins }, testInfo) => {
  const name = `Départ enregistré ${sizeOf(testInfo)} ${Date.now()}`;
  const preparer = await openAsDiver(browser, testInfo, "d");
  await testPins.create(preparer.token, { name, type: "wreck", at: STACK });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await openForm(page, name);
    await page.getByLabel(fr.editor.note, { exact: true }).fill("Enregistrée");
    await page.getByRole("button", { name: fr.editor.save }).click();
    // The save first waits for the depth the map gives the pin, up to 10 seconds.
    await expect(sheetOf(page).getByRole("heading", { level: 3, name })).toBeFocused({
      timeout: 15_000,
    });

    expect(await dialogsOnClose(page)).toEqual([]);
  } finally {
    await diver.close();
    await preparer.close();
  }
});
