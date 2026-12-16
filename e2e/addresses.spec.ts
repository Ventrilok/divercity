import { expect, test } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { viewAt, viewLink } from "./pointer";
import { MEASURE } from "./spots";
import { viewChoice } from "./views";

test("leads the site's root and old links to the map", async ({ page }) => {
  const at = viewAt(MEASURE.centre, 17);
  await page.goto(`${viewLink(at, "national")}#keep`);
  await expect(page).toHaveURL(/\/boudry-plage\?lat=.+&view=national#keep$/);
  await expect(viewChoice(page, fr.views.national)).toBeChecked();
});

test("serves the page at a screen address, not for a missing file", async ({ request }) => {
  const screen = await request.get("/boudry-plage/epingles", { headers: { accept: "text/html" } });
  expect(screen.status()).toBe(200);
  expect(await screen.text()).toContain('<div id="root">');
  const missing = await request.get("/tiles/neuchatel/nothing.pmtiles", {
    headers: { accept: "text/html,*/*" },
  });
  expect(missing.status()).toBe(404);
});
