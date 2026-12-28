import type { Browser, Page, TestInfo } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test, type TestPins } from "./fixtures";
import { formatLv95 } from "./lv95";
import {
  chooseType,
  editChosenPin,
  expectNothingCutOff,
  openPinSheet,
  openSavedCard,
  sheetDepth,
  sheetOf,
} from "./panel";
import { pinIdByName } from "./pins-api";
import {
  addressCentre,
  depthField,
  distanceM,
  formDepth,
  mapReaches,
  startPlacement,
} from "./placement";
import { viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";
import { expectLakeTilesServed } from "./tiles";

// The Aare around Olten, outside every lake and far from every other test's sites. The sizes run at the same time.
const RIVERS = {
  phone: { e: 2_635_000, n: 1_244_500 },
  tablet: { e: 2_635_000, n: 1_248_500 },
  desktop: { e: 2_631_000, n: 1_241_000 },
} satisfies Record<string, Lv95>;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
  await expectLakeTilesServed(request);
});

const typedMark = (page: Page) => sheetOf(page).getByText(fr.pins.depthTyped);
const save = (page: Page) => page.getByRole("button", { name: fr.editor.save }).click();

test("takes the depth a diver types where the map has none, and keeps it when the pin moves", async ({
  browser,
  request,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Profondeur tapée ${size} ${Date.now()}`;
  const river = RIVERS[size];
  const diver = await openAsDiver(browser, testInfo, "b");
  const { page } = diver;
  try {
    await testSites.create(diver.token, { name, at: river });
    await page.goto(viewLink(viewAt(river, 16)));
    await expectReadyAsDiver(page);
    await startPlacement(page);
    await page.getByLabel(fr.editor.name, { exact: true }).fill(name);
    await chooseType(page, fr.pinTypes.wreck);

    // Refused: said under the field, nothing is saved and the rest of the form is kept.
    await depthField(page).fill("500");
    await save(page);
    await expect(page.getByRole("alert")).toHaveText(fr.editor.depthRefused);
    await expect(depthField(page)).toHaveAccessibleDescription(fr.editor.depthRefused);
    await expect(page.getByLabel(fr.editor.name, { exact: true })).toHaveValue(name);

    await depthField(page).fill("12,5");
    await save(page);
    await openSavedCard(page, name);
    await expect(sheetDepth(page)).toHaveText("13 m");
    await expect(typedMark(page)).toBeVisible();
    await expectNothingCutOff(page);

    await editChosenPin(page, name);
    await expect(depthField(page)).toHaveValue("12.5");
    await page.getByRole("button", { name: fr.editor.move }).click();
    // The map first slides back to the pin: a position typed during the slide would be lost.
    await mapReaches(page, river);
    const elsewhere = { e: river.e + 100, n: river.n };
    const position = page.getByLabel(fr.position.label, { exact: true });
    await position.fill(formatLv95(elsewhere));
    await position.press("Enter");
    await expect.poll(() => distanceM(addressCentre(page), elsewhere)).toBeLessThanOrEqual(2);
    await expect(depthField(page)).toHaveValue("12.5");
    await depthField(page).fill("14");
    await save(page);
    await expect(sheetDepth(page)).toHaveText("14 m");
    await expect(typedMark(page)).toBeVisible();
  } finally {
    await pinIdByName(request, diver.token, name).then(
      (id) => testPins.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});

/** The form of a pin with a typed depth of 12 m at a point where the map has one. */
async function openWithTypedPin(
  browser: Browser,
  testInfo: TestInfo,
  testPins: TestPins,
  name: string,
) {
  const preparer = await openAsDiver(browser, testInfo, "c");
  const pin = { name, type: "wreck", at: STACK, depthM: 12, depthTyped: true } as const;
  await testPins.create(preparer.token, pin);
  await preparer.close();
  return openAsDiver(browser, testInfo, "b");
}

test("gives a pin with a typed depth the map's, once there is one", async ({
  browser,
  testPins,
}, testInfo) => {
  const name = `Tapée puis lue ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openWithTypedPin(browser, testInfo, testPins, name);
  const { page } = diver;
  try {
    await openPinSheet(page, name);
    await editChosenPin(page, name);
    await expect(formDepth(page)).toHaveText(/^\d+ m$/);
    await expect(depthField(page)).toHaveCount(0);
    const depth = await formDepth(page).innerText();
    expect(depth).not.toBe("12 m");
    await save(page);
    await expect(sheetDepth(page)).toHaveText(depth);
    await expect(typedMark(page)).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("keeps a typed depth when the map cannot be read", async ({ browser, testPins }, testInfo) => {
  const name = `Tapée non lue ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openWithTypedPin(browser, testInfo, testPins, name);
  const { page } = diver;
  try {
    await page.route(/\/rest\/v1\/lakes\?/, (route) => route.abort());
    await openPinSheet(page, name);
    await editChosenPin(page, name);
    // The Supabase client retries a failed read with growing pauses, and the form gives up after 10 seconds.
    await expect(formDepth(page)).toHaveText(fr.editor.depthUnread, { timeout: 20_000 });
    await expect(depthField(page)).toHaveCount(0);
    await page.getByLabel(fr.editor.note, { exact: true }).fill("Bouée jaune");
    await save(page);
    await expect(sheetOf(page).getByText("Bouée jaune")).toBeVisible();
    await expect(sheetDepth(page)).toHaveText("12 m");
    await expect(typedMark(page)).toBeVisible();
  } finally {
    await diver.close();
  }
});
