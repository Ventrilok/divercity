import type { Locator, Page } from "@playwright/test";
import { de } from "../src/i18n/de";
import { fr } from "../src/i18n/fr";
import { lv95ToWgs84 } from "../src/lib/coords";
import { directionsUrl } from "../src/lib/directions";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { expectNothingCutOff, openPinSheet, sheetOf, showWholeSheet } from "./panel";
import { STACK_CLOSE_UP, stillBox, viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

// Off every lake, 5 km east of still-map.spec.ts: far from every other test's.
const SITE_AT = {
  phone: { e: 2_600_000, n: 1_184_000 },
  tablet: { e: 2_600_000, n: 1_187_000 },
  desktop: { e: 2_600_000, n: 1_190_000 },
};

const rowOf = (page: Page) => sheetOf(page).locator(".sheet-actions");
const labelOf = (page: Page) => page.locator(".icon-button-label");

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// German as the language saved with the account, in this browser's copy of the session alone: the account, which other
// scenarios use, keeps its own.
async function saveGermanHere(page: Page): Promise<void> {
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => name.endsWith("-auth-token"));
    const session = JSON.parse((key && localStorage.getItem(key)) ?? "null");
    if (!key || !session) throw new Error("The page holds no session");
    session.user.user_metadata.language = "de";
    localStorage.setItem(key, JSON.stringify(session));
  });
}

// Buttons, and the link to the directions.
const iconsIn = (row: Locator) => row.locator(".icon-button");
const namesIn = (row: Locator) =>
  iconsIn(row).evaluateAll((icons) => icons.map((icon) => icon.getAttribute("aria-label")));

// « Modifier » is no main action: the same disc as « Déplacer », in both themes.
async function expectPlainEdit(row: Locator): Promise<void> {
  const look = (name: string) =>
    row
      .getByRole("button", { name, exact: true })
      .locator(".icon-button-disc")
      .evaluate((disc) => {
        const { backgroundColor, color } = getComputedStyle(disc);
        return { backgroundColor, color };
      });
  for (const theme of ["light", "dark"]) {
    await row.page().evaluate((chosen) => {
      document.documentElement.dataset.theme = chosen;
    }, theme);
    expect(await look(fr.pins.edit), theme).toEqual(await look(fr.pins.move));
  }
}

// Each icon is at least 44 px wide and high, right of the one before, its word no wider than its column.
async function expectRoomForEach(row: Locator): Promise<void> {
  const icons = await iconsIn(row).evaluateAll((buttons) =>
    buttons.map((button) => {
      const { left, right, height } = button.getBoundingClientRect();
      const text = document.createRange();
      text.selectNodeContents(button.querySelector(".icon-button-word") ?? button);
      return { left, right, height, word: text.getBoundingClientRect().width };
    }),
  );
  let end = 0;
  for (const { left, right, height, word } of icons) {
    expect(left).toBeGreaterThanOrEqual(end);
    expect(right - left).toBeGreaterThanOrEqual(44);
    expect(height).toBeGreaterThanOrEqual(44);
    expect(word).toBeLessThanOrEqual(right - left);
    end = right;
  }
  const panel = await row.page().locator(".pins-content").boundingBox();
  if (!panel) throw new Error("No panel on screen");
  expect(end).toBeLessThanOrEqual(panel.x + panel.width);
}

async function expectLabel(page: Page, name: string): Promise<void> {
  const label = labelOf(page);
  await expect(label).toHaveText(name);
  const box = await label.boundingBox();
  const window = page.viewportSize();
  if (!box || !window) throw new Error("No label on screen");
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(window.width);
  expect(box.y + box.height).toBeLessThanOrEqual(window.height);
}

