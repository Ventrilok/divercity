import { expect, type APIRequestContext } from "@playwright/test";

const TILE_FILES = ["depth.pmtiles", "isobaths.pmtiles"];

export async function expectLakeTilesServed(request: APIRequestContext): Promise<void> {
  for (const file of TILE_FILES) {
    const response = await request.head(`/tiles/neuchatel/${file}`);
    expect(
      response.ok(),
      `public/tiles/neuchatel/${file} is missing: run the pipeline with --out public/tiles/neuchatel`,
    ).toBe(true);
  }
}
