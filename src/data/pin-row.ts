import type { Wgs84 } from "../lib/coords";
import { pointFromEwkb } from "../lib/ewkb";
import type { Database } from "./database.types";
import type { WriteResult } from "./write-result";

export type PinType = Database["public"]["Enums"]["pin_type"];

export type Pin = {
  id: string;
  siteId: string;
  name: string;
  type: PinType;
  point: Wgs84;
  depthM: number | null;
  /** A diver gave the depth, where the map has none. */
  depthTyped: boolean;
  note: string;
  /** Exactly as the API returned it: writes filter on this text. */
  updatedAt: string;
  authorName: string | null;
  /** The diver who placed it; `null` for a pin without author. */
  createdBy: string | null;
};

/** What a diver fills in: the fields written when a pin is created. */
export type PinFields = {
  siteId: string;
  name: string;
  type: PinType;
  point: Wgs84;
  depthM: number | null;
  depthTyped: boolean;
  note: string;
};

export const PIN_SELECT =
  "id, site_id, name, type, geom, depth_m, depth_typed, note, updated_at, created_by, author:profiles!pins_updated_by_fkey(display_name)";

/** The shape PIN_SELECT returns. */
export type PinRow = {
  id: string;
  site_id: string;
  name: string;
  type: PinType;
  geom: unknown;
  depth_m: number | null;
  depth_typed: boolean;
  note: string;
  updated_at: string;
  created_by: string | null;
  author: { display_name: string } | null;
};

export function pinFromRow(row: PinRow): Pin | null {
  const point = typeof row.geom === "string" ? pointFromEwkb(row.geom) : null;
  if (!point) return null;
  return {
    id: row.id,
    siteId: row.site_id,
    name: row.name,
    type: row.type,
    point,
    depthM: row.depth_m,
    depthTyped: row.depth_typed,
    note: row.note,
    updatedAt: row.updated_at,
    authorName: row.author?.display_name ?? null,
    createdBy: row.created_by,
  };
}

/** A pin write's answer with its row read as a pin: a row whose position cannot be read is a failed write. */
export function pinWriteResult(result: WriteResult<PinRow>): WriteResult<Pin> {
  if (result.status !== "saved") return result;
  const pin = pinFromRow(result.row);
  return pin ? { status: "saved", row: pin } : { status: "failed" };
}