test("puts a pin's everyday actions in one row with their words, and « Supprimer » at the foot", async ({
  browser,
  page,
  testPins,
}, testInfo) => {
  const name = `Rangée ${sizeOf(testInfo)} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    await testPins.create(diver.token, { name, type: "wreck", at: STACK });
    await openPinSheet(diver.page, name);
    const sheet = sheetOf(diver.page);
    const row = rowOf(diver.page);
    // The everyday actions first; « Supprimer » waits at the foot of the sheet, away from them.
    const all = [fr.mapMenu.measureFrom, fr.share.button, fr.pins.edit, fr.pins.move];
    expect(await namesIn(row)).toEqual(all);
    await expectRoomForEach(row);
    await expectPlainEdit(row);
    const { edit, move, link } = fr.sheetWords;
    // Each icon says its word, on every screen.
    await expect(row.locator(".icon-button-word")).toHaveText([fr.measure.start, link, edit, move]);
    await expect(row.locator(".icon-button-word").first()).toBeVisible();
    const remove = sheet.locator(".pin-remove-link");
    await expect(sheet.locator("> .sheet-foot > :last-child")).toHaveClass("pin-remove-link");
    await expect(remove).toHaveText(fr.pins.remove);

    // Its question takes its place, under the details; « Garder » gives it back.
    await remove.click();
    await expect(sheet.getByText(fr.deletion.confirm)).toBeFocused();
    const answers = sheet.locator(".pin-confirm").getByRole("button");
    await expect(answers).toHaveText([fr.deletion.keep, fr.deletion.remove]);
    await expect(remove).toHaveCount(0);
    expect(await namesIn(row)).toEqual(all);
    await sheet.getByRole("button", { name: fr.deletion.keep }).click();
    await expect(remove).toBeFocused();

    // The short card on the map keeps the two everyday icons: changes wait in the whole sheet.
    await diver.page.reload();
    const card = diver.page.locator(".pin-summary");
    await expectReadyAsDiver(diver.page);
    expect(await namesIn(card.locator(".sheet-actions"))).toEqual(all.slice(0, 2));
    await expect(card.getByRole("button", { name: fr.pins.remove, exact: true })).toHaveCount(0);

    await openPinSheet(page, name);
    expect(await namesIn(rowOf(page))).toEqual(all.slice(0, 2));
    await expect(sheetOf(page).locator(".pin-remove-link")).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("puts a site's actions in one row: the way there first, alone for a visitor", async ({
  browser,
  page,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Rangée de site ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    await testSites.create(diver.token, { name, at: SITE_AT[size] });
    const open = async (on: Page) => {
      await on.goto(viewLink(viewAt(SITE_AT[size], 16)));
      await on.locator(".map-area").getByRole("button", { name, exact: true }).press("Enter");
      await showWholeSheet(on, name);
    };
    await open(diver.page);
    await expectReadyAsDiver(diver.page);
    await expect(rowOf(diver.page)).toBeVisible();
    expect(await namesIn(rowOf(diver.page))).toEqual([
      fr.sites.directions,
      fr.pins.edit,
      fr.pins.move,
    ]);
    // The way there is the main action, in both themes.
    const disc = rowOf(diver.page).getByRole("link").locator(".icon-button-disc");
    for (const [theme, orange] of [
      ["dark", "rgb(255, 138, 51)"],
      ["light", "rgb(255, 122, 26)"],
    ] as const) {
      await diver.page.evaluate((chosen) => {
        document.documentElement.dataset.theme = chosen;
      }, theme);
      await expect(disc).toHaveCSS("background-color", orange);
    }
    await expectRoomForEach(rowOf(diver.page));
    await expectPlainEdit(rowOf(diver.page));
    const foot = sheetOf(diver.page).locator("> :last-child");
    await expect(foot).toHaveText(/^Modifié le /);
    await expect(foot.getByRole("button")).toHaveText(fr.pins.remove);

    // Google Maps itself is never opened: the browser answers in its place.
    const asked: string[] = [];
    await page.context().route(/google/, async (route) => {
      asked.push(route.request().url());
      await route.fulfill({ contentType: "text/html", body: "Google Maps" });
    });
    await open(page);
    await expect(sheetOf(page).getByText(fr.pins.signInToEdit)).toBeVisible();
    expect(await namesIn(rowOf(page))).toEqual([fr.sites.directions]);
    const link = rowOf(page).getByRole("link", { name: fr.sites.directions, exact: true });
    const address = directionsUrl(lv95ToWgs84(SITE_AT[size]));
    await expect(link).toHaveAttribute("href", address);
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(asked).toEqual([]);

    await stillBox(page.locator(`.site-marker[aria-label="${name}"]`));
    const map = page.url();
    const opening = page.context().waitForEvent("page");
    await link.click();
    const there = await opening;
    await expect(there).toHaveURL(address);
    expect(asked[0]).toBe(address);
    expect(page.url()).toBe(map);
    await expect(sheetOf(page).getByRole("heading", { level: 3, name })).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("fits five words, a long name and a long address on a narrow phone, in French and in German", async ({
  browser,
  testPins,
}, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  const name = `Donaudampfschifffahrtsgesellschaftskapitänswitwe ${Date.now()}`;
  const note = `https://${"lange-adresse.".repeat(8)}example.ch/${"seite".repeat(20)}`;
  // Placed by another diver: « Je l'ai vue » joins the row.
  const author = await openAsDiver(browser, testInfo, "e");
  await author.close();
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const id = await testPins.create(author.token, { name, type: "wreck", at: STACK, note });
    for (const texts of [fr, de]) {
      const { edit, move, link } = texts.sheetWords;
      const icons = rowOf(page).locator(".icon-button-word");
      await page.goto(`${STACK_CLOSE_UP}&pin=${id}`);
      await showWholeSheet(page, name);
      await expect(icons).toHaveText([texts.measure.start, link, texts.sightings.word, edit, move]);
      await expect(sheetOf(page).getByRole("heading", { level: 4 })).toHaveText([
        texts.sheetTitles.note,
        texts.sheetTitles.location,
      ]);
      for (const width of [320, 360]) {
        await page.setViewportSize({ width, height: 640 });
        await expectRoomForEach(rowOf(page));
        await expectNothingCutOff(page);
      }
      await saveGermanHere(page);
    }
  } finally {
    await diver.close();
  }
});

