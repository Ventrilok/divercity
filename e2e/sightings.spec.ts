import type { Locator, Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { formatDay } from "../src/lib/format";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { focusedName, openPinSheet, sheetDepth, sheetOf, showWholeSheet } from "./panel";
import { confirmSightingAs, removePinAs, updatePinAs } from "./pins-api";
import { STACK_CLOSE_UP } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

const words = fr.sightings;
const CONFIRM = { name: words.confirm, exact: true };
const AGAIN = { name: words.confirmAgain, exact: true };
const { measureFrom } = fr.mapMenu;

const today = (month: "long" | "short") => formatDay(new Date().toISOString(), "fr-CH", month);
const seenBy = (divers: number) => [words.seen(today("short")), words.byDivers(divers)];
const neverSeen = () => [words.never, words.since(today("short"))];

const badgeIn = (card: Locator) => card.locator(".card-depth-badge");
const linesIn = (card: Locator) => badgeIn(card).locator(".card-depth-aside > span");
const cardOf = (page: Page) => page.locator(".pin-summary");
const mineIn = (sheet: Locator) => sheet.getByText(words.byYou(today("long")), { exact: true });
const namesIn = (card: Locator) =>
  card
    .locator(".sheet-actions .icon-button")
    .evaluateAll((icons) => icons.map((icon) => icon.getAttribute("aria-label")));

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("counts the divers who saw a pin and dates the last, without saying who", async ({
  browser,
  page,
  request,
  testPins,
}, testInfo) => {
  const name = `Vue ${sizeOf(testInfo)} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "f");
  const other = await openAsDiver(browser, testInfo, "b");
  await other.close();
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const pin = { name, type: "wreck", at: STACK, depthM: 12.5 } as const;
    const id = await testPins.create(author.token, pin);

    await openPinSheet(diver.page, name);
    const sheet = sheetOf(diver.page);
    await expect(linesIn(sheet)).toHaveText(neverSeen());
    await expect(badgeIn(sheet)).toHaveAttribute("data-seen", "false");
    await expect(sheetDepth(diver.page)).toHaveText("13 m");
    const { edit, move } = fr.pins;
    expect(await namesIn(sheet)).toEqual([measureFrom, fr.share.button, words.confirm, edit, move]);
    const modified = await sheet.locator(".pin-modified").innerText();

    await sheet.getByRole("button", CONFIRM).click();
    await expect(linesIn(sheet)).toHaveText(seenBy(1));
    await expect(badgeIn(sheet)).toHaveAttribute("data-seen", "true");
    await expect(mineIn(sheet)).toBeVisible();
    await expect(sheet.getByRole("button", AGAIN)).toHaveAttribute("data-tone", "dark");
    await expect(sheet.getByRole("button", CONFIRM)).toHaveCount(0);
    // A sighting is no edit.
    await expect(sheet.locator(".pin-modified")).toHaveText(modified);

    // Seen again: the same diver counts once.
    const saved = diver.page.waitForResponse(/\/rpc\/confirm_sighting/);
    const counted = diver.page.waitForResponse(/\/rpc\/pin_sighting_counts/);
    await sheet.getByRole("button", AGAIN).click();
    expect((await saved).ok()).toBe(true);
    await counted;
    await expect(linesIn(sheet)).toHaveText(seenBy(1));

    // A visitor and the pin's author read the badge, and have no button.
    await confirmSightingAs(request, other.token, id);
    for (const reader of [page, author.page]) {
      await openPinSheet(reader, name);
      await expect(linesIn(sheetOf(reader))).toHaveText(seenBy(2));
      await expect(mineIn(sheetOf(reader))).toHaveCount(0);
    }
    await expect(sheetOf(author.page).getByRole("button", { name: edit })).toBeVisible();
    for (const reader of [page, author.page]) {
      await expect(sheetOf(reader).getByRole("button", CONFIRM)).toHaveCount(0);
      await expect(sheetOf(reader).getByRole("button", AGAIN)).toHaveCount(0);
    }
  } finally {
    await diver.close();
    await author.close();
  }
});

test("confirms a pin from its short card, which stays", async ({ browser, testPins }, testInfo) => {
  const name = `Petite fiche ${sizeOf(testInfo)} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "f");
  await author.close();
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const id = await testPins.create(author.token, { name, type: "wreck", at: STACK });
    await page.goto(`${STACK_CLOSE_UP}&pin=${id}`);
    await expectReadyAsDiver(page);
    const card = cardOf(page);
    await expect(linesIn(card)).toHaveText(neverSeen());
    expect(await namesIn(card)).toEqual([measureFrom, words.confirm, fr.share.button]);
    await card.getByRole("button", CONFIRM).click();
    await expect(linesIn(card)).toHaveText(seenBy(1));
    await expect(card.getByRole("button", AGAIN)).toBeVisible();
    await expect(sheetOf(page)).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("confirms a pin from the card under the mouse or the keyboard", async ({
  browser,
  testPins,
}, testInfo) => {
  test.skip(!!testInfo.project.use.hasTouch, "The card shows under a mouse or a keyboard only");
  const name = `Survol ${sizeOf(testInfo)} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "f");
  await author.close();
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    await testPins.create(author.token, { name, type: "wreck", at: STACK });
    await page.goto(STACK_CLOSE_UP);
    await expectReadyAsDiver(page);
    const marker = page.getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
    const preview = page
      .locator(".pin-marker-wrap")
      .filter({ has: marker })
      .locator(".pin-marker-preview");
    // A key first: the browser then shows the focus that a script moves. Tabbing back and forth could stop on the
    // icons of a neighbour's card.
    await page.keyboard.press("Tab");
    await marker.focus();
    await expect(preview).toBeVisible();
    await expect(linesIn(preview)).toHaveText(neverSeen());
    for (const icon of [measureFrom, fr.pins.edit, words.confirm]) {
      await page.keyboard.press("Tab");
      await expect(preview.getByRole("button", { name: icon, exact: true })).toBeFocused();
    }
    await page.keyboard.press("Enter");
    await expect(linesIn(preview)).toHaveText(seenBy(1));
    // The keyboard stays on the button, and the pin unopened.
    await expect(preview.getByRole("button", AGAIN)).toBeFocused();
    await expect(cardOf(page)).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("says why a sighting is refused, each reason in its own words", async ({
  browser,
  request,
  testPins,
}, testInfo) => {
  const name = `Refus ${sizeOf(testInfo)} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "f");
  await author.close();
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const id = await testPins.create(author.token, { name, type: "wreck", at: STACK });
    await openPinSheet(page, name);
    const confirm = sheetOf(page).getByRole("button", CONFIRM);
    const refusal = (sentence: string) => page.getByRole("alert").filter({ hasText: sentence });

    // Answered in the database's place, whose own tests cover them: the limit takes 31 pins.
    const saving = /\/rpc\/confirm_sighting/;
    for (const { status, code, sentence } of [
      { status: 429, code: "PT429", sentence: words.limited },
      { status: 403, code: "42501", sentence: words.signedOut },
      { status: 500, code: "XX000", sentence: fr.editor.failed },
    ]) {
      await page.route(saving, (route) => route.fulfill({ status, json: { code, message: "" } }));
      await confirm.click();
      await expect(refusal(sentence)).toBeVisible();
      await expect(linesIn(sheetOf(page))).toHaveText(neverSeen());
      await page.unroute(saving);
    }

    await removePinAs(request, author.token, id);
    await confirm.click();
    await expect(refusal(fr.links.missing)).toBeVisible();
    await expect(sheetOf(page)).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("shows no badge while the counts cannot be read, never « Jamais revue »", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const name = `Sans compte ${sizeOf(testInfo)} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "f");
  await author.close();
  const pin = { name, type: "wreck", at: STACK, depthM: 12.5 } as const;
  const id = await testPins.create(author.token, pin);
  const counting = /\/rpc\/pin_sighting_counts/;
  await page.route(counting, (route) =>
    route.fulfill({ status: 500, json: { code: "XX000", message: "" } }),
  );
  const refused = page.waitForResponse(counting);
  await page.goto(`${STACK_CLOSE_UP}&pin=${id}`);
  await expect(focusedName(page)).toHaveText(name);
  await refused;
  await showWholeSheet(page, name);
  await expect(sheetDepth(page)).toHaveText("13 m");
  await expect(badgeIn(sheetOf(page))).toHaveCount(0);
  await expect(page.getByText(words.never)).toHaveCount(0);
});

test("starts again from zero once the pin is another one, for the diver who saw it too", async ({
  browser,
  request,
  testPins,
}, testInfo) => {
  const name = `Remise ${sizeOf(testInfo)} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "f");
  await author.close();
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const id = await testPins.create(author.token, { name, type: "wreck", at: STACK });
    await confirmSightingAs(request, diver.token, id);
    await openPinSheet(page, name);
    const sheet = sheetOf(page);
    await expect(linesIn(sheet)).toHaveText(seenBy(1));
    await expect(mineIn(sheet)).toBeVisible();

    await updatePinAs(request, author.token, id, { type: "structure" });
    await openPinSheet(page, name);
    await expect(linesIn(sheet)).toHaveText(neverSeen());
    await expect(mineIn(sheet)).toHaveCount(0);

    await sheet.getByRole("button", CONFIRM).click();
    await expect(linesIn(sheet)).toHaveText(seenBy(1));
    await expect(mineIn(sheet)).toBeVisible();
  } finally {
    await diver.close();
  }
});
