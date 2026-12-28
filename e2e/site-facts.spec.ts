import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openSavedCard } from "./panel";
import { chooseAdd } from "./placement";
import { viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { siteIdByName, siteStateOf } from "./sites-api";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

// On Lake Neuchâtel off Concise, between the sites of the water body's tests; one per screen size.
const SPOTS = {
  phone: { e: 2_546_750, n: 1_188_250 },
  tablet: { e: 2_548_250, n: 1_189_750 },
  desktop: { e: 2_549_750, n: 1_191_250 },
} satisfies Record<string, Lv95>;
const words = fr.sites.facts;

const formOf = (page: Page) => page.locator(".site-form");
const noteOf = (page: Page, label: string) => formOf(page).getByLabel(label, { exact: true });
const levelOf = (page: Page, name: string) =>
  formOf(page).getByRole("radio", { name, exact: true });
const save = (page: Page) => formOf(page).getByRole("button", { name: fr.sites.save }).click();

test("fills in a new site's facts with the keyboard alone, none being required", async ({
  browser,
  request,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Infos ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(SPOTS[size], 15)));
    await expectReadyAsDiver(page);
    await chooseAdd(page, fr.add.site);
    await noteOf(page, fr.sites.name).fill(name);

    const ways = formOf(page).getByRole("group", { name: words.wayIn });
    await ways.getByRole("checkbox", { name: words.fromShore }).focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab");
    await expect(ways.getByRole("checkbox", { name: words.byBoat })).toBeFocused();
    await page.keyboard.press("Space");

    // One stop for the four levels, on « Je ne sais pas »; the arrows choose.
    await page.keyboard.press("Tab");
    await expect(levelOf(page, words.levelUnknown)).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(levelOf(page, words.levels.advanced.name)).toBeChecked();
    for (const { name: level, definition } of Object.values(words.levels)) {
      await expect(levelOf(page, level)).toHaveAccessibleDescription(definition);
    }

    await page.keyboard.press("Tab");
    await expect(noteOf(page, words.accessNote)).toBeFocused();
    await page.keyboard.type("Parking payant.");
    for (const label of [words.entryNote, words.dangers]) {
      await page.keyboard.press("Tab");
      await expect(noteOf(page, label)).toBeFocused();
    }
    await save(page);

    await openSavedCard(page, name);
    const id = await siteIdByName(request, diver.token, name);
    expect((await siteStateOf(request, diver.token, id)).facts).toEqual({
      from_shore: true,
      by_boat: true,
      level: "advanced",
      access_note: "Parking payant.",
      entry_note: "",
      dangers: "",
    });
  } finally {
    await siteIdByName(request, diver.token, name).then(
      (id) => testSites.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});
