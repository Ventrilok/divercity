import type { Bounds } from "../lib/bounds";
import { boundsFromEwkb } from "../lib/ewkb";
import type { LakeNames } from "../lib/lake-name";
import type { NamedLake } from "../lib/lake-tiles";
import type { Database } from "./database.types";

export type WaterBodyKind = Database["public"]["Enums"]["water_body_kind"];

/**
 * A water body. `name` is the one shown, French until the language is applied (`namedIn`). `tilesUrl` is `null` without
 * a depth map: it only has a name. `bounds` is `null` then, or when it cannot be read: a lake with a map still draws,
 * only the search leaves it out.
 */
export type Lake = NamedLake & {
  names: LakeNames;
  kind: WaterBodyKind;
  tilesUrl: string | null;
  bounds: Bounds | null;
};

type LakeRow = {
  id: string;
  name: string;
  name_de: string | null;
  name_en: string | null;
  kind: WaterBodyKind;
  tiles_url: string | null;
  bounds: unknown;
};

export function lakeFromRow(row: LakeRow): Lake {
  const { id, name, kind, tiles_url, bounds } = row;
  return {
    id,
    name,
    names: { fr: name, de: row.name_de, en: row.name_en },
    kind,
    tilesUrl: tiles_url,
    bounds: typeof bounds === "string" ? boundsFromEwkb(bounds) : null,
  };
}
