import { fr } from "../src/i18n/fr";
import { lv95ToWgs84, wgs84ToLv95 } from "../src/lib/coords";
import { parsePosition } from "../src/lib/parse-position";
import { formatPosition } from "../src/lib/position-format";
import { newDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openPinSheet, sheetOf } from "./panel";
import { distanceM, startPlacement } from "./placement";
import { viewAt, viewLink } from "./pointer";
import { sessionTokenOf, signUp } from "./session";
import { SPOTS, STACK, TYPED_SPOTS } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// A fresh diver: a prepared one would carry LV95 into every other spec.
test("shows positions in the format chosen in the profile, kept with the account, and still reads any typed format", async ({
  page,
  testPins,
}, testInfo) => {
  const diver = newDiver(`coords-${testInfo.project.name}`);
  await signUp(page, diver);
  const name = `Format LV95 ${testInfo.project.name} ${Date.now()}`;
  await testPins.create(await sessionTokenOf(page), { name, type: "wreck", at: STACK });

  await page.goto("/profile");
  const saved = page.waitForResponse(
    (response) =>
      response.url().endsWith("/auth/v1/user") &&
      response.request().method() === "PUT" &&
      (response.request().postData() ?? "").includes('"lv95"'),
  );
  const row = page.getByRole("button", { name: fr.position.format.label, expanded: false });
  await expect(row).toContainText(fr.position.format.wgs84);
  await row.click();
  const list = page.getByRole("list", { name: fr.position.format.label });
  await list.getByRole("button", { name: new RegExp(`^${fr.position.format.lv95}`) }).click();
  await expect(row).toContainText(fr.position.format.lv95);
  expect((await saved).ok()).toBe(true);

  const lv95 = formatPosition(lv95ToWgs84(STACK), "lv95");
  await openPinSheet(page, name);
  await expect(sheetOf(page).locator(".pin-fact-position")).toHaveText(lv95);

  // Read again from the account.
  await page.reload();
  await openPinSheet(page, name);
  await expect(sheetOf(page).locator(".pin-fact-position")).toHaveText(lv95);

  // A new pin's form shows its position in LV95, and still takes a position typed in WGS 84 decimal.
  const size = sizeOf(testInfo);
  await page.goto(viewLink(viewAt(SPOTS.create[size], 15)));
  await startPlacement(page);
  const field = page.locator(".pin-editor").getByLabel(fr.position.label, { exact: true });
  await expect(field).toHaveValue(/^2'\d{3}'\d{3}\.\d{2}, 1'\d{3}'\d{3}\.\d{2}$/);
  const target = TYPED_SPOTS.pin[size];
  await field.fill(formatPosition(lv95ToWgs84(target), "wgs84"));
  await field.press("Enter");
  await expect(page.locator(".pin-editor").getByRole("alert")).toHaveCount(0);
  await expect(field).toHaveValue(/^2'\d{3}'\d{3}\.\d{2}, 1'\d{3}'\d{3}\.\d{2}$/);
  await expect
    .poll(async () => {
      const read = parsePosition(await field.inputValue());
      return read ? distanceM(wgs84ToLv95(read), target) : Infinity;
    })
    .toBeLessThanOrEqual(2);
});
