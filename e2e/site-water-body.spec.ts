import type { Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { wgs84ToLv95, type Lv95 } from "../src/lib/coords";
import { parsePosition } from "../src/lib/parse-position";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { openSavedCard, showWholeSheet } from "./panel";
import { optionsOf, pickIn } from "./pick-list";
import { chooseAdd, mapReaches } from "./placement";
import { viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { siteIdByName, siteStateOf } from "./sites-api";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const LAKES = /\/rest\/v1\/lakes\?/;
// The Supabase client retries a failed read with growing pauses, and the form gives up after 10 seconds.
const FAILED = { timeout: 20_000 };
// On Lake Neuchâtel off Concise, away from every other test's sites; one per screen size, as the sizes run together.
const SPOTS = {
  phone: { e: 2_546_000, n: 1_187_500 },
  tablet: { e: 2_547_500, n: 1_189_000 },
  desktop: { e: 2_549_000, n: 1_190_500 },
} satisfies Record<string, Lv95>;
// In the middle of the Rotsee, and in Bern, off every mapped lake.
const ROTSEE_AT = "47.0700, 8.3150";
const BERN = "46.9480, 7.4474";
const ROTSEE =
  "0103000020E610000001000000050000009D398FC09C962040576720CB258747401D84A730D5962040854669FB998A474072A469E40EAB20407873E31D908A4740A9B2EED8D3AA2040BCBEDCEE1B8747409D398FC09C962040576720CB25874740";

// The migrations only hold Lake Neuchâtel: two water bodies are added to the browser's list, that the database does
// not have.
async function serveLakes(page: Page) {
  await page.unroute(LAKES);
  await page.route(LAKES, async (route) => {
    const response = await route.fetch();
    const read = (await response.json()) as { id: string }[];
    const json = [
      ...read.filter(({ id }) => id === "neuchatel"),
      {
        id: "rotsee-essai",
        name: "Rotsee",
        kind: "lake",
        tiles_url: "/tiles/neuchatel",
        bounds: ROTSEE,
      },
      { id: "orbe-essai", name: "L'Orbe", kind: "river", tiles_url: null, bounds: null },
    ];
    await route.fulfill({ json });
  });
}

const formOf = (page: Page) => page.locator(".site-form");
const fieldOf = (page: Page) =>
  formOf(page).getByRole("combobox", { name: fr.sites.lake, exact: true });
const adviceOf = (page: Page) => formOf(page).getByRole("status");
const expectToChoose = async (page: Page) => {
  await expect(fieldOf(page)).toHaveValue("");
  await expect(fieldOf(page)).toHaveAttribute("placeholder", fr.sites.lakeToChoose);
};
const save = (page: Page) => formOf(page).getByRole("button", { name: fr.sites.save }).click();

// The map jumps to the position, which empties the field of anything typed before it gets there.
async function typePosition(page: Page, position: string) {
  const at = parsePosition(position);
  if (!at) throw new Error(`Not a position: ${position}`);
  const field = formOf(page).getByLabel(fr.position.label, { exact: true });
  await field.fill(position);
  await field.press("Enter");
  await mapReaches(page, wgs84ToLv95(at));
}

async function startNewSite(page: Page, at: Lv95, name: string) {
  await page.goto(viewLink(viewAt(at, 15)));
  await expectReadyAsDiver(page);
  await chooseAdd(page, fr.add.site);
  await formOf(page).getByLabel(fr.sites.name).fill(name);
}

// The keyboard opens the site, as another label may cover its own.
async function editSite(page: Page, at: Lv95, name: string) {
  await page.goto(viewLink(viewAt(at, 15)));
  await expectReadyAsDiver(page);
  await page.locator(".map-area").getByRole("button", { name, exact: true }).press("Enter");
  await showWholeSheet(page, name);
  await page.locator(".site-sheet").getByRole("button", { name: fr.pins.edit }).click();
}

test("suggests a new site's water body as the map moves, until the diver chooses", async ({
  browser,
  request,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Plan ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await serveLakes(page);
    await startNewSite(page, SPOTS[size], name);
    await expect(fieldOf(page)).toHaveValue("Lac de Neuchâtel");
    await expect(adviceOf(page)).toHaveText(fr.sites.lakeSuggested);

    await typePosition(page, ROTSEE_AT);
    await expect(fieldOf(page)).toHaveValue("Rotsee");
    // Off every mapped lake, « Enregistrer » sends nothing until the diver chooses.
    await typePosition(page, BERN);
    await expectToChoose(page);
    await expect(adviceOf(page)).toHaveText(fr.sites.lakeMissing);
    await save(page);
    await expect(fieldOf(page)).toBeFocused();
    await expect(formOf(page)).toBeVisible();

    // Chosen, it stays; a line says that the entry has come onto another lake.
    await pickIn(fieldOf(page), fr.sites.lakeNotListed);
    await expect(adviceOf(page)).toBeEmpty();
    await typePosition(page, ROTSEE_AT);
    await expect(adviceOf(page)).toHaveText(fr.sites.lakeElsewhere("Rotsee"));
    await expect(fieldOf(page)).toHaveValue(fr.sites.lakeNotListed);
    await save(page);
    await openSavedCard(page, name);
    const id = await siteIdByName(request, diver.token, name);
    expect((await siteStateOf(request, diver.token, id)).lakeId).toBeNull();
  } finally {
    await siteIdByName(request, diver.token, name).then(
      (id) => testSites.track(diver.token, id),
      () => undefined,
    );
    await diver.close();
  }
});

test("finds a water body by typing, and only lets the diver choose one of the list", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  const field = fieldOf(page);
  const offered = optionsOf(field);
  const { lakeNotListed } = fr.sites;
  try {
    await serveLakes(page);
    await startNewSite(page, SPOTS[sizeOf(testInfo)], "Recherche");
    await expect(field).toHaveValue("Lac de Neuchâtel");
    await field.click();
    await expect(offered).toHaveText(["Lac de Neuchâtel", "Rotsee", "L'Orbe", lakeNotListed]);
    await expect(page.locator(".pick-list-group")).toHaveText(["Lacs", "Rivières"]);

    // The list is whole on the screen, above the form's buttons.
    await expect(formOf(page).locator(".pick-list-drop")).toBeInViewport({ ratio: 1 });

    // Typed without choosing, then left: the water body stays as it was.
    await page.keyboard.type("zzz");
    await expect(offered).toHaveText([lakeNotListed]);
    await field.press("Enter");
    await expect(formOf(page)).toBeVisible();
    await field.press("Tab");
    await expect(field).toHaveValue("Lac de Neuchâtel");
    await expect(offered).toHaveCount(0);

    // Accents and capitals do not matter; Enter takes the first found, and does not save the site.
    await field.fill("ROTS");
    await expect(offered).toHaveText(["Rotsee", lakeNotListed]);
    await field.press("Enter");
    await expect(field).toHaveValue("Rotsee");
    await expect(field).toBeFocused();
    await expect(adviceOf(page)).toBeEmpty();

    // The arrows, then Escape, which closes the list and not the form.
    await field.press("ArrowDown");
    await field.press("ArrowDown");
    await field.press("Enter");
    await expect(field).toHaveValue("L'Orbe");
    await field.press("ArrowDown");
    await field.press("Escape");
    await expect(offered).toHaveCount(0);
    await expect(formOf(page)).toBeVisible();
  } finally {
    await diver.close();
  }
});

test("asks for another water body when the chosen one is gone, and keeps what was typed", async ({
  browser,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `Disparu ${size} ${Date.now()}`;
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await serveLakes(page);
    await startNewSite(page, SPOTS[size], name);
    await pickIn(fieldOf(page), "L'Orbe");
    // From now on the list comes from the database, which does not have that river.
    await page.unroute(LAKES);
    await save(page);
    await expect(formOf(page).getByRole("alert")).toHaveText(fr.sites.unknownLake);
    await expectToChoose(page);
    await expect(formOf(page).getByLabel(fr.sites.name)).toHaveValue(name);
  } finally {
    await diver.close();
  }
});

test("keeps an existing site's water body, none or the one chosen, the list read or not", async ({
  browser,
  request,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const name = `À classer ${size} ${Date.now()}`;
  const at = SPOTS[size];
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  const sheet = page.locator(".site-sheet");
  const describe = async (words: string) => {
    await formOf(page).getByLabel(fr.sites.description).fill(words);
    await save(page);
    await expect(sheet.locator(".pin-note")).toHaveText(words);
  };
  try {
    const id = await testSites.create(diver.token, { name, at });
    const lakeId = async () => (await siteStateOf(request, diver.token, id)).lakeId;
    await editSite(page, at, name);
    await expectToChoose(page);
    await expect(adviceOf(page)).toBeEmpty();
    await describe("Ponton.");
    expect(await lakeId()).toBeNull();

    await sheet.getByRole("button", { name: fr.pins.edit }).click();
    await pickIn(fieldOf(page), "Lac de Neuchâtel");
    await save(page);
    await expect(sheet.locator(".pin-type")).toHaveText(`${fr.sites.kind}, Lac de Neuchâtel`);
    expect(await lakeId()).toBe("neuchatel");

    await page.route(LAKES, (route) => route.abort());
    await editSite(page, at, name);
    await expect(adviceOf(page)).toHaveText(fr.sites.lakesUnread, FAILED);
    await describe("Plage.");
    expect(await lakeId()).toBe("neuchatel");
    await sheet.getByRole("button", { name: fr.pins.edit }).click();
    await page.unroute(LAKES);
    await formOf(page).getByRole("button", { name: fr.pins.retry }).click();
    await expect(fieldOf(page)).toHaveValue("Lac de Neuchâtel");
  } finally {
    await diver.close();
  }
});