test("names an icon under the mouse or the keyboard, until Escape", async ({
  browser,
  testPins,
}, testInfo) => {
  test.skip(Boolean(testInfo.project.use.hasTouch), "A finger reads the words under the icons");
  const name = `Étiquettes ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  try {
    const { page } = diver;
    const id = await testPins.create(diver.token, { name, type: "wreck", at: STACK });
    await page.goto(`${STACK_CLOSE_UP}&pin=${id}`);
    await expectReadyAsDiver(page);
    const card = page.locator(".pin-summary");
    for (const button of [fr.pins.close, fr.mapMenu.measureFrom]) {
      await card.getByRole("button", { name: button, exact: true }).hover();
      await expectLabel(page, button);
    }
    await page.keyboard.press("Escape");
    await expect(labelOf(page)).toHaveCount(0);
    await expect(card).toBeVisible();

    await showWholeSheet(page, name);
    const sheet = sheetOf(page);
    for (const button of [fr.pins.close, fr.mapMenu.measureFrom, fr.pins.edit]) {
      await sheet.getByRole("button", { name: button, exact: true }).hover();
      await expectLabel(page, button);
    }
    await page.mouse.move(0, 0);
    await expect(labelOf(page)).toHaveCount(0);

    await expect(sheet.getByRole("heading", { level: 3, name })).toBeFocused();
    await page.keyboard.press("Tab");
    await expectLabel(page, fr.pins.close);
    await page.keyboard.press("Tab");
    await expectLabel(page, fr.mapMenu.measureFrom);
    await page.keyboard.press("Escape");
    await expect(labelOf(page)).toHaveCount(0);
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
  } finally {
    await diver.close();
  }
});
