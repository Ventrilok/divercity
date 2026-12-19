import type { Bounds } from "../lib/bounds";
import { boundsFromEwkb } from "../lib/ewkb";
import type { LakeTiles } from "../lib/lake-tiles";

/** `bounds` is `null` when it cannot be read: the lake still draws, only the search leaves it out. */
export type Lake = LakeTiles & { bounds: Bounds | null };

type LakeRow = { id: string; name: string; tiles_url: string; bounds: unknown };

export function lakeFromRow({ id, name, tiles_url, bounds }: LakeRow): Lake {
  return {
    id,
    name,
    tilesUrl: tiles_url,
    bounds: typeof bounds === "string" ? boundsFromEwkb(bounds) : null,
  };
}
