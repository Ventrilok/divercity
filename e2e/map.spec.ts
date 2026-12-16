import { expect, test, type Page } from "@playwright/test";
import { supabaseEnv } from "./supabase";
import { expectLakeTilesServed } from "./tiles";

const CREDIT = "Source : Office fédéral de topographie swisstopo";
const COLOUR_TILE = "ch.swisstopo.pixelkarte-farbe/default/current/3857";
const CENTRE_TILE = `${COLOUR_TILE}/15/17009/11531.jpeg`;
const ALLOWED_HOSTS = new Set(["localhost", "wmts.geo.admin.ch"]);

function waitForCentreTile(page: Page) {
  return page.waitForResponse(
    (response) => response.url().includes(CENTRE_TILE) && response.status() === 200,
  );
}

// Only z15 counts: MapLibre also loads lower-zoom parent tiles with smaller columns.
function colourZ15Column(url: string): number | null {
  const match = url.match(/pixelkarte-farbe\/default\/current\/3857\/15\/(\d+)\/\d+\.jpeg/);
  return match?.[1] ? Number(match[1]) : null;
}

test.beforeEach(async ({ request }) => {
  await expectLakeTilesServed(request);
});

test("opens on Boudry at zoom 14", async ({ page }) => {
  const centreTile = waitForCentreTile(page);
  await page.goto("/");
  await centreTile;
});

test("shows the swisstopo credit", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(CREDIT)).toBeVisible();
});

test("keeps the credit visible after the map moves", async ({ page }) => {
  const columnsBeforeDrag: number[] = [];
  page.on("request", (request) => {
    const column = colourZ15Column(request.url());
    if (column !== null) columnsBeforeDrag.push(column);
  });

  const centreTile = waitForCentreTile(page);
  await page.goto("/");
  await centreTile;

  // Without this, tiles still loading make the baseline too low and the test could pass without the map moving.
  await page.waitForLoadState("networkidle");

  const viewport = page.viewportSize();
  if (!viewport) throw new Error("The viewport size is not set");
  const centreX = viewport.width / 2;
  const centreY = viewport.height / 2;
  const highestColumnBefore = Math.max(...columnsBeforeDrag);

  // A 300 px drag is wider than one 256 px tile column: a new column to the right must load.
  const newColumn = page.waitForRequest((request) => {
    const column = colourZ15Column(request.url());
    return column !== null && column > highestColumnBefore;
  });
  await page.mouse.move(centreX, centreY);
  await page.mouse.down();
  await page.mouse.move(centreX - 300, centreY, { steps: 10 });
  await page.mouse.up();
  await newColumn;

  await expect(page.getByText(CREDIT)).toBeVisible();
});

test("loads without errors", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });

  const centreTile = waitForCentreTile(page);
  await page.goto("/");
  await centreTile;

  await page.waitForLoadState("networkidle");

  expect(problems).toEqual([]);
});

test("contacts no other service than swisstopo and the pins database", async ({ page }) => {
  const databaseHost = new URL(supabaseEnv().url).hostname;
  const allowedHosts = new Set([...ALLOWED_HOSTS, databaseHost]);
  const hosts = new Set<string>();
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol === "http:" || url.protocol === "https:") hosts.add(url.hostname);
  });

  const centreTile = waitForCentreTile(page);
  await page.goto("/");
  await centreTile;

  await page.waitForLoadState("networkidle");

  expect([...hosts].filter((host) => !allowedHosts.has(host))).toEqual([]);
  expect(hosts.has(databaseHost)).toBe(true);
});

test("draws the lake isobaths with their labels", async ({ page }) => {
  const isobaths = page.waitForResponse(
    (response) =>
      response.url().endsWith("/tiles/neuchatel/isobaths.pmtiles") &&
      [200, 206].includes(response.status()),
  );
  const depth = page.waitForResponse(
    (response) =>
      response.url().endsWith("/tiles/neuchatel/depth.pmtiles") &&
      [200, 206].includes(response.status()),
  );
  // MapLibre only asks for glyphs when it has labels to place.
  const glyphs = page.waitForResponse(
    (response) =>
      response.url().endsWith("/fonts/NotoSans-Regular/0-255.pbf") && response.status() === 200,
  );
  await page.goto("/?view=bathymetry");
  await isobaths;
  await depth;
  await glyphs;
});
