import { afterEach, expect, it, vi } from "vitest";
import { readDepth, registerLakes, retryDepths, tryDepth } from "./lake-depth";

// MapLibre needs a browser; the archives and their cache are the real ones.
vi.mock("./setup", () => ({ pmtilesProtocol: { add: () => undefined } }));

const POINT = { lat: 46.95, lon: 6.87 };

afterEach(() => vi.unstubAllGlobals());

it("asks for the depth file again only after a retry, once its first request failed", async () => {
  const fetchFile = vi.fn(() => Promise.reject(new Error("offline")));
  vi.stubGlobal("fetch", fetchFile);
  const lake = { id: "neuchatel", name: "Neuchâtel", tilesUrl: "/tiles/neuchatel", bounds: null };
  registerLakes([lake], "https://divercity.example");

  expect(await tryDepth(POINT)).toBe("failed");
  expect(await tryDepth(POINT)).toBe("failed");
  expect(fetchFile).toHaveBeenCalledTimes(1);

  retryDepths();
  expect(await tryDepth(POINT)).toBe("failed");
  expect(fetchFile).toHaveBeenCalledTimes(2);

  // The label under the cursor and the measure only know a depth or none.
  expect(await readDepth(POINT)).toBeNull();
});
