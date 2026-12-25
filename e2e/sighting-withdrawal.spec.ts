import { fr } from "../src/i18n/fr";
import { formatDay } from "../src/lib/format";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openPinSheet, sheetOf } from "./panel";
import { confirmSightingAs } from "./pins-api";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

const words = fr.sightings;
const CONFIRM = { name: words.confirm, exact: true };
const AGAIN = { name: words.confirmAgain, exact: true };
const SIGHTINGS = /\/rest\/v1\/pin_sightings/;
const WITHDRAW = { name: words.withdraw, exact: true };

const today = (month: "long" | "short") => formatDay(new Date().toISOString(), "fr-CH", month);
const seenBy = (divers: number) => [words.seen(today("short")), words.byDivers(divers)];

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("withdraws the diver's own sighting, and no other, then lets them confirm again", async ({
  browser,
  request,
  testPins,
}, testInfo) => {
  const name = `Retrait ${sizeOf(testInfo)} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "f");
  await author.close();
  const other = await openAsDiver(browser, testInfo, "b");
  await other.close();
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const id = await testPins.create(author.token, { name, type: "wreck", at: STACK });
    await confirmSightingAs(request, other.token, id);
    await openPinSheet(page, name);
    const sheet = sheetOf(page);
    const lines = sheet.locator(".card-depth-badge .card-depth-aside > span");
    const mine = sheet.getByRole("listitem").filter({ hasText: words.byYou(today("long")) });
    const withdraw = mine.getByRole("button", WITHDRAW);
    await expect(lines).toHaveText(seenBy(1));
    // Somebody else's sighting is not theirs to withdraw.
    await expect(sheet.getByRole("button", WITHDRAW)).toHaveCount(0);

    await sheet.getByRole("button", CONFIRM).click();
    await expect(lines).toHaveText(seenBy(2));
    await expect(mine.locator("xpath=following-sibling::li")).toHaveClass(/pin-modified/);

    await withdraw.focus();
    await page.keyboard.press("Enter");
    await expect(lines).toHaveText(seenBy(1));
    await expect(mine).toHaveCount(0);
    // The keyboard is not lost with the row.
    await expect(sheet.getByRole("button", CONFIRM)).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(lines).toHaveText(seenBy(2));
    await expect(withdraw).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("says why a withdrawal is refused, and keeps the sighting", async ({
  browser,
  request,
  testPins,
}, testInfo) => {
  const name = `Retrait refusé ${sizeOf(testInfo)} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "f");
  await author.close();
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const id = await testPins.create(author.token, { name, type: "wreck", at: STACK });
    await confirmSightingAs(request, diver.token, id);
    await openPinSheet(page, name);
    const sheet = sheetOf(page);

    for (const { answer, sentence } of [
      {
        answer: { status: 401, json: { code: "PGRST301", message: "" } },
        sentence: words.signedOut,
      },
      // A deleted account's token erases nothing, without an error.
      { answer: { status: 200, json: [] }, sentence: words.signedOut },
      { answer: { status: 500, json: { code: "XX000", message: "" } }, sentence: fr.editor.failed },
    ]) {
      // Only the withdrawal is answered in the database's place: the sightings are read for real.
      await page.route(SIGHTINGS, (route) =>
        route.request().method() === "DELETE" ? route.fulfill(answer) : route.fallback(),
      );
      const refused = page.waitForResponse((response) => response.request().method() === "DELETE");
      await sheet.getByRole("button", WITHDRAW).click();
      await refused;
      await expect(page.getByRole("alert").filter({ hasText: sentence })).toBeVisible();
      await expect(sheet.getByRole("button", AGAIN)).toBeVisible();
      await expect(sheet.getByRole("button", WITHDRAW)).toBeVisible();
      await page.unroute(SIGHTINGS);
    }
  } finally {
    await diver.close();
  }
});
