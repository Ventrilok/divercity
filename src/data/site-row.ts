import type { Wgs84 } from "../lib/coords";
import { pointFromEwkb } from "../lib/ewkb";

export type Site = {
  id: string;
  /** `null` while no diver has given its water body. */
  lakeId: string | null;
  name: string;
  description: string;
  entry: Wgs84;
  /** Exactly as the API returned it: writes filter on this text. */
  updatedAt: string;
  /** The pseudonym of the last editor; `null` once their account is gone. */
  authorName: string | null;
};

/** What a diver writes on a site. */
export type SiteFields = {
  name: string;
  description: string;
  entry: Wgs84;
  /** `null` without a water body; absent, it is not written and the site keeps its own. */
  lakeId?: string | null;
};

export const SITE_SELECT =
  "id, lake_id, name, description, entry, updated_at, author:profiles!sites_updated_by_fkey(display_name)";

/** The shape SITE_SELECT returns. */
export type SiteRow = {
  id: string;
  lake_id: string | null;
  name: string;
  description: string;
  entry: unknown;
  updated_at: string;
  author: { display_name: string } | null;
};

export function siteFromRow(row: SiteRow): Site | null {
  const entry = typeof row.entry === "string" ? pointFromEwkb(row.entry) : null;
  if (!entry) return null;
  return {
    id: row.id,
    lakeId: row.lake_id,
    name: row.name,
    description: row.description,
    entry,
    updatedAt: row.updated_at,
    authorName: row.author?.display_name ?? null,
  };
}
