import type { Bounds } from "../lib/bounds";
import { boundsFromEwkb } from "../lib/ewkb";
import type { NamedLake } from "../lib/lake-tiles";
import type { Database } from "./database.types";

export type WaterBodyKind = Database["public"]["Enums"]["water_body_kind"];

/**
 * A water body. `tilesUrl` is `null` without a depth map: it only has a name. `bounds` is `null` then, or when it cannot
 * be read: a lake with a map still draws, only the search leaves it out.
 */
export type Lake = NamedLake & {
  kind: WaterBodyKind;
  tilesUrl: string | null;
  bounds: Bounds | null;
};

type LakeRow = {
  id: string;
  name: string;
  kind: WaterBodyKind;
  tiles_url: string | null;
  bounds: unknown;
};

export function lakeFromRow({ id, name, kind, tiles_url, bounds }: LakeRow): Lake {
  return {
    id,
    name,
    kind,
    tilesUrl: tiles_url,
    bounds: typeof bounds === "string" ? boundsFromEwkb(bounds) : null,
  };
}
