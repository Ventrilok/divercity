import type { Page } from "@playwright/test";
import { de } from "../src/i18n/de";
import { fr } from "../src/i18n/fr";
import { wgs84ToLv95 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { expectNothingCutOff, sheetOf, showWholeSheet } from "./panel";
import { viewAt, viewLink } from "./pointer";
import { expectSupabaseRunning } from "./supabase";

// In the canton of Bern, away from the other tests' sites; and in Évian, on the French shore.
const IN_SWITZERLAND = {
  phone: { e: 2_608_000, n: 1_184_000 },
  tablet: { e: 2_608_000, n: 1_187_000 },
  desktop: { e: 2_608_000, n: 1_190_000 },
};
const IN_FRANCE = {
  phone: wgs84ToLv95({ lat: 46.402, lon: 6.58 }),
  tablet: wgs84ToLv95({ lat: 46.402, lon: 6.59 }),
  desktop: wgs84ToLv95({ lat: 46.402, lon: 6.6 }),
};

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const callsIn = (page: Page) => sheetOf(page).locator('a[href^="tel:"]');

test("gives the numbers of the site's country, to call with a press", async ({
  browser,
  page,
  testSites,
}, testInfo) => {
  const size = sizeOf(testInfo);
  const stamp = `${size} ${Date.now()}`;
  const owner = await openAsDiver(browser, testInfo, "e");
  await owner.close();
  const { services } = fr.sites.emergency;
  for (const { name, at, calls } of [
    {
      name: `Suisse ${stamp}`,
      at: IN_SWITZERLAND[size],
      calls: [`144 ${services["144"]}`, `1414 ${services["1414"]}`],
    },
    { name: `France ${stamp}`, at: IN_FRANCE[size], calls: [`112 ${services["112"]}`] },
  ]) {
    const id = await testSites.create(owner.token, { name, at });
    await page.goto(`${viewLink(viewAt(at, 16))}&site=${id}`);
    await showWholeSheet(page, name);
    await expect(callsIn(page)).toHaveText(calls);
    for (const call of calls) {
      await expect(sheetOf(page).getByRole("link", { name: call, exact: true })).toHaveAttribute(
        "href",
        `tel:${call.split(" ")[0]}`,
      );
    }
  }

  await page.addInitScript(() => localStorage.setItem("divercity.language", "de"));
  if (size === "phone") await page.setViewportSize({ width: 360, height: 640 });
  await page.reload();
  await showWholeSheet(page, `France ${stamp}`);
  await expect(callsIn(page)).toHaveText([`112 ${de.sites.emergency.services["112"]}`]);
  await expectNothingCutOff(page);
});
