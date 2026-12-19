import { useEffect, useState } from "react";
import type { Lake } from "../data/lake-row";
import { listLakes } from "../data/lakes-repository";

/** Every lake with its tiles, read once; until it arrives the map shows the basemap alone. */
export function useLakes(): readonly Lake[] {
  const [lakes, setLakes] = useState<readonly Lake[]>([]);
  useEffect(() => {
    void listLakes().then((read) => read && setLakes(read));
  }, []);
  return lakes;
}
