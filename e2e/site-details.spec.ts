import type { Page } from "@playwright/test";
import { de } from "../src/i18n/de";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { expectNothingCutOff, sheetOf, showWholeSheet } from "./panel";
import { servePlaces } from "./places";
import { viewAt, viewLink } from "./pointer";
import { expectReadyAsDiver } from "./session";
import { expectSupabaseRunning } from "./supabase";

// Off every lake, 5 km east of icon-row.spec.ts: no form of another test offers this site.
const SITE_AT = {
  phone: { e: 2_605_000, n: 1_184_000 },
  tablet: { e: 2_605_000, n: 1_187_000 },
  desktop: { e: 2_605_000, n: 1_190_000 },
};
const WEB_ADDRESS = "https://www.audetat.net/a";
// The parts of a site's sheet, top to bottom, for a diver.
const PARTS = [
  "h3",
  ".sheet-actions",
  ".pin-note",
  ".sheet-tile-depth",
  "ul.sheet-info:has(.pin-fact-position)",
  ".site-calls",
  ".pin-remove-link",
];

const titlesIn = (page: Page) => sheetOf(page).getByRole("heading", { level: 4 });

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

test("lays out a site's sheet as a pin's, every control in reach of the keyboard", async ({
  browser,
  page: visitor,
  testSites,
  testPins,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const at = SITE_AT[size];
  const stamp = `${size} ${Date.now()}`;
  const name = `Donaudampfschifffahrtsgesellschaftskapitän ${stamp}`;
  const long = `https://${"lange-adresse.".repeat(8)}example.ch/`;
  const description = `<b>Plan</b> (www.audetat.net/a) ${long}`;
  const diver = await openAsDiver(browser, testInfo, "f");
  try {
    const { page } = diver;
    const siteId = await testSites.create(diver.token, { name, at, description });
    const address = `${viewLink(viewAt(at, 16))}&site=${siteId}`;
    const pin = { name: `Au fond ${stamp}`, type: "wreck", at, depthM: 31.2 } as const;
    await testPins.create(diver.token, { ...pin, siteId });
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await servePlaces(page, () => []);
    await page.goto(address);
    await expectReadyAsDiver(page);
    await showWholeSheet(page, name);
    const sheet = sheetOf(page);
    await expect(sheet.locator(".pin-remove-link")).toBeVisible();
    const tops = await Promise.all(
      PARTS.map(async (part) => (await sheet.locator(part).boundingBox())?.y ?? NaN),
    );
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(tops).not.toContain(NaN);
    await expect(titlesIn(page)).toHaveText([
      fr.sites.description,
      fr.sites.gettingThere,
      fr.sites.emergency.title,
    ]);
    await expect(sheet.locator(".sheet-tile-label")).toHaveText([
      fr.sites.deepestPin,
      fr.pins.title,
    ]);

    await expect(sheet.locator(".pin-note")).toHaveText(description);
    const link = (control: string) => sheet.getByRole("link", { name: control, exact: true });
    const button = (control: string) => sheet.getByRole("button", { name: control, exact: true });
    await expect(link(WEB_ADDRESS)).toHaveAttribute("rel", "nofollow ugc noopener noreferrer");

    await expect(sheet.getByRole("heading", { level: 3, name })).toBeFocused();
    for (const control of [
      button(fr.pins.close),
      link(fr.sites.directions),
      button(fr.pins.edit),
      button(fr.pins.move),
      link(WEB_ADDRESS),
      link(long),
      link(fr.sites.pinCount(1)),
      button(fr.position.copy),
      link(`144 ${fr.sites.emergency.services["144"]}`),
      link(`1414 ${fr.sites.emergency.services["1414"]}`),
      button(fr.pins.remove),
    ]) {
      await page.keyboard.press("Tab");
      await expect(control).toBeFocused();
    }
    await button(fr.position.copy).click();
    await expect(button(fr.position.copied)).toBeVisible();
    const shown = await sheet.locator(".pin-fact-position").textContent();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shown);
    await expectNothingCutOff(page);

    // In German, on a small phone's width below the map.
    await visitor.addInitScript(() => localStorage.setItem("divercity.language", "de"));
    if (size === "phone") await visitor.setViewportSize({ width: 360, height: 640 });
    await visitor.goto(address);
    await showWholeSheet(visitor, name);
    await expect(titlesIn(visitor)).toHaveText([
      de.sites.description,
      de.sites.gettingThere,
      de.sites.emergency.title,
    ]);
    await expect(sheetOf(visitor).getByText(de.pins.signInToEdit)).toBeVisible();
    await expectNothingCutOff(visitor);
  } finally {
    await diver.close();
  }
});
