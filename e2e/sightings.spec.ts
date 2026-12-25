import type { Locator } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { formatDay } from "../src/lib/format";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { focusedName, openPinSheet, sheetDepth, sheetOf, showWholeSheet } from "./panel";
import { STACK_CLOSE_UP } from "./pointer";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

const words = fr.sightings;

const neverSeen = () => [
  words.never,
  words.since(formatDay(new Date().toISOString(), "fr-CH", "short")),
];

const badgeIn = (card: Locator) => card.locator(".card-depth-badge");
const linesIn = (card: Locator) => badgeIn(card).locator(".card-depth-aside > span");

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("says since when nobody saw a pin", async ({ browser, page, testPins }, testInfo) => {
  const name = `Jamais ${sizeOf(testInfo)} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "e");
  await author.close();
  await testPins.create(author.token, { name, type: "wreck", at: STACK, depthM: 12.5 });
  await openPinSheet(page, name);
  await expect(linesIn(sheetOf(page))).toHaveText(neverSeen());
  await expect(sheetDepth(page)).toHaveText("13 m");
});

test("shows no badge while the counts cannot be read, never « Jamais revue »", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const name = `Sans compte ${sizeOf(testInfo)} ${Date.now()}`;
  const author = await openAsDiver(browser, testInfo, "e");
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
