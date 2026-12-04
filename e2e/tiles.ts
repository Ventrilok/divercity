import { expect, type APIRequestContext } from "@playwright/test";

const TILE_FILES = ["depth.pmtiles", "isobaths.pmtiles"];

export async function expectBoudryTilesServed(request: APIRequestContext): Promise<void> {
  for (const file of TILE_FILES) {
    const response = await request.head(`/tiles/boudry/${file}`);
    expect(
      response.ok(),
      `public/tiles/boudry/${file} is missing: run the pipeline with --out public/tiles/boudry`,
    ).toBe(true);
  }
}
