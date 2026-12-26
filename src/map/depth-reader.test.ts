import { describe, expect, it, vi } from "vitest";
import { createDepthReader, FAILED_TILE_RETRY_MS, type TileImage } from "./depth-reader";

const SIZE_PX = 512;
const DEEP = { lon: 6.879078, lat: 46.947017 };

function makeDeepTile(): TileImage {
  const data = new Uint8ClampedArray(SIZE_PX * SIZE_PX * 4);
  for (let pixel = 0; pixel < SIZE_PX * SIZE_PX; pixel++) {
    data.set([1, 134, 160, 255], pixel * 4);
  }
  data.set([1, 129, 226, 255], (443 * SIZE_PX + 152) * 4);
  return { data, width: SIZE_PX };
}

const deepTile = makeDeepTile();

describe("createDepthReader", () => {
  it("reads the depth of the z16 pixel under the point", async () => {
    const loadTile = vi.fn(async () => deepTile);
    expect(await createDepthReader(loadTile)(DEEP)).toBe(121.4);
    expect(loadTile).toHaveBeenCalledWith(16, 34020, 23064);
  });

  it("gives no depth where the pixel holds 0 m", async () => {
    expect(await createDepthReader(async () => deepTile)({ lon: 6.8785, lat: 46.9475 })).toBeNull();
  });

  it("first load fails, immediate read: failed again with no new request", async () => {
    const loadTile = vi.fn(async () => {
      throw new Error("tile unavailable");
    });
    const read = createDepthReader(loadTile);
    expect(await read(DEEP)).toBe("failed");
    expect(await read(DEEP)).toBe("failed");
    expect(loadTile).toHaveBeenCalledTimes(1);
  });

  it("requests a failed tile again after the retry delay and reads the depth", async () => {
    let nowMs = 0;
    const loadTile = vi
      .fn<() => Promise<TileImage>>()
      .mockRejectedValueOnce(new Error("4G drop"))
      .mockResolvedValue(deepTile);
    const read = createDepthReader(loadTile, () => nowMs);
    expect(await read(DEEP)).toBe("failed");
    nowMs = FAILED_TILE_RETRY_MS - 1;
    expect(await read(DEEP)).toBe("failed");
    expect(loadTile).toHaveBeenCalledTimes(1);
    nowMs = FAILED_TILE_RETRY_MS;
    expect(await read(DEEP)).toBe(121.4);
    expect(loadTile).toHaveBeenCalledTimes(2);
  });

  it("gives no depth outside the tiles of the file", async () => {
    expect(await createDepthReader(async () => null)(DEEP)).toBeNull();
  });

  it("says the read failed when the tile cannot be loaded", async () => {
    const failing = async () => {
      throw new Error("404");
    };
    expect(await createDepthReader(failing)(DEEP)).toBe("failed");
  });

  it("loads each tile once", async () => {
    const loadTile = vi.fn(async () => deepTile);
    const read = createDepthReader(loadTile);
    await Promise.all([read(DEEP), read(DEEP)]);
    expect(loadTile).toHaveBeenCalledTimes(1);
  });
});
