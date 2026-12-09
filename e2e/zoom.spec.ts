import { expect, test, type Page } from "@playwright/test";
import { mapBox, screenPositionInView, viewAt, viewLink } from "./pointer";
import { DEPTH_POINTS } from "./spots";
import { expectBoudryTilesServed } from "./tiles";

const AT = viewAt(DEPTH_POINTS.deep, 20);
const VIEWS = ["bathymetry", "aerial", "national"];
const BASEMAP = "wmts.geo.admin.ch";
const OWN_TILES = "/tiles/boudry/";

test.beforeEach(async ({ request }) => {
  await expectBoudryTilesServed(request);
});

type TileWatch = { failed: string[]; served: string[] };

function watchTiles(page: Page): TileWatch {
  const watch: TileWatch = { failed: [], served: [] };
  const isTile = (url: string) => url.includes(BASEMAP) || url.includes(OWN_TILES);
  page.on("requestfailed", (request) => {
    const error = request.failure()?.errorText ?? "";
    // MapLibre aborts tiles that scroll out of view on purpose.
    if (isTile(request.url()) && !error.includes("ERR_ABORTED")) {
      watch.failed.push(`${request.url()} ${error}`);
    }
  });
  page.on("response", (response) => {
    if (!isTile(response.url())) return;
    if (response.status() >= 400) watch.failed.push(`${response.url()} ${response.status()}`);
    else watch.served.push(response.url());
  });
  return watch;
}

for (const view of VIEWS) {
  test(`zooms to 20 in the ${view} view, reads the depth and loads every tile`, async ({
    page,
  }) => {
    const tiles = watchTiles(page);
    await page.goto(viewLink(AT, view));
    await page.waitForLoadState("networkidle");
    await expect.poll(() => new URL(page.url()).searchParams.get("zoom")).toBe("20.0");

    const { x, y } = screenPositionInView(DEPTH_POINTS.deep, await mapBox(page), AT);
    if (test.info().project.use.hasTouch) {
      await page.touchscreen.tap(x, y);
    } else {
      await page.mouse.move(x, y);
    }
    const readout = page.getByRole("region", { name: "Lecture de la profondeur" });
    await expect(readout.locator(".depth-readout-value")).toHaveText("121,4 m");

    await page.waitForLoadState("networkidle");
    expect(tiles.failed).toEqual([]);
    expect(tiles.served.filter((url) => url.includes(BASEMAP)).length).toBeGreaterThan(0);
    if (view !== "national") {
      expect(tiles.served.filter((url) => url.includes(OWN_TILES)).length).toBeGreaterThan(0);
    }
  });
}
