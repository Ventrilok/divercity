import { useEffect, useState } from "react";
import { listLakes } from "../data/lakes-repository";
import type { LakeTiles } from "../lib/lake-tiles";

/** Every lake with its tiles, read once; until it arrives the map shows the basemap alone. */
export function useLakes(): readonly LakeTiles[] {
  const [lakes, setLakes] = useState<readonly LakeTiles[]>([]);
  useEffect(() => {
    void listLakes().then((read) => read && setLakes(read));
  }, []);
  return lakes;
}
