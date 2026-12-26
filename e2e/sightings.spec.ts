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
const SEEN = { ...CONFIRM, pressed: true };
const { measureFrom } = fr.mapMenu;

const today = (month: "long" | "short") => formatDay(new Date().toISOString(), "fr-CH", month);
const seenBy = (divers: number) => [words.seen(today("short")), words.byDivers(divers)];
const neverSeen = () => [words.never, words.since(today("short"))];

// The whole sheet's « Dernière vue » says the day alone.
const SEEN_TILE = ".sheet-tile-seen";
const tileIn = (page: Page) => sheetOf(page).locator(`${SEEN_TILE}, .sheet-tile-detail`);
const tileSeenBy = (divers: number) => [today("short"), words.byDivers(divers)];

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
    await expect(tileIn(diver.page)).toHaveText(neverSeen());
    await expect(sheet.locator(SEEN_TILE)).toHaveCSS("color", "rgb(17, 17, 17)");
    await expect(sheetDepth(diver.page)).toHaveText("13 m");
    const { edit, move } = fr.pins;
    expect(await namesIn(sheet)).toEqual([measureFrom, fr.share.button, words.confirm, edit, move]);
    const modified = (await sheet.locator(".pin-modified").textContent()) ?? "";

    await sheet.getByRole("button", CONFIRM).click();
    await expect(tileIn(diver.page)).toHaveText(tileSeenBy(1));
    await expect(sheet.locator(SEEN_TILE)).toHaveCSS("color", "rgb(46, 125, 79)");
    await expect(mineIn(sheet)).toBeVisible();
    await expect(sheet.getByRole("button", SEEN)).toHaveAttribute("data-tone", "dark");
    // A sighting is no edit.
    await expect(sheet.locator(".pin-modified")).toHaveText(modified);

    // A visitor and the pin's author read the counts, and have no button.
    await confirmSightingAs(request, other.token, id);
    for (const reader of [page, author.page]) {
      await openPinSheet(reader, name);
      await expect(tileIn(reader)).toHaveText(tileSeenBy(2));
      await expect(mineIn(sheetOf(reader))).toHaveCount(0);
    }
    await expect(sheetOf(author.page).getByRole("button", { name: edit })).toBeVisible();
    for (const reader of [page, author.page]) {
      await expect(sheetOf(reader).getByRole("button", CONFIRM)).toHaveCount(0);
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
    await expect(card.getByRole("button", SEEN)).toBeVisible();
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
    await expect(preview.getByRole("button", SEEN)).toBeFocused();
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
      await expect(tileIn(page)).toHaveText(neverSeen());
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

test("says « — » while the counts cannot be read, never « Jamais revue », and turns orange after a year", async ({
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
  await expect(tileIn(page)).toHaveText(["—"]);
  await expect(page.getByText(words.never)).toHaveCount(0);

  const at = "2024-11-02T10:00:00+00:00";
  const old = { pin_id: id, divers: 4, last_seen_at: at, since: at };
  await page.unroute(counting);
  await page.route(counting, (route) => route.fulfill({ json: [old] }));
  await openPinSheet(page, name);
  await expect(tileIn(page)).toHaveText([formatDay(at, "fr-CH", "short"), words.byDivers(4)]);
  await expect(sheetOf(page).locator(SEEN_TILE)).toHaveCSS("color", "rgb(176, 79, 0)");
});

test("tells, sorts and filters the pins list by sightings", async ({
  browser,
  page,
  request,
  testPins,
}, testInfo) => {
  const stamp = `Colonne ${sizeOf(testInfo)} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "f");
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const place = (letter: string) =>
      testPins.create(author.token, { name: `${letter} ${stamp}`, type: "wreck", at: STACK });
    await place("A");
    await confirmSightingAs(request, diver.token, await place("B"));
    const { pinsPage } = fr;
    const rowsIn = (list: Page) => list.locator(".pins-table tbody tr").filter({ hasText: stamp });
    const only = (list: Page, letters: string) =>
      expect(rowsIn(list).locator("strong")).toHaveText(
        [...letters].map((letter) => `${letter} ${stamp}`),
      );
    const filterIn = (list: Page) => list.getByLabel(pinsPage.seen);
    const { page: mine } = diver;
    for (const list of [mine, page, author.page]) await list.goto("/map/pins");

    await only(mine, "BA");
    const seenIn = (row: number) => rowsIn(mine).nth(row).locator(".pins-table-seen");
    await expect(seenIn(0)).toHaveText(seenBy(1).join(""));
    await expect(seenIn(1)).toHaveText(neverSeen().join(""));

    const phone = sizeOf(testInfo) === "phone";
    const press = () =>
      phone
        ? mine.getByRole("button", { name: pinsPage.reverse }).click()
        : mine.getByRole("button", { name: pinsPage.columns.seen, exact: true }).click();
    if (phone) await mine.getByLabel(pinsPage.sort).selectOption("seen");
    else await press();
    await only(mine, "BA");
    // Never seen: last both ways.
    await press();
    await only(mine, "BA");

    await filterIn(mine).selectOption("seen");
    await only(mine, "B");
    await filterIn(mine).selectOption("never");
    await only(mine, "A");
    await filterIn(mine).selectOption("mine");
    await only(mine, "A");
    // The author cannot confirm their own pins, and a visitor none.
    await filterIn(author.page).selectOption("mine");
    await only(author.page, "");
    await filterIn(page).selectOption("seen");
    await only(page, "B");
    await expect(filterIn(page).locator("option")).toHaveCount(3);
  } finally {
    await diver.close();
    await author.close();
  }
});

test("starts again from zero once the depth changes, not the type, for the diver who saw it too", async ({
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
    const pin = { name, type: "wreck", at: STACK, depthM: 12.5 } as const;
    const id = await testPins.create(author.token, pin);
    await confirmSightingAs(request, diver.token, id);
    await updatePinAs(request, author.token, id, { type: "structure" });
    await openPinSheet(page, name);
    const sheet = sheetOf(page);
    await expect(tileIn(page)).toHaveText(tileSeenBy(1));
    await expect(mineIn(sheet)).toBeVisible();

    await updatePinAs(request, author.token, id, { depth_m: 14 });
    await openPinSheet(page, name);
    await expect(tileIn(page)).toHaveText(neverSeen());
    await expect(mineIn(sheet)).toHaveCount(0);

    await sheet.getByRole("button", CONFIRM).click();
    await expect(tileIn(page)).toHaveText(tileSeenBy(1));
    await expect(mineIn(sheet)).toBeVisible();
  } finally {
    await diver.close();
  }
});
