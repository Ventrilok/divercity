import { useCallback, useEffect, useState } from "react";
import type { Site } from "../data/site-row";
import { listSites } from "../data/sites-repository";

export type SitesState = {
  sites: readonly Site[];
  /** Reads the sites again; resolves to them, or null when the database cannot be read. */
  reload: () => Promise<Site[] | null>;
};

/** Every live site, read once; until it arrives, and after a failed read, the map shows none. */
export function useSites(): SitesState {
  const [sites, setSites] = useState<readonly Site[]>([]);
  useEffect(() => {
    let current = true;
    void listSites().then((read) => {
      if (current && read) setSites(read);
    });
    return () => {
      current = false;
    };
  }, []);
  const reload = useCallback(async () => {
    const read = await listSites();
    if (read) setSites(read);
    return read;
  }, []);
  return { sites, reload };
}
