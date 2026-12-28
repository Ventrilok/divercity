import type { Wgs84 } from "../lib/coords";
import { pointFromEwkb } from "../lib/ewkb";
import type { Database } from "./database.types";

/** How hard a site is in good conditions, not the diver's certification. */
export type SiteLevel = Database["public"]["Enums"]["site_level"];

/** What helps a diver prepare a dive on a site, each fact optional. */
export type SiteFacts = {
  /** Both can be true; both false, nobody said. */
  fromShore: boolean;
  byBoat: boolean;
  /** `null` while nobody knows. */
  level: SiteLevel | null;
  accessNote: string;
  entryNote: string;
  dangers: string;
};

export const NO_FACTS: SiteFacts = {
  fromShore: false,
  byBoat: false,
  level: null,
  accessNote: "",
  entryNote: "",
  dangers: "",
};

export type Site = {
  id: string;
  /** `null` while no diver has given its water body. */
  lakeId: string | null;
  name: string;
  description: string;
  entry: Wgs84;
  facts: SiteFacts;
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
  facts: SiteFacts;
  /** `null` without a water body; absent, it is not written and the site keeps its own. */
  lakeId?: string | null;
};

export const SITE_SELECT =
  "id, lake_id, name, description, entry, from_shore, by_boat, level, access_note, entry_note, dangers, updated_at, author:profiles!sites_updated_by_fkey(display_name)";

/** The shape SITE_SELECT returns. */
export type SiteRow = {
  id: string;
  lake_id: string | null;
  name: string;
  description: string;
  entry: unknown;
  from_shore: boolean;
  by_boat: boolean;
  level: SiteLevel | null;
  access_note: string;
  entry_note: string;
  dangers: string;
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
    facts: {
      fromShore: row.from_shore,
      byBoat: row.by_boat,
      level: row.level,
      accessNote: row.access_note,
      entryNote: row.entry_note,
      dangers: row.dangers,
    },
    updatedAt: row.updated_at,
    authorName: row.author?.display_name ?? null,
  };
}
