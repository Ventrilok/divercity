import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf, type Size } from "./divers";
import { expect, test, type TestSites } from "./fixtures";
import { chosenPinOf, CLOSE_SHEET } from "./panel";
import type { TestPin } from "./pins-api";
import { viewAt, viewLink } from "./pointer";
import { expectSupabaseRunning } from "./supabase";

// 8 to 10 km east of Boudry, 2 km and more from every other test's pins and sites, and from the divers' own pins: no
// other pin can join the group. Each pair of pins has its own test site, 300 m north.
const GROUP_SPOTS: Record<Size, Lv95> = {
  phone: { e: 2_565_000, n: 1_198_000 },
  tablet: { e: 2_566_000, n: 1_198_000 },
  desktop: { e: 2_567_000, n: 1_198_000 },
};
// A few metres apart: one group at zoom 15, apart from zoom 17, where nothing groups.
const APART_M = 4;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const markerOf = (page: Page, name: string) =>
  page.locator(".map-area").getByRole("button", { name: `${name}, ${fr.pinTypes.wreck}` });
// The group holding this test's pins: the other screen sizes' pairs may show in the same view.
const groupOf = (page: Page, pinId: string) =>
  page
    .locator(`.map-area .pin-group[data-pin-ids~="${pinId}"]`)
    .and(page.getByRole("button", { name: fr.map.group(2) }));

type Makers = {
  testSites: TestSites;
  testPins: { create: (token: string, pin: TestPin) => Promise<string> };
};

// Two pins a few metres apart, on a test site of their own: their names, the first one's id and a view on them.
async function makePair({ testSites, testPins }: Makers, token: string, size: Size) {
  const stamp = Date.now();
  const at = GROUP_SPOTS[size];
  const site = { name: `Groupe ${size} ${stamp}`, at: { e: at.e, n: at.n + 300 } };
  const siteId = await testSites.create(token, site);
  const names = [`Groupe A ${size} ${stamp}`, `Groupe B ${size} ${stamp}`] as const;
  const idA = await testPins.create(token, { name: names[0], type: "wreck", at, siteId });
  const east = { e: at.e + APART_M, n: at.n };
  await testPins.create(token, { name: names[1], type: "wreck", at: east, siteId });
  return { names, idA, view: viewLink(viewAt(at, 15)) };
}

test("merges pins that overlap into one marker, which zooms in until they come apart", async ({
  browser,
  page,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "e");
  try {
    const { names, idA, view } = await makePair(
      { testSites, testPins },
      diver.token,
      sizeOf(testInfo),
    );
    await page.goto(view);
    await expect(groupOf(page, idA)).toHaveText("2");
    for (const name of names) await expect(markerOf(page, name)).toHaveCount(0);

    await groupOf(page, idA).click();
    for (const name of names) await expect(markerOf(page, name)).toBeVisible();
    await expect(groupOf(page, idA)).toHaveCount(0);
  } finally {
    await diver.close();
  }
});

test("keeps the chosen pin out of its group, and gives the keyboard to the group once let go", async ({
  browser,
  page,
  testSites,
  testPins,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "e");
  try {
    const { names, idA, view } = await makePair(
      { testSites, testPins },
      diver.token,
      sizeOf(testInfo),
    );
    await page.goto(`${view}&pin=${idA}`);
    await expect(markerOf(page, names[0])).toHaveAttribute("data-selected", "true");
    await expect(markerOf(page, names[1])).toBeVisible();
    await expect(groupOf(page, idA)).toHaveCount(0);

    await chosenPinOf(page).getByRole("button", CLOSE_SHEET).click();
    await expect(groupOf(page, idA)).toBeFocused();
  } finally {
    await diver.close();
  }
});
