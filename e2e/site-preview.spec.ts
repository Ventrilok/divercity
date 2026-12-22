import { fr } from "../src/i18n/fr";
import { lv95ToWgs84 } from "../src/lib/coords";
import { directionsUrl } from "../src/lib/directions";
import { formatDepthM } from "../src/lib/format";
import { openAsDiver } from "./divers";
import { expect, test } from "./fixtures";
import { sheetOf } from "./panel";
import { viewAt, viewLink } from "./pointer";
import { catchShare } from "./share";
import { expectSupabaseRunning } from "./supabase";

// Open water on Lake Neuchâtel, 1.5 km east of sites.spec.ts's desktop site: a pointer is the desktop's alone.
const SITE_AT = { e: 2_562_500, n: 1_196_800 };
const PIN_SOUTH_M = 100;

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("shows a site's card under the pointer, whose icons act without opening the site, and opens it on a press", async ({
  browser,
  page,
  // Before the pins, so the site is removed after them.
  testSites,
  testPins,
}, testInfo) => {
  test.skip(!!testInfo.project.use.hasTouch, "A touch screen has no pointer resting on a label");
  const name = `Survol ${Date.now()}`;
  const owner = await openAsDiver(browser, testInfo, "e");
  await owner.close();
  const siteId = await testSites.create(owner.token, { name, at: SITE_AT });
  await testPins.create(owner.token, {
    name: `Sous ${name}`,
    type: "wreck",
    at: { e: SITE_AT.e, n: SITE_AT.n - PIN_SOUTH_M },
    depthM: 24.5,
    depthSource: "measured",
    siteId,
  });
  await catchShare(page, true);
  await page.goto(viewLink(viewAt(SITE_AT, 16)));
  const label = page.locator(`.site-marker[aria-label="${name}"]`);
  const card = page
    .locator(".pin-marker-wrap")
    .filter({ has: label })
    .locator(".pin-marker-preview");

  await label.hover();
  await expect(card).toBeVisible({ timeout: 2_000 });
  for (const text of [fr.sites.kind, name, "Lac de Neuchâtel", fr.sites.maxDepthLabel]) {
    await expect(card).toContainText(text);
  }
  await expect(card.locator(".card-depth")).toContainText(fr.sites.pinCount(1));
  await expect(card.locator(".card-depth")).toContainText(formatDepthM(24.5));
  const directions = card.getByRole("link", { name: fr.sites.directions, exact: true });
  await expect(directions).toHaveAttribute("href", directionsUrl(lv95ToWgs84(SITE_AT)));

  // The pointer crosses onto the card, which stays; its link icon shares the site and leaves it unopened.
  const title = await card.locator(".pin-summary-name").boundingBox();
  if (!title) throw new Error("The card shows no name");
  await page.mouse.move(title.x + title.width / 2, title.y + title.height / 2, { steps: 5 });
  await page.waitForTimeout(800);
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: fr.share.button, exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain(`site=${siteId}`);
  await expect(page.locator(".pins-panel")).toHaveCount(0);
  await expect(label).toHaveAttribute("data-selected", "false");

  // A press elsewhere on the card opens the site's whole sheet beside the map, at once.
  await card.locator(".pin-summary-name").click();
  await expect(sheetOf(page).getByRole("heading", { level: 3, name })).toBeFocused();
  await expect(page.locator(".pin-summary")).toHaveCount(0);
  await expect(card).toBeHidden();
});
