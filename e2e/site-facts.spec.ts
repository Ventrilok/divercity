import type { Page } from "@playwright/test";
import { de } from "../src/i18n/de";
import { fr } from "../src/i18n/fr";
import type { Lv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { expectNothingCutOff, openSavedCard, sheetOf, showWholeSheet } from "./panel";
import { chooseAdd } from "./placement";
import { servePlaces } from "./places";
import { viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { siteIdByName, siteStateOf, updateSiteAs } from "./sites-api";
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
// By its role: the label around a field also holds the text it opened with.
const noteOf = (page: Page, name: string) =>
  formOf(page).getByRole("textbox", { name, exact: true });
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

test("saves one fact alone, and tells a diver whose site changed meanwhile", async ({
  browser,
  request,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Dangers ${size} ${Date.now()}`;
  const other = await openAsDiver(browser, testInfo, "c");
  const id = await testSites.create(other.token, { name, at: SPOTS[size], lakeId: "neuchatel" });
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  const edit = page.locator(".site-sheet").getByRole("button", { name: fr.pins.edit });
  const dangers = async () => (await siteStateOf(request, diver.token, id)).facts["dangers"];
  try {
    await page.goto(viewLink(viewAt(SPOTS[size], 15)));
    await expectReadyAsDiver(page);
    // The keyboard opens the site, as another label may cover its own.
    await page.locator(".map-area").getByRole("button", { name, exact: true }).press("Enter");
    await showWholeSheet(page, name);
    await edit.click();
    await noteOf(page, words.dangers).fill("Passage de bateaux.");
    await save(page);
    await expect(edit).toBeVisible();
    expect(await dangers()).toBe("Passage de bateaux.");

    await edit.click();
    await updateSiteAs(request, other.token, id, { dangers: "Filets." });
    await levelOf(page, words.levels.beginner.name).check();
    await save(page);
    await expect(formOf(page).getByRole("alert")).toHaveText(fr.sites.conflict);
    await expect(levelOf(page, words.levels.beginner.name)).toBeChecked();
    expect(await dangers()).toBe("Filets.");

    // Saving again keeps both divers' changes.
    await expect(noteOf(page, words.dangers)).toHaveValue("Filets.");
    await save(page);
    await expect(edit).toBeVisible();
    const { facts } = await siteStateOf(request, diver.token, id);
    expect(facts).toMatchObject({ level: "beginner", dangers: "Filets." });
  } finally {
    await diver.close();
    await other.close();
  }
});

test("shows a visitor the facts of a site, a diver's text as typed, and nothing for a site with none", async ({
  browser,
  page,
  request,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Accès ${size} ${Date.now()}`;
  const owner = await openAsDiver(browser, testInfo, "c");
  await owner.close();
  const id = await testSites.create(owner.token, { name, at: SPOTS[size] });
  const address = `${viewLink(viewAt(SPOTS[size], 16))}&site=${id}`;
  const titles = sheetOf(page).getByRole("heading", { level: 4 });
  const facts = sheetOf(page).locator(".site-fact");
  await servePlaces(page, () => []);
  await page.goto(address);
  await showWholeSheet(page, name);
  await expect(titles).toHaveText([fr.sites.gettingThere, fr.sites.emergency.title]);
  await expect(facts).toHaveCount(0);

  const typed = `<script>document.title = "x"</script>\n<b>Filets</b> ${"très-long".repeat(20)}`;
  await updateSiteAs(request, owner.token, id, {
    from_shore: true,
    by_boat: true,
    level: "intermediate",
    access_note: "Parking payant.",
    entry_note: "À gauche du ponton.",
    dangers: typed,
  });
  // In German on a small phone's width; the divers' texts stay in their language.
  for (const { sites } of [fr, de]) {
    await page.goto(address);
    await showWholeSheet(page, name);
    await expect(titles).toHaveText([sites.gettingThere, sites.divingHere, sites.emergency.title]);
    await expect(facts.locator(".pin-label")).toHaveText([
      sites.facts.accessNote,
      sites.facts.level,
      sites.facts.wayIn,
      sites.facts.dangers,
    ]);
    const { definition } = sites.facts.levels.intermediate;
    await expect(sheetOf(page).getByText(definition)).toBeHidden();
    await sheetOf(page).locator("summary").press("Enter");
    await expect(sheetOf(page).getByText(definition)).toBeVisible();
    const notes = facts.locator(".pin-note");
    await expect(notes).toHaveText(["Parking payant.", "À gauche du ponton.", typed]);
    expect(await notes.last().innerText()).toBe(typed);
    await expect(notes.locator("b, script")).toHaveCount(0);
    await expectNothingCutOff(page);
    await page.addInitScript(() => localStorage.setItem("divercity.language", "de"));
    if (size === "phone") await page.setViewportSize({ width: 360, height: 640 });
  }
});
