import { expect, test } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { newDiver } from "./divers";
import { signIn, signUp } from "./session";
import { expectSupabaseRunning } from "./supabase";
import { expectLakeTilesServed } from "./tiles";
import { chooseView, viewChoice } from "./views";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
  await expectLakeTilesServed(request);
});

// A fresh diver: a prepared one would carry the aerial photo into every other spec.
test("opens the map on the view the diver chose in the profile, unless a link names one", async ({
  page,
  browser,
}, testInfo) => {
  const diver = newDiver(`view-${testInfo.project.name}`);
  await signUp(page, diver);
  await page.goto("/profile");
  const row = page.getByRole("button", { name: fr.account.mapView, expanded: false });
  await expect(row).toContainText(fr.views.national);
  const saved = page.waitForResponse(
    (response) =>
      response.url().endsWith("/auth/v1/user") &&
      response.request().method() === "PUT" &&
      (response.request().postData() ?? "").includes('"aerial"'),
  );
  await row.click();
  const list = page.getByRole("list", { name: fr.account.mapView });
  await list.getByRole("button", { name: fr.views.aerial }).click();
  await expect(row).toContainText(fr.views.aerial);
  expect((await saved).ok()).toBe(true);

  await page.goto("/");
  await expect(viewChoice(page, fr.views.aerial)).toBeChecked();
  await page.goto("/map?view=bathymetry");
  await expect(viewChoice(page, fr.views.bathymetry)).toBeChecked();

  // Switching on the map leaves the saved default alone.
  await chooseView(page, fr.views.national);
  await page.goto("/profile");
  await expect(row).toContainText(fr.views.aerial);

  // Another device follows the account.
  const other = await browser.newContext({ ...testInfo.project.use });
  const otherPage = await other.newPage();
  await signIn(otherPage, diver);
  await otherPage.goto("/");
  await expect(viewChoice(otherPage, fr.views.aerial)).toBeChecked();
  await other.close();
});
