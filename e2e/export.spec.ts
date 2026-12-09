import type { Download, Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { lv95ToWgs84 } from "../src/lib/coords";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { STACK } from "./spots";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

async function readDownload(download: Download): Promise<string> {
  // ignoreBOM keeps the byte-order mark in the text so the test can check it.
  const decoder = new TextDecoder("utf-8", { ignoreBOM: true });
  let text = "";
  for await (const chunk of await download.createReadStream()) {
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

// Prepares a hazard and a wreck, then keeps only the hazards on screen.
async function prepareShownHazard(
  page: Page,
  stamp: string,
  create: (pin: { name: string; type: "hazard" | "wreck" }) => Promise<void>,
) {
  const hazard = `Export danger ${stamp}`;
  const wreck = `Export épave ${stamp}`;
  await create({ name: hazard, type: "hazard" });
  await create({ name: wreck, type: "wreck" });
  // The export sits at the foot of the pins page and takes the pins its filter shows.
  await page.goto("/boudry-plage/epingles");
  const table = page.locator(".pins-table");
  await expect(table.getByText(hazard, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: new RegExp(`^${fr.filters.type}`) }).click();
  const types = page.locator(".type-filter-list");
  for (const [type, label] of Object.entries(fr.pinTypes)) {
    if (type !== "hazard") await types.getByRole("checkbox", { name: label }).uncheck();
  }
  await page.keyboard.press("Escape");
  await expect(table.getByText(wreck, { exact: true })).toHaveCount(0);
  return { panel: page.getByRole("main"), hazard, wreck };
}

test("exports the shown pins as CSV", async ({ browser, page, testPins }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "c");
  try {
    const { panel, hazard, wreck } = await prepareShownHazard(
      page,
      `${sizeOf(testInfo)} ${Date.now()}`,
      async (pin) => {
        await testPins.create(diver.token, {
          ...pin,
          at: STACK,
          depthM: 8,
          depthSource: "measured",
          note: "Chaîne",
        });
      },
    );
    const downloading = page.waitForEvent("download");
    await panel.getByRole("button", { name: fr.export.csv }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/^divercity-boudry-\d{4}-\d{2}-\d{2}\.csv$/);
    const text = await readDownload(download);
    expect(text.startsWith("﻿nom;type;profondeur_m;")).toBe(true);
    const lines = text.split("\r\n");
    expect(lines.some((line) => line.startsWith(`${hazard};Danger;8,0;Mesurée en plongée;`))).toBe(
      true,
    );
    expect(lines.some((line) => line.startsWith(`Export épave`))).toBe(false);
    expect(text).not.toContain(wreck);
  } finally {
    await diver.close();
  }
});

test("exports the shown pins as GeoJSON", async ({ browser, page, testPins }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "c");
  try {
    const { panel, hazard, wreck } = await prepareShownHazard(
      page,
      `${sizeOf(testInfo)} ${Date.now()}`,
      async (pin) => {
        await testPins.create(diver.token, {
          ...pin,
          at: STACK,
          depthM: 8,
          depthSource: "measured",
          note: "Chaîne",
        });
      },
    );
    const downloading = page.waitForEvent("download");
    await panel.getByRole("button", { name: fr.export.geoJson }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/\.geojson$/);
    const parsed: {
      features: {
        geometry: { coordinates: number[] };
        properties: { name: string; type: string };
      }[];
    } = JSON.parse(await readDownload(download));
    const names = parsed.features.map((feature) => feature.properties.name);
    expect(names).not.toContain(wreck);
    const feature = parsed.features.find((candidate) => candidate.properties.name === hazard);
    expect(feature?.properties.type).toBe("hazard");
    const expected = lv95ToWgs84(STACK);
    const [lon = NaN, lat = NaN] = feature?.geometry.coordinates ?? [];
    expect(Math.abs(lon - expected.lon)).toBeLessThan(1e-6);
    expect(Math.abs(lat - expected.lat)).toBeLessThan(1e-6);
  } finally {
    await diver.close();
  }
});
